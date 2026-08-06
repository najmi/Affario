import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export const mediaPurposes = ['store_logo', 'store_cover', 'offer_image'] as const;
export type MediaPurpose = (typeof mediaPurposes)[number];

export class UploadMediaDto {
  @IsIn(mediaPurposes)
  purpose!: MediaPurpose;
}

export class StoreMediaDto {
  @IsOptional()
  @IsUUID()
  logoImageId?: string | null;

  @IsOptional()
  @IsUUID()
  coverImageId?: string | null;
}

export class StoreMediaCropDto {
  @IsNumber()
  @Min(0)
  @Max(1)
  x!: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  y!: number;

  @IsNumber()
  @Min(0.01)
  @Max(1)
  width!: number;

  @IsNumber()
  @Min(0.01)
  @Max(1)
  height!: number;
}

export class ProcessStoreMediaDto {
  @IsUUID()
  sourceMediaId!: string;

  @IsIn(['store_logo', 'store_cover'])
  purpose!: Extract<MediaPurpose, 'store_logo' | 'store_cover'>;

  @IsOptional()
  @ValidateNested()
  @Type(() => StoreMediaCropDto)
  crop?: StoreMediaCropDto;
}

export class OfferMediaDto {
  @IsUUID()
  imageId!: string;
}
