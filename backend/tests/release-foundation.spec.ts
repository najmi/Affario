import { ConfigService } from '@nestjs/config';
import { ExecutionContext, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from '../src/health/health.controller';
import { PrismaService } from '../src/database/prisma.service';
import { OwnershipGuard } from '../src/common/guards/ownership.guard';
import { configureRuntimeSecurity } from '../src/common/http/runtime-security';
import { INestApplication } from '@nestjs/common';
import { assertRuntimeConfiguration } from '../src/config/configuration';

describe('release foundation', () => {
  it('rejects invalid runtime settings without revealing database credentials', () => {
    expect(() => assertRuntimeConfiguration({ PORT: 'NaN' })).toThrow('PORT');
    expect(() => assertRuntimeConfiguration({ PRISMA_CONNECT_ON_START: 'yes' })).toThrow('PRISMA_CONNECT_ON_START');
    expect(() => assertRuntimeConfiguration({ APP_ENV: 'production' })).toThrow('DATABASE_URL');
    expect(() => assertRuntimeConfiguration({ APP_ENV: 'production', DATABASE_URL: 'https://secret@host/db' })).toThrow('DATABASE_URL');
    expect(() => assertRuntimeConfiguration({ APP_ENV: 'production', DATABASE_URL: 'postgresql://host/app' })).not.toThrow();
  });
  it('reports ready only after a database probe succeeds', async () => {
    const query = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const controller = new HealthController({ $queryRaw: query } as unknown as PrismaService);
    await expect(controller.ready()).resolves.toEqual({ status: 'ready' });
    expect(query).toHaveBeenCalledTimes(1);
    query.mockRejectedValue(new Error('secret database address'));
    await expect(controller.ready()).rejects.toThrow(ServiceUnavailableException);
    expect(controller.live().status).toBe('ok');
  });
  it('never grants ownership through the legacy placeholder', () => {
    expect(() => new OwnershipGuard().canActivate({} as ExecutionContext)).toThrow(ForbiddenException);
  });
  it('disables implicit proxy trust and applies production headers', () => {
    const previous = process.env.TRUST_PROXY_CIDRS;
    delete process.env.TRUST_PROXY_CIDRS;
    try {
      const server = { disable: jest.fn(), set: jest.fn() };
      const use = jest.fn();
      configureRuntimeSecurity({ getHttpAdapter: () => ({ getInstance: () => server }), use } as unknown as INestApplication,
        { get: () => 'production' } as unknown as ConfigService);
      expect(server.set).toHaveBeenCalledWith('trust proxy', false);
      const response = { setHeader: jest.fn() };
      const next = jest.fn();
      use.mock.calls[0][0]({}, response, next);
      expect(response.setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
      expect(response.setHeader).toHaveBeenCalledWith('Strict-Transport-Security', 'max-age=31536000');
      expect(next).toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.TRUST_PROXY_CIDRS;
      else process.env.TRUST_PROXY_CIDRS = previous;
    }
  });
});
