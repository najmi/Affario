import { NotFoundException } from '@nestjs/common';
import { CategoriesService } from '../src/categories/categories.service';

describe('CategoriesService', () => {
  const prisma = {
    category: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    subcategory: {
      findMany: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns active categories from Prisma', async () => {
    prisma.category.findMany.mockResolvedValue([
      {
        id: 'category-1',
        nameAr: 'مطاعم ومقاهي',
        slug: 'restaurants-cafes',
        icon: 'utensils',
        sortOrder: 1,
        status: 'active',
      },
    ]);

    const service = new CategoriesService(prisma as never);

    await expect(service.listCategories()).resolves.toEqual([
      {
        id: 'category-1',
        nameAr: 'مطاعم ومقاهي',
        slug: 'restaurants-cafes',
        icon: 'utensils',
        sortOrder: 1,
        isActive: true,
        activeOffersCount: 0,
      },
    ]);
  });

  it('returns active subcategories for an active category', async () => {
    prisma.category.findFirst.mockResolvedValue({ id: 'category-1' });
    prisma.subcategory.findMany.mockResolvedValue([
      {
        id: 'subcategory-1',
        categoryId: 'category-1',
        nameAr: 'قهوة',
        slug: 'coffee',
        sortOrder: 1,
        status: 'active',
      },
    ]);

    const service = new CategoriesService(prisma as never);

    await expect(service.listSubcategories('category-1')).resolves.toEqual([
      {
        id: 'subcategory-1',
        categoryId: 'category-1',
        nameAr: 'قهوة',
        slug: 'coffee',
        sortOrder: 1,
        isActive: true,
      },
    ]);
  });

  it('throws not found when category does not exist', async () => {
    prisma.category.findFirst.mockResolvedValue(null);

    const service = new CategoriesService(prisma as never);

    await expect(service.listSubcategories('missing-category')).rejects.toThrow(NotFoundException);
  });
});
