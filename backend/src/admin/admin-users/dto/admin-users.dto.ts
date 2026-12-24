import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { MIN_ADMIN_PASSWORD_LENGTH } from '../../../auth/password';

export const ADMIN_STATUSES = ['active', 'disabled'] as const;
export type AdminStatus = (typeof ADMIN_STATUSES)[number];

const trimmed = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateAdminUserDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Transform(trimmed)
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsString()
  @MaxLength(64)
  roleName!: string;
}

export class UpdateAdminUserDto {
  @IsOptional()
  @Transform(trimmed)
  @IsString()
  @Length(2, 100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  roleName?: string;

  @IsOptional()
  @IsIn(ADMIN_STATUSES)
  status?: AdminStatus;
}

export class ChangeOwnPasswordDto {
  @IsString()
  @MaxLength(200)
  currentPassword!: string;

  @IsString()
  @MinLength(MIN_ADMIN_PASSWORD_LENGTH)
  @MaxLength(200)
  newPassword!: string;
}
