import { readFileSync } from 'fs';
import { join } from 'path';
import {
  assertProductionAuthSecrets,
  assertSafeSeedEnvironment,
} from '../src/config/production-security';

const productionSecrets = {
  APP_ENV: 'production',
  JWT_ACCESS_SECRET: 'release-only-access-secret-0123456789abcdef0123',
  JWT_REFRESH_SECRET: 'release-only-refresh-secret-0123456789abcdef0123',
  OTP_HASH_SECRET: 'release-only-otp-secret-0123456789abcdef0123',
};

describe('B1 production security safeguards', () => {
  it('does not prefill known administrator credentials in the Admin login UI', () => {
    const loginPage = readFileSync(
      join(process.cwd(), '..', 'apps', 'admin_panel', 'src', 'app', 'page.tsx'),
      'utf8',
    );

    expect(loginPage).toContain('useState("")');
    expect(loginPage).not.toContain('superadmin@affario.local');
    expect(loginPage).not.toContain('AffarioAdmin123!');
  });

  it.each([
    ['missing access secret', { ...productionSecrets, JWT_ACCESS_SECRET: undefined }],
    ['empty refresh secret', { ...productionSecrets, JWT_REFRESH_SECRET: '  ' }],
    ['development access default', { ...productionSecrets, JWT_ACCESS_SECRET: 'local_dev_access_secret' }],
    ['placeholder OTP secret', { ...productionSecrets, OTP_HASH_SECRET: 'change_me' }],
    ['31-character refresh secret', { ...productionSecrets, JWT_REFRESH_SECRET: 'x'.repeat(31) }],
  ])('rejects production auth configuration with %s', (_label, environment) => {
    expect(() => assertProductionAuthSecrets(environment)).toThrow(
      'Production startup requires non-default auth secrets',
    );
  });

  it('keeps development and test auth configuration compatible with local defaults', () => {
    expect(() =>
      assertProductionAuthSecrets({
        APP_ENV: 'development',
        JWT_ACCESS_SECRET: 'local_dev_access_secret',
      }),
    ).not.toThrow();
    expect(() => assertProductionAuthSecrets({ NODE_ENV: 'test' })).not.toThrow();
  });

  it('allows production only with explicit non-default auth secrets', () => {
    expect(() => assertProductionAuthSecrets(productionSecrets)).not.toThrow();
  });

  it('refuses development seed data in production before it can create demo administrators', () => {
    expect(() => assertSafeSeedEnvironment({ APP_ENV: 'production' })).toThrow(
      'Refusing to run development seed data in production.',
    );
    expect(() => assertSafeSeedEnvironment({ APP_ENV: 'development' })).not.toThrow();
  });
});
