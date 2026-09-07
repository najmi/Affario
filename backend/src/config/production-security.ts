type Environment = Record<string, string | undefined>;

const knownDevelopmentSecrets = new Set([
  'local_dev_access_secret',
  'local_dev_refresh_secret',
  'local_dev_otp_secret',
  'change_me_otp_hash_secret',
]);

function isProductionEnvironment(environment: Environment): boolean {
  return [environment.APP_ENV, environment.NODE_ENV, environment.DEPLOYMENT_ENV]
    .filter((value): value is string => Boolean(value))
    .some((value) => value.trim().toLowerCase() === 'production');
}

function isUnsafeSecret(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  if (!normalized || knownDevelopmentSecrets.has(normalized)) {
    return true;
  }

  return /^(?:change[ _-]?me|replace(?:[ _-]?me)?|your[ _-]?(?:secret|key)|placeholder|example|secret|<.*>)$/.test(
    normalized,
  );
}

export function assertProductionAuthSecrets(environment: Environment = process.env): void {
  if (!isProductionEnvironment(environment)) {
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
      `Production startup requires non-default auth secrets: ${invalidNames.join(', ')}`,
    );
  }
}

export function assertSafeSeedEnvironment(environment: Environment = process.env): void {
  if (isProductionEnvironment(environment)) {
    throw new Error('Refusing to run development seed data in production.');
  }
}
