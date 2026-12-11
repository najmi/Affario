import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';

export function configureRuntimeSecurity(app: INestApplication, config: ConfigService) {
  const deployed = ['staging', 'production'].includes(config.get<string>('app.env') ?? '');
  const server = app.getHttpAdapter().getInstance();
  server.disable('x-powered-by');
  // Explicit trusted proxy IPs/CIDRs only; never trust arbitrary forwarded headers.
  const proxies = (process.env.TRUST_PROXY_CIDRS ?? '').split(',').map(v => v.trim()).filter(Boolean);
  server.set('trust proxy', proxies.length ? proxies : false);
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (deployed) {
      response.setHeader('Strict-Transport-Security', 'max-age=31536000');
      response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    }
    next();
  });
}
