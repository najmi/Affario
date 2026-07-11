import { Injectable } from '@nestjs/common';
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
  async sendOtp(input: SendOtpInput): Promise<SendOtpResult> {
    return {
      status: 'mocked',
      providerMessageId: `local_${input.channel}_${input.requestId ?? 'otp'}`,
    };
  }
}
