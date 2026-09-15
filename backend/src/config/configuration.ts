import { assertDeploymentConfiguration, resolveAppEnvironment } from './production-security';

export const configuration = () => {
  assertDeploymentConfiguration();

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
      otpIpHourlyLimit: Number(process.env.OTP_IP_HOURLY_LIMIT ?? 10),
      otpGlobalDailyLimit: Number(process.env.OTP_GLOBAL_DAILY_LIMIT ?? 500),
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
