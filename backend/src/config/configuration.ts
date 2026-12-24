import { assertDeploymentConfiguration, resolveAppEnvironment } from './production-security';

export const configuration = () => {
  assertDeploymentConfiguration();
  assertRuntimeConfiguration();

  return {
    app: {
      env: resolveAppEnvironment(),
      port: Number(process.env.PORT ?? 3000),
      requestIdHeader: process.env.REQUEST_ID_HEADER ?? 'x-request-id',
    },
    database: {
      url: process.env.DATABASE_URL,
      prismaConnectOnStart: process.env.PRISMA_CONNECT_ON_START === 'true',
    },
    security: {
      jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
      jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
      otpHashSecret: process.env.OTP_HASH_SECRET,
      otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS ?? 60),
      otpPhoneHourlyLimit: Number(process.env.OTP_PHONE_HOURLY_LIMIT ?? 3),
      otpPhoneDailyLimit: Number(process.env.OTP_PHONE_DAILY_LIMIT ?? 5),
      otpIpHourlyLimit: Number(process.env.OTP_IP_HOURLY_LIMIT ?? 200),
      otpGlobalDailyLimit: Number(process.env.OTP_GLOBAL_DAILY_LIMIT ?? 3000),
      otpDefaultChannel: process.env.OTP_DEFAULT_CHANNEL ?? 'whatsapp',
      otpFallbackChannel: process.env.OTP_FALLBACK_CHANNEL ?? 'sms',
      otpProvider: process.env.OTP_PROVIDER?.trim().toLowerCase() || 'mock',
      corsOrigins: (process.env.CORS_ORIGINS ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    },
    media: { uploadRoot: process.env.MEDIA_UPLOAD_ROOT },
  };
};

export function assertRuntimeConfiguration(env: Record<string, string | undefined> = process.env) {
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');
  if (env.PRISMA_CONNECT_ON_START !== undefined && !['true', 'false'].includes(env.PRISMA_CONNECT_ON_START)) {
    throw new Error('PRISMA_CONNECT_ON_START must be true or false.');
  }
  if (!['staging', 'production'].includes(resolveAppEnvironment(env))) return;
  try {
    const url = new URL(env.DATABASE_URL ?? '');
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname.length < 2) throw new Error();
  } catch {
    throw new Error('DATABASE_URL must identify a PostgreSQL host and database.');
  }
}
