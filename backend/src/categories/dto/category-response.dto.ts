import { ApiProperty } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  nameAr!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty({ nullable: true })
  icon!: string | null;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  activeOffersCount!: number;
}

export class SubcategoryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  categoryId!: string;

  @ApiProperty()
  nameAr!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  isActive!: boolean;
}

export class CategoriesEnvelopeDto {
  @ApiProperty()
  success!: true;

  @ApiProperty({ type: [CategoryResponseDto] })
  data!: CategoryResponseDto[];

  @ApiProperty({ required: false })
  requestId?: string;
}

export class SubcategoriesEnvelopeDto {
  @ApiProperty()
  success!: true;

  @ApiProperty({ type: [SubcategoryResponseDto] })
  data!: SubcategoryResponseDto[];

  @ApiProperty({ required: false })
  requestId?: string;
}
