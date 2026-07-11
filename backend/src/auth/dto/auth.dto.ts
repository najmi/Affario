import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'superadmin@affario.local' })
  @IsString()
  identifier!: string;

  @ApiProperty({ example: 'AffarioAdmin123!' })
  @IsString()
  @MinLength(8)
  password!: string;
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  refreshToken!: string;
}

export class AuthTokensDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
  refreshToken!: string;
}

export class SafeUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;

  @ApiProperty({ required: false, nullable: true })
  phone?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty()
  role!: string;

  @ApiProperty({ type: [String] })
  permissions!: string[];
}

export class AuthEnvelopeDto {
  @ApiProperty()
  success!: true;

  @ApiProperty({ type: AuthTokensDto })
  data!: AuthTokensDto;

  @ApiProperty({ required: false })
  requestId?: string;
}

export class MeEnvelopeDto {
  @ApiProperty()
  success!: true;

  @ApiProperty({ type: SafeUserDto })
  data!: SafeUserDto;

  @ApiProperty({ required: false })
  requestId?: string;
}

export class LogoutEnvelopeDto {
  @ApiProperty()
  success!: true;

  @ApiProperty()
  data!: { loggedOut: boolean };

  @ApiProperty({ required: false })
  requestId?: string;
}
