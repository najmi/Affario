import { IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';

export const libyanPhonePattern = /^(\+218|0)?9[1-6]\d{7}$/;
export const otpReasons = [
  'favorite_offer',
  'favorite_store',
  'favorite_category',
  'reminder',
  'profile',
  'session_refresh',
  'marketing_preferences',
] as const;
export const otpChannels = ['whatsapp', 'sms'] as const;

export type OtpReason = (typeof otpReasons)[number];
export type OtpChannel = (typeof otpChannels)[number];

export class RequestUserOtpDto {
  @IsString()
  @Matches(libyanPhonePattern)
  phone!: string;

  @IsOptional()
  @IsIn(otpReasons)
  reason?: OtpReason;

  @IsOptional()
  @IsIn(otpChannels)
  preferredChannel?: OtpChannel;
}

export class VerifyUserOtpDto extends RequestUserOtpDto {
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code!: string;
}

export class UserRefreshDto {
  @IsString()
  refreshToken!: string;
}
