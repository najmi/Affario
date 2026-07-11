import {
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { libyanPhonePattern } from '../../user-auth/dto/user-auth.dto';

export class UpdateUserProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsUUID()
  preferredCityId?: string;

  @IsOptional()
  @IsUUID()
  areaId?: string;
}

export class SuggestStoreDto {
  @IsString()
  @MaxLength(120)
  storeName!: string;

  @IsUUID()
  cityId!: string;

  @IsOptional()
  @IsUUID()
  areaId?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @IsOptional()
  @Matches(libyanPhonePattern)
  phone?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  instagramUrl?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  facebookUrl?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  googleMapsUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
