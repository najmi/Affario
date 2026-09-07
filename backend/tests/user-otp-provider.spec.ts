import { ServiceUnavailableException } from '@nestjs/common';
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

function createUserAuthService(providerResult: 'sent' | 'failed' = 'sent') {
  let challenge: Record<string, unknown> | null = null;
  const prisma = {
    userOtpChallenge: {
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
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
      return { status: 'sent' };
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
      'app.env': 'development',
      'security.otpHashSecret': 'test-otp-secret',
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

  it('rejects mock delivery in production', async () => {
    const provider = new OtpProviderService(
      config({ 'app.env': 'production', 'security.otpProvider': 'mock' }) as never,
    );

    await expect(provider.sendOtp(providerInput)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('rejects an unimplemented provider mode instead of simulating delivery', async () => {
    const provider = new OtpProviderService(
      config({ 'app.env': 'development', 'security.otpProvider': 'sms_vendor' }) as never,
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
});
