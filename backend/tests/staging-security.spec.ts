import { configuration } from '../src/config/configuration';
import { readFileSync } from 'fs';
import { join } from 'path';
import { configureCors } from '../src/common/http/configure-cors';
import {
  assertDeploymentConfiguration,
  assertProductionAuthSecrets,
  assertSafeSeedEnvironment,
  resolveAppEnvironment,
} from '../src/config/production-security';

const valid = {
  DATABASE_URL: 'postgresql://unit:unit@db.affario.example/unit_db',
  APP_ENV: 'staging',
  NODE_ENV: 'production',
  JWT_ACCESS_SECRET: 'test-only-staging-access-0123456789abcdef0123',
  JWT_REFRESH_SECRET: 'test-only-staging-refresh-0123456789abcdef0123',
  OTP_HASH_SECRET: 'test-only-staging-otp-0123456789abcdef0123',
  OTP_PROVIDER: 'future_provider', // Configuration only; delivery remains unimplemented.
  CORS_ORIGINS: 'https://admin.affario.example,https://merchant.affario.example',
};

describe('staging deployment safeguards', () => {
  it('wires both supported development seed entry points to environment protection', () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    expect(manifest.scripts['db:seed']).toBe('prisma db seed');
    expect(manifest.scripts['db:migrate']).toBe('prisma migrate deploy');
    expect(manifest.scripts['db:reset']).toMatch(/^ts-node scripts\/assert-safe-seed\.ts && prisma migrate reset/);
    const prismaSeed = readFileSync(join(process.cwd(), 'prisma/seed.ts'), 'utf8');
    expect(prismaSeed).toContain('assertSafeSeedEnvironment();');
    const sqlGuard = readFileSync(join(process.cwd(), 'scripts/assert-safe-seed.ts'), 'utf8');
    expect(sqlGuard).toContain('await ConfigModule.forRoot();');
    expect(sqlGuard).toContain('assertSafeSeedEnvironment();');
  });
  it.each([
    [{}, 'development'],
    [{ NODE_ENV: 'test' }, 'test'],
    [{ NODE_ENV: 'production' }, 'production'],
    [{ APP_ENV: 'development', NODE_ENV: 'production' }, 'production'],
    [{ APP_ENV: 'staging', NODE_ENV: 'production' }, 'staging'],
    [{ APP_ENV: 'development', DEPLOYMENT_ENV: ' STAGING ' }, 'staging'],
    [{ APP_ENV: 'staging', DEPLOYMENT_ENV: 'production' }, 'production'],
  ])('resolves %j consistently to %s', (environment, expected) => {
    expect(resolveAppEnvironment(environment)).toBe(expected);
  });

  it('rejects unknown environment names instead of enabling development behavior', () => {
    expect(() => resolveAppEnvironment({ APP_ENV: 'stagng' })).toThrow('Unsupported');
    expect(() => assertSafeSeedEnvironment({ APP_ENV: 'stagng' })).toThrow('Unsupported');
  });

  it.each(['APP_ENV', 'DEPLOYMENT_ENV', 'NODE_ENV'])('protects secrets and seeds via %s', (key) => {
    expect(() => assertProductionAuthSecrets({ [key]: 'staging' })).toThrow('auth secrets');
    expect(() => assertSafeSeedEnvironment({ [key]: 'staging' })).toThrow('seed data in staging');
  });

  it.each(['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'OTP_HASH_SECRET'])('rejects a development %s', (key) => {
    expect(() => assertDeploymentConfiguration({ ...valid, [key]: 'local_dev_otp_secret' })).toThrow('auth secrets');
  });

  it.each([undefined, '', 'mock', ' MOCK '])('rejects missing/mock provider %s', (provider) => {
    expect(() => assertDeploymentConfiguration({ ...valid, OTP_PROVIDER: provider })).toThrow('OTP_PROVIDER');
  });

  it.each([
    undefined, '', '*', 'https://*.affario.example', 'http://admin.affario.example',
    'https://localhost', 'https://127.0.0.1', 'https://10.0.0.1', 'https://[::1]',
    'https://admin.local', 'https://user:password@admin.affario.example',
    'https://admin.affario.example/path', 'https://admin.affario.example?query=1',
    'https://admin.affario.example,',
  ])('rejects unsafe CORS allowlist %s', (origins) => {
    expect(() => assertDeploymentConfiguration({ ...valid, CORS_ORIGINS: origins })).toThrow('CORS');
  });

  it('accepts explicit secure configuration without claiming the provider is implemented', () => {
    expect(() => assertDeploymentConfiguration(valid)).not.toThrow();
    expect(() => assertDeploymentConfiguration({ APP_ENV: 'development' })).not.toThrow();
  });

  it('uses the same resolved environment in runtime configuration', () => {
    const previous = process.env;
    try {
      process.env = { ...valid, APP_ENV: 'development', DEPLOYMENT_ENV: ' STAGING ' };
      expect(configuration().app.env).toBe('staging');
      expect(configuration().security.corsOrigins).toHaveLength(2);
      delete process.env.OTP_PROVIDER;
      expect(configuration).toThrow('OTP_PROVIDER');
    } finally {
      process.env = previous;
    }
  });

  it('permits only configured browser origins in staging, not development localhost', () => {
    const app = { enableCors: jest.fn() };
    const values: Record<string, unknown> = {
      'app.env': 'staging', 'security.corsOrigins': ['https://admin.affario.example'],
    };
    configureCors(app as never, { get: (key: string) => values[key] } as never);
    const origin = app.enableCors.mock.calls[0][0].origin;
    for (const [value, allowed] of [
      ['https://admin.affario.example', true],
      ['https://untrusted.example', false], ['http://localhost:3001', false],
      [undefined, true], // Native clients; authorization is still enforced separately.
    ]) {
      const callback = jest.fn();
      origin(value, callback);
      expect(callback).toHaveBeenCalledWith(null, allowed);
    }
  });
});
