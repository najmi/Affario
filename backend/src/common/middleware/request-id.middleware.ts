import { randomUUID } from 'crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NextFunction, Response } from 'express';
import { RequestWithContext } from '../types/request-with-context';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  constructor(private readonly config: ConfigService) {}

  use = (req: RequestWithContext, res: Response, next: NextFunction): void => {
    const headerName = this.config.get<string>('app.requestIdHeader') ?? 'x-request-id';
    const incoming = req.header(headerName);
    const requestId = incoming && /^[a-zA-Z0-9_-]{1,100}$/.test(incoming)
      ? incoming : `req_${randomUUID()}`;

    req.requestId = requestId;
    res.setHeader(headerName, requestId);
    const started = Date.now();
    res.once('finish', () => {
      // Deliberately omit URLs, bodies, tokens, phone numbers and query strings.
      console.info(JSON.stringify({ event: 'http_request', requestId,
        method: req.method, status: res.statusCode, durationMs: Date.now() - started }));
    });
    next();
  };
}
