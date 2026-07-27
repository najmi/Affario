import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CategoryResponseDto, SubcategoryResponseDto } from './dto/category-response.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(
    activeOffersCounts: Readonly<Record<string, number>> = {},
  ): Promise<CategoryResponseDto[]> {
    const categories = await this.prisma.category.findMany({
      where: { status: 'active' },
      orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
    });

    return categories.map((category) => ({
      id: category.id,
      nameAr: category.nameAr,
      slug: category.slug ?? category.id,
      icon: category.icon,
      sortOrder: category.sortOrder,
      isActive: category.status === 'active',
      activeOffersCount: activeOffersCounts[category.id] ?? 0,
    }));
  }

  async listSubcategories(categoryId: string): Promise<SubcategoryResponseDto[]> {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        status: 'active',
      },
      select: { id: true },
    });

    if (!category) {
      throw new NotFoundException();
    }

    const subcategories = await this.prisma.subcategory.findMany({
      where: {
        categoryId,
        status: 'active',
      },
      orderBy: [{ sortOrder: 'asc' }, { nameAr: 'asc' }],
    });

    return subcategories.map((subcategory) => ({
      id: subcategory.id,
      categoryId: subcategory.categoryId,
      nameAr: subcategory.nameAr,
      slug: subcategory.slug,
      sortOrder: subcategory.sortOrder,
      isActive: subcategory.status === 'active',
    }));
  }
}
