import { IsIn, IsOptional, IsUUID } from 'class-validator';

export const mediaPurposes = ['store_logo', 'store_cover', 'offer_image'] as const;
export type MediaPurpose = (typeof mediaPurposes)[number];

export class UploadMediaDto {
  @IsIn(mediaPurposes)
  purpose!: MediaPurpose;
}

export class StoreMediaDto {
  @IsOptional()
  @IsUUID()
  logoImageId?: string;

  @IsOptional()
  @IsUUID()
  coverImageId?: string;
}

export class OfferMediaDto {
  @IsUUID()
  imageId!: string;
}
