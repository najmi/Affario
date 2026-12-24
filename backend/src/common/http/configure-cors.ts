import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const localDevelopmentOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * Applies the browser-origin policy before routes and static middleware are
 * registered. Flutter Web uses a dynamic localhost port in development.
 */
export function configureCors(
  app: INestApplication,
  config: ConfigService,
): void {
  const origins = config.get<string[]>('security.corsOrigins') ?? [];
  const isDevelopment = config.get<string>('app.env') === 'development';

  app.enableCors({
    origin: (origin, callback) => {
      const isAllowedDevelopmentOrigin =
        isDevelopment && origin != null && localDevelopmentOrigin.test(origin);

      if (!origin || origins.includes(origin) || isAllowedDevelopmentOrigin) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Affario-Session'],
  });
}
