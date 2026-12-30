import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { OtpProviderService } from '../src/user-auth/otp-provider.service';
import { UserAuthService } from '../src/user-auth/user-auth.service';

const providerInput = {
  phone: '+218911234567',
  code: '123456',
  channel: 'whatsapp' as const,
  reason: 'profile' as const,
};

function config(values: Record<string, unknown>) {
  return {
    get: jest.fn((key: string) => values[key]),
  };
}

function createUserAuthService(
  providerResult: 'sent' | 'failed' | 'mocked' = 'sent',
  environment: string | undefined = 'development',
  extraConfig: Record<string, unknown> = {},
) {
  let challenge: Record<string, unknown> | null = null;
  const prisma = {
    userOtpChallenge: {
      updateMany: jest.fn().mockImplementation(async ({ where, data }) => {
        if (!where.id || !challenge || challenge.consumedAt) return { count: 0 };
        challenge = { ...challenge, consumedAt: data.consumedAt };
        return { count: 1 };
      }),
      create: jest.fn().mockImplementation(async ({ data }) => {
        challenge = {
          ...data,
          id: 'challenge-1',
          attempts: 0,
          maxAttempts: 5,
          consumedAt: null,
        };
        return challenge;
      }),
      findFirst: jest.fn().mockImplementation(async () => challenge),
      count: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue(undefined),
    },
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
      upsert: jest.fn().mockResolvedValue({
        id: 'user-1',
        phone: providerInput.phone,
        status: 'active',
      }),
      findUniqueOrThrow: jest.fn().mockResolvedValue({
        id: 'user-1',
        phone: providerInput.phone,
        role: 'user',
      }),
    },
  };
  const otpProvider = {
    sendOtp: jest.fn().mockImplementation(async () => {
      if (providerResult === 'failed') {
        throw new Error('provider connection failed');
      }
      return { status: providerResult };
    }),
  };
  const auth = {
    createUserTokens: jest.fn().mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    }),
  };
  const auditLogs = {
    recordUserAction: jest.fn().mockResolvedValue(undefined),
    recordAuthEvent: jest.fn().mockResolvedValue(undefined),
  };
  const service = new UserAuthService(
    prisma as never,
    config({
      'app.env': environment,
      'security.otpHashSecret': 'test-otp-secret',
      ...extraConfig,
    }) as never,
    auth as never,
    {
      assertOtpRequestAllowed: jest.fn(),
      assertGlobalOtpDailyLimit: jest.fn(),
    } as never,
    auditLogs as never,
    otpProvider as never,
  );

  return { auth, auditLogs, otpProvider, prisma, service };
}

