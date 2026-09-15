import assert from 'node:assert/strict';
import test from 'node:test';

for (const panel of ['admin_panel', 'merchant_panel']) {
  const { assertDeploymentApiUrl } = await import(`../../apps/${panel}/deployment-config.mjs`);
  const config = (await import(`../../apps/${panel}/next.config.mjs`)).default;
  const validate = (value) => assertDeploymentApiUrl('phase-production-build', {
    NEXT_PUBLIC_AFFARIO_API_BASE_URL: value,
  });

  test(`${panel}: rejects missing and unsafe deployment API URLs`, () => {
    for (const value of [
      undefined, '', 'http://api.affario.example', 'https://localhost:3000',
      'https:api.affario.example', 'https://api.affario.example/white space',
      'https://api.affario.example/\\path',
      'https://127.0.0.1', 'https://10.0.0.1', 'https://[::1]', 'https://api.local',
      'https://api.internal', 'https://*.affario.example', '/api',
      'https://user:password@api.affario.example', 'https://api.affario.example?token=secret',
      'https://api.affario.example#fragment', ' https://api.affario.example',
    ]) assert.throws(() => validate(value), /NEXT_PUBLIC_AFFARIO_API_BASE_URL/);
  });

  test(`${panel}: requires public build variable, not server-only fallback`, () => {
    assert.throws(() => assertDeploymentApiUrl('phase-production-build', {
      AFFARIO_API_BASE_URL: 'https://api.affario.example',
    }));
  });

  test(`${panel}: accepts HTTPS API and keeps local development compatible`, () => {
    assert.doesNotThrow(() => validate('https://api.affario.example'));
    assert.doesNotThrow(() => validate('https://api.affario.example/api'));
    assert.doesNotThrow(() => assertDeploymentApiUrl('phase-development-server', {}));
  });

  test(`${panel}: deployment markers and production start cannot bypass validation`, () => {
    assert.throws(() => assertDeploymentApiUrl('phase-production-server', {}));
    for (const key of ['APP_ENV', 'DEPLOYMENT_ENV', 'NODE_ENV']) {
      for (const value of ['staging', 'production', ' STAGING ', 'stagng']) {
        assert.throws(() => assertDeploymentApiUrl('phase-development-server', { [key]: value }));
      }
    }
  });

  test(`${panel}: Next configuration actually invokes the build guard`, () => {
    const previous = process.env;
    try {
      process.env = {};
      assert.throws(() => config('phase-production-build'), /NEXT_PUBLIC_AFFARIO_API_BASE_URL/);
      process.env.NEXT_PUBLIC_AFFARIO_API_BASE_URL = 'https://api.affario.example';
      assert.ok(config('phase-production-build').turbopack);
    } finally {
      process.env = previous;
    }
  });
}
