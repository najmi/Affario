import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";

@ValidatorConstraint({ name: "publicStoreCoordinatePair", async: false })
class PublicStoreCoordinatePairConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const query = args.object as { lat?: number | null; lng?: number | null };
    const hasLatitude = query.lat !== undefined && query.lat !== null;
    const hasLongitude = query.lng !== undefined && query.lng !== null;
    return hasLatitude === hasLongitude;
  }

  defaultMessage(): string {
    return "lat and lng must be provided together";
  }
}

@ValidatorConstraint({ name: "publicNearbyOfferCoordinates", async: false })
class PublicNearbyOfferCoordinatesConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const query = args.object as {
      sort?: string;
      nearby?: boolean;
      lat?: number | null;
      lng?: number | null;
    };
    if (query.sort !== "nearby" && query.nearby !== true) return true;
    return (
      query.lat !== undefined &&
      query.lat !== null &&
      query.lng !== undefined &&
      query.lng !== null
    );
  }

  defaultMessage(): string {
    return "nearby sort requires lat and lng";
  }
}

@ValidatorConstraint({ name: "publicNearbyFacetCoordinates", async: false })
class PublicNearbyFacetCoordinatesConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const query = args.object as { lat?: number | null; lng?: number | null };
    return (
      query.lat !== undefined &&
      query.lat !== null &&
      query.lng !== undefined &&
      query.lng !== null
    );
  }

  defaultMessage(): string {
    return "nearby facets require lat and lng";
  }
}

@ValidatorConstraint({ name: "publicSearchAvailabilityContext", async: false })
class PublicSearchAvailabilityContextConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const query = args.object as {
      cityId?: string | null;
      areaId?: string | null;
      lat?: number | null;
      lng?: number | null;
    };
    const hasLatitude = query.lat !== undefined && query.lat !== null;
    const hasLongitude = query.lng !== undefined && query.lng !== null;
    if (hasLatitude !== hasLongitude) return false;
    return !(hasLatitude && (query.cityId != null || query.areaId != null));
  }

  defaultMessage(): string {
    return "nearby availability cannot be combined with city or area filters";
  }
}

export class PublicLocationQueryDto {
  @IsOptional()
  @IsUUID()
  cityId?: string;

  @IsOptional()
  @IsUUID()
  areaId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;
}

export class PublicNearbyCategoryFacetsQueryDto extends PublicLocationQueryDto {
  @Validate(PublicNearbyFacetCoordinatesConstraint)
  declare nearbyCoordinates?: never;
}

export class PublicSearchCategoryAvailabilityQueryDto extends PublicLocationQueryDto {
  @Validate(PublicSearchAvailabilityContextConstraint)
  declare availabilityContext?: never;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  minDiscount?: number;
}

export class PublicOffersQueryDto extends PublicLocationQueryDto {
  @Validate(PublicStoreCoordinatePairConstraint)
  declare coordinatePair?: never;

  @Validate(PublicNearbyOfferCoordinatesConstraint)
  declare nearbyCoordinates?: never;

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" || value === true
      ? true
      : value === "false" || value === false
        ? false
        : value,
  )
  @IsBoolean()
  nearby?: boolean;
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  subcategoryId?: string;

  @IsOptional()
  @IsUUID()
  storeId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  minDiscount?: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" || value === true
      ? true
      : value === "false" || value === false
        ? false
        : value,
  )
  @IsBoolean()
  createdToday?: boolean;

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" || value === true
      ? true
      : value === "false" || value === false
        ? false
        : value,
  )
  @IsBoolean()
  endingToday?: boolean;

  @IsOptional()
  @IsDateString()
  dayStartUtc?: string;

  @IsOptional()
  @IsDateString()
  dayEndUtc?: string;

  @IsOptional()
  @IsIn(["latest", "ending_soon", "popular", "highest_discount", "nearby"])
  sort: "latest" | "ending_soon" | "popular" | "highest_discount" | "nearby" =
    "latest";

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class PublicStoresQueryDto extends PublicLocationQueryDto {
  @Validate(PublicStoreCoordinatePairConstraint)
  declare coordinatePair?: never;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  hasOfferMinDiscount?: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" || value === true
      ? true
      : value === "false" || value === false
        ? false
        : value,
  )
  @IsBoolean()
  hasActiveOffers?: boolean;

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" || value === true
      ? true
      : value === "false" || value === false
        ? false
        : value,
  )
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