describe('OTP provider production safety', () => {
  it('keeps mock delivery available in development and test configuration', async () => {
    const provider = new OtpProviderService(
      config({ 'app.env': 'development', 'security.otpProvider': 'mock' }) as never,
    );

    await expect(provider.sendOtp(providerInput)).resolves.toMatchObject({
      status: 'mocked',
    });
  });

  it.each(['production', 'staging', 'unknown', undefined])('rejects mock delivery in %s', async (environment) => {
    const provider = new OtpProviderService(
      config({ 'app.env': environment, 'security.otpProvider': 'mock' }) as never,
    );

    await expect(provider.sendOtp(providerInput)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it.each(['development', 'staging', 'production'])('rejects an unimplemented provider mode in %s instead of simulating delivery', async (environment) => {
    const provider = new OtpProviderService(
      config({ 'app.env': environment, 'security.otpProvider': 'sms_vendor' }) as never,
    );

    await expect(provider.sendOtp(providerInput)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('does not persist a challenge or report success when delivery fails', async () => {
    const { auditLogs, prisma, service } = createUserAuthService('failed');

    await expect(
      service.requestOtp(providerInput.phone, {}, 'profile', 'whatsapp'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.userOtpChallenge.create).not.toHaveBeenCalled();
    expect(auditLogs.recordUserAction).toHaveBeenCalledWith(
      expect.objectContaining({ newValue: expect.objectContaining({ providerStatus: 'failed' }) }),
    );
  });

  it.each(['staging', 'production', 'unknown'])('never returns development OTP in %s', async (environment) => {
    const { service } = createUserAuthService('sent', environment);
    const response = await service.requestOtp(providerInput.phone, {}, 'profile', 'whatsapp');
    expect(response).not.toHaveProperty('developmentOtp');
    expect(response.providerStatus).toBe('sent');
  });

  it.each(['staging', 'production'])('rejects a mocked adapter result in %s before persisting a challenge', async (environment) => {
    const { service, prisma } = createUserAuthService('mocked', environment);
    await expect(service.requestOtp(providerInput.phone, {}, 'profile', 'whatsapp'))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.userOtpChallenge.create).not.toHaveBeenCalled();
  });

  it('persists a successfully delivered challenge and completes normal verification', async () => {
    const { auth, prisma, service } = createUserAuthService();

    const requested = await service.requestOtp(
      providerInput.phone,
      {},
      'profile',
      'whatsapp',
    );
    expect(requested.developmentOtp).toMatch(/^\d{6}$/);
    expect(prisma.userOtpChallenge.create).toHaveBeenCalledTimes(1);

    await expect(
      service.verifyOtp(providerInput.phone, requested.developmentOtp!, {}),
    ).resolves.toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(auth.createUserTokens).toHaveBeenCalledWith('user-1', {});
  });

  it('issues only one session when the same valid OTP is submitted concurrently', async () => {
    const { auth, service } = createUserAuthService();
    const requested = await service.requestOtp(providerInput.phone, {});
    const results = await Promise.allSettled([
      service.verifyOtp(providerInput.phone, requested.developmentOtp!, {}),
      service.verifyOtp(providerInput.phone, requested.developmentOtp!, {}),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(auth.createUserTokens).toHaveBeenCalledTimes(1);
  });

  it.each(['suspended', 'deleted'])('refuses a %s account and never re-activates it', async (status) => {
    const { auth, auditLogs, prisma, service } = createUserAuthService();
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', phone: providerInput.phone, status });
    const requested = await service.requestOtp(providerInput.phone, {});

    await expect(
      service.verifyOtp(providerInput.phone, requested.developmentOtp!, {}),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.upsert).not.toHaveBeenCalled();
    expect(auth.createUserTokens).not.toHaveBeenCalled();
    expect(auditLogs.recordAuthEvent.mock.calls.map(([event]) => event.action))
      .toContain('user_login_blocked');
  });

  it('does not touch the status of an existing active account on login', async () => {
    const { prisma, service } = createUserAuthService();
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', phone: providerInput.phone, status: 'active' });
    const requested = await service.requestOtp(providerInput.phone, {});

    await service.verifyOtp(providerInput.phone, requested.developmentOtp!, {});
    const [{ update, create }] = prisma.user.upsert.mock.calls[0];
    expect(update).not.toHaveProperty('status');
    expect(create).toMatchObject({ status: 'active' });
  });
});

describe('OTP fallback channel', () => {
  const context = { requestId: 'req-1', ipAddress: '127.0.0.1' };

  it('sends the code by SMS when WhatsApp delivery fails', async () => {
    const { service, otpProvider } = createUserAuthService('sent', 'production', {
      'security.otpDefaultChannel': 'whatsapp',
      'security.otpFallbackChannel': 'sms',
    });
    otpProvider.sendOtp.mockImplementation(async ({ channel }: { channel: string }) => {
      if (channel === 'whatsapp') throw new Error('not on WhatsApp');
      return { status: 'sent' };
    });

    const result = await service.requestOtp(providerInput.phone, context as never);

    expect(result.channel).toBe('sms');
    const channels = otpProvider.sendOtp.mock.calls.map(([input]: [{ channel: string; code: string }]) => input.channel);
    expect(channels).toEqual(['whatsapp', 'sms']);
    const codes = otpProvider.sendOtp.mock.calls.map(([input]: [{ code: string }]) => input.code);
    expect(codes[0]).toBe(codes[1]);
  });

  it('keeps the earlier code valid when every channel fails', async () => {
    const { service, otpProvider, prisma } = createUserAuthService('failed', 'production', {
      'security.otpDefaultChannel': 'whatsapp',
      'security.otpFallbackChannel': 'sms',
    });

    await expect(service.requestOtp(providerInput.phone, context as never)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(otpProvider.sendOtp).toHaveBeenCalledTimes(2);
    expect(prisma.userOtpChallenge.updateMany).not.toHaveBeenCalled();
    expect(prisma.userOtpChallenge.create).not.toHaveBeenCalled();
  });

  it('tries only once when no fallback channel is set', async () => {
    const { service, otpProvider } = createUserAuthService('failed', 'production');

    await expect(service.requestOtp(providerInput.phone, context as never)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(otpProvider.sendOtp).toHaveBeenCalledTimes(1);
  });
});
