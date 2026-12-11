import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CategoryOrderDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10000)
  sortOrder!: number;
}

export class CategoryMoveDto {
  @IsIn(['up', 'down'])
  direction!: 'up' | 'down';
}

export class PilotStoreMutationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameAr!: string;

  @IsUUID()
  categoryId!: string;

  @IsUUID()
  cityId!: string;

  @IsUUID()
  areaId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  whatsapp?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

export class PilotOfferMutationDto {
  @IsUUID()
  storeId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(90)
  discountPercent!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  conditions?: string;

  @IsOptional()
  @IsUUID()
  imageId?: string;

  @IsOptional()
  @IsIn(['draft', 'active', 'paused'])
  status?: string;
}

export class PilotStoreSubmissionDto {
  /** Hidden bot-trap field; must stay empty. See common/utils/honeypot.ts. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  storeName!: string;

  @IsUUID()
  categoryId!: string;

  @IsUUID()
  cityId!: string;

  @IsUUID()
  areaId!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  address!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactName!: string;

  @IsString()
  @MinLength(7)
  @MaxLength(40)
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  whatsapp?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class PilotOfferSubmissionDto {
  /** Hidden bot-trap field; must stay empty. See common/utils/honeypot.ts. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @IsOptional()
  @IsUUID()
  linkedStoreId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  storeName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactName?: string;

  @IsString()
  @MinLength(7)
  @MaxLength(40)
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  whatsapp?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  offerTitle!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(90)
  discountPercent!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsUUID()
  areaId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  conditions?: string;

  @IsOptional()
  @IsUUID()
  imageId?: string;
}

export class PilotSubmissionStatusDto {
  @IsIn([
    'pending_review',
    'needs_edit',
    'approved',
    'rejected',
    'published',
    'new',
    'contacted',
    'interested',
    'onboarded',
    'not_interested',
  ])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internalNotes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  publicNote?: string;
}
