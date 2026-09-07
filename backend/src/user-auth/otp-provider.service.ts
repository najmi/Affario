import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpChannel, OtpReason } from './dto/user-auth.dto';

export type OtpProviderStatus = 'mocked' | 'sent' | 'failed';

export interface SendOtpInput {
  phone: string;
  code: string;
  channel: OtpChannel;
  reason: OtpReason;
  requestId?: string;
}

export interface SendOtpResult {
  status: OtpProviderStatus;
  providerMessageId?: string;
  providerErrorCode?: string;
}

export interface OtpChannelProvider {
  sendOtp(input: SendOtpInput): Promise<SendOtpResult>;
}

@Injectable()
export class OtpProviderService implements OtpChannelProvider {
  constructor(private readonly config: ConfigService) {}

  async sendOtp(input: SendOtpInput): Promise<SendOtpResult> {
    const provider = this.config.get<string>('security.otpProvider') ?? 'mock';
    if (this.isProduction() || provider !== 'mock') {
      throw new ServiceUnavailableException('OTP delivery is currently unavailable.');
    }

    return {
      status: 'mocked',
      providerMessageId: `local_${input.channel}_${input.requestId ?? 'otp'}`,
    };
  }

  private isProduction(): boolean {
    return this.config.get<string>('app.env') === 'production';
  }
}
