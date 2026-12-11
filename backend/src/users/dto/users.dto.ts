import {
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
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
  /** Hidden bot-trap field; must stay empty. See common/utils/honeypot.ts. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  storeName!: string;

  @IsUUID()
  cityId!: string;

  @IsUUID()
  areaId!: string;

  @IsUUID()
  categoryId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @IsOptional()
  @Matches(libyanPhonePattern)
  phone?: string;

  @IsOptional()
  @Matches(libyanPhonePattern)
  whatsapp?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  contactPersonName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  branchCount?: number;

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

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  submitterName?: string;

  @IsOptional()
  @Matches(libyanPhonePattern)
  submitterPhone?: string;
}
