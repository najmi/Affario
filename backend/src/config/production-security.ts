type Environment = Record<string, string | undefined>;

const knownDevelopmentSecrets = new Set([
  'local_dev_access_secret',
  'local_dev_refresh_secret',
  'local_dev_otp_secret',
  'change_me_otp_hash_secret',
  'change_me_access_secret',
  'change_me_refresh_secret',
]);

export function resolveAppEnvironment(environment: Environment = process.env): string {
  const values = [environment.APP_ENV, environment.DEPLOYMENT_ENV, environment.NODE_ENV]
    .map((value) => value?.trim().toLowerCase())
    .filter((value): value is string => Boolean(value));
  if (values.some((value) => !['development', 'test', 'staging', 'production'].includes(value))) {
    throw new Error('Unsupported application environment; use development, test, staging or production.');
  }
  // A deployment marker must never be downgraded by a development default.
  // NODE_ENV=production is also normal for a staging Node.js process.
  const deploymentValues = [environment.APP_ENV, environment.DEPLOYMENT_ENV]
    .map((value) => value?.trim().toLowerCase());
  if (deploymentValues.includes('production')) return 'production';
  if (values.includes('staging')) return 'staging';
  if (values.includes('production')) return 'production';
  return values[0] ?? 'development';
}

export function allowsDevelopmentOtp(environment: string | undefined): boolean {
  return environment === 'development' || environment === 'test';
}

function isDeploymentEnvironment(environment: Environment): boolean {
  return ['production', 'staging'].includes(resolveAppEnvironment(environment));
}

export function assertDeploymentConfiguration(environment: Environment = process.env): void {
  assertProductionAuthSecrets(environment);
  if (!isDeploymentEnvironment(environment)) return;
  const provider = environment.OTP_PROVIDER?.trim().toLowerCase();
  if (!provider || provider === 'mock') {
    throw new Error('Staging/production requires an explicit non-mock OTP_PROVIDER.');
  }
  const origins = (environment.CORS_ORIGINS ?? '').split(',').map((origin) => origin.trim());
  if (origins.some((origin) => !isDeploymentOrigin(origin))) {
    throw new Error('Staging/production requires explicit HTTPS CORS origins with non-local DNS hostnames.');
  }
}

function isDeploymentOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && url.origin === value && !url.username && !url.password
      && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host) && !/^[\d.]+$/.test(host)
      && !/(^|\.)(localhost|local|internal|test|invalid)$/.test(host)
      && !host.endsWith('.');
  } catch {
    return false;
  }
}

/** Minimum length for auth secrets in staging/production (e.g. `openssl rand -base64 48`). */
export const MIN_SECRET_LENGTH = 32;

function isUnsafeSecret(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  if (!normalized || knownDevelopmentSecrets.has(normalized) || normalized.length < MIN_SECRET_LENGTH) {
    return true;
  }

  return /^(?:change[ _-]?me|replace(?:[ _-]?me)?|your[ _-]?(?:secret|key)|placeholder|example|secret|<.*>)$/.test(
    normalized,
  );
}

export function assertProductionAuthSecrets(environment: Environment = process.env): void {
  if (!isDeploymentEnvironment(environment)) {
    return;
  }

  const invalidNames = [
    ['JWT_ACCESS_SECRET', environment.JWT_ACCESS_SECRET],
    ['JWT_REFRESH_SECRET', environment.JWT_REFRESH_SECRET],
    ['OTP_HASH_SECRET', environment.OTP_HASH_SECRET],
  ]
    .filter(([, value]) => isUnsafeSecret(value))
    .map(([name]) => name);

  if (invalidNames.length > 0) {
    throw new Error(
      `Production startup requires non-default auth secrets of at least ${MIN_SECRET_LENGTH} characters (also required in staging): ${invalidNames.join(', ')}`,
    );
  }
}

export function assertSafeSeedEnvironment(environment: Environment = process.env): void {
  if (isDeploymentEnvironment(environment)) {
    throw new Error(`Refusing to run development seed data in ${resolveAppEnvironment(environment)}.`);
  }
}
