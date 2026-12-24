import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidateIf,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const phonePattern = /^(\+218|0)?9[1-6]\d{7}$/;

@ValidatorConstraint({ name: 'coordinatePair', async: false })
class CoordinatePairConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const branch = args.object as {
      latitude?: number | null;
      longitude?: number | null;
    };
    const hasLatitude = branch.latitude !== undefined && branch.latitude !== null;
    const hasLongitude =
      branch.longitude !== undefined && branch.longitude !== null;
    return hasLatitude === hasLongitude;
  }

  defaultMessage(): string {
    return 'latitude and longitude must be provided together';
  }
}

export class BranchMutationDto {
  @Validate(CoordinatePairConstraint)
  declare coordinatePair?: never;

  @ApiProperty({ example: 'Tripoli Main Branch' })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: '00000000-0000-4000-8003-000000000001' })
  @IsUUID()
  cityId!: string;

  @ApiPropertyOptional({ example: '00000000-0000-4000-8004-000000000001' })
  @IsOptional()
  @IsUUID()
  areaId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(phonePattern)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(phonePattern)
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  openingHours?: string;
}

export class OfferMutationDto {
  @ApiProperty({ example: '20% off coffee' })
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: '00000000-0000-4000-8002-000000000001' })
  @IsUUID()
  categoryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  subcategoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['store', 'branch'] })
  @IsOptional()
  @IsIn(['store', 'branch'])
  scope?: string;

  @ApiPropertyOptional({ enum: ['percentage', 'fixed_amount', 'price_drop'] })
  @IsOptional()
  @IsIn(['percentage', 'fixed_amount', 'price_drop'])
  discountType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100000)
  discountValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayDiscountLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceBefore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceAfter?: number;

  @ApiProperty({ example: '2026-07-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ example: '2026-07-31' })
  @IsDateString()
  endDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(700)
  terms?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  availabilityNote?: string;
}

export class OfferStatusDto {
  @ApiProperty({ enum: ['draft', 'pending_review', 'active', 'paused', 'expired', 'rejected'] })
  @IsIn(['draft', 'pending_review', 'active', 'paused', 'expired', 'rejected'])
  status!: string;

  @ApiPropertyOptional({
    enum: [
      'OUT_OF_STOCK',
      'TEMPORARILY_UNAVAILABLE',
      'UPDATING_OFFER',
      'BACK_SOON',
      'PAUSED_BY_STORE',
    ],
  })
  @ValidateIf((value: OfferStatusDto) => value.status === 'paused')
  @IsIn([
    'OUT_OF_STOCK',
    'TEMPORARILY_UNAVAILABLE',
    'UPDATING_OFFER',
    'BACK_SOON',
    'PAUSED_BY_STORE',
  ])
  reason?: string;
}

export class PartialBranchMutationDto extends BranchMutationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  declare cityId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  declare areaId?: string | null;
}

export class StoreProfileMutationDto {
  @IsOptional() @IsString() @MaxLength(160) nameAr?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @Matches(phonePattern) phone?: string | null;
  @IsOptional() @Matches(phonePattern) whatsapp?: string | null;
  @IsOptional() @IsString() @MaxLength(500) openingHours?: string;
}

export class PartialOfferMutationDto extends OfferMutationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  declare categoryId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  declare startDate: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  declare endDate: string;
}

export class RecordVisitDto {
  @IsOptional()
  @IsUUID()
  offerId?: string;
}
