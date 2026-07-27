import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AbuseProtectionService } from '../abuse-protection/abuse-protection.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../database/prisma.service';
import { PublicApiService } from '../public-api/public-api.service';
import { UserAuthService } from '../user-auth/user-auth.service';
import { SuggestStoreDto, UpdateUserProfileDto } from './dto/users.dto';

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userAuth: UserAuthService,
    private readonly publicApi: PublicApiService,
    private readonly abuse: AbuseProtectionService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async me(user: AuthPrincipal) {
    this.assertUser(user);
    return this.userAuth.me(user);
  }

  async updateMe(user: AuthPrincipal, body: UpdateUserProfileDto) {
    this.assertUser(user);
    const current = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const cityId = body.preferredCityId ?? current.cityId;
    const areaId = body.areaId ?? current.areaId;
    if (body.preferredCityId || body.areaId) {
      await this.assertCityArea(cityId, areaId);
    }
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { name: body.name, cityId: body.preferredCityId, areaId: body.areaId },
    });
    return this.userAuth.safeUser(updated);
  }

  async favoriteOffers(user: AuthPrincipal) {
    this.assertUser(user);
    const favorites = await this.prisma.favoriteDeal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    const items: unknown[] = [];
    for (const favorite of favorites) {
      try {
        items.push(await this.publicApi.offerDetail(favorite.dealId));
      } catch (error) {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      }
    }
    return items;
  }

  async addFavoriteOffer(user: AuthPrincipal, offerId: string) {
    this.assertUser(user);
    const offer = await this.publicApi.offerDetail(offerId);
    await this.prisma.favoriteDeal.upsert({
      where: { userId_dealId: { userId: user.id, dealId: offerId } },
      update: {},
      create: { userId: user.id, dealId: offerId },
    });
    return offer;
  }

  async removeFavoriteOffer(user: AuthPrincipal, offerId: string) {
    this.assertUser(user);
    await this.prisma.favoriteDeal.deleteMany({ where: { userId: user.id, dealId: offerId } });
    return { removed: true };
  }

  async favoriteStores(user: AuthPrincipal) {
    this.assertUser(user);
    const favorites = await this.prisma.followedStore.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    const items: unknown[] = [];
    for (const favorite of favorites) {
      try {
        items.push(await this.publicApi.storeDetail(favorite.storeId));
      } catch (error) {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      }
    }
    return items;
  }

  async addFavoriteStore(user: AuthPrincipal, storeId: string) {
    this.assertUser(user);
    const store = await this.publicApi.storeDetail(storeId);
    await this.prisma.followedStore.upsert({
      where: { userId_storeId: { userId: user.id, storeId } },
      update: {},
      create: { userId: user.id, storeId },
    });
    return store;
  }

  async removeFavoriteStore(user: AuthPrincipal, storeId: string) {
    this.assertUser(user);
    await this.prisma.followedStore.deleteMany({ where: { userId: user.id, storeId } });
    return { removed: true };
  }

  async favoriteCategories(user: AuthPrincipal) {
    this.assertUser(user);
    const favorites = await this.prisma.favoriteCategory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    return this.prisma.category.findMany({
      where: { id: { in: favorites.map((favorite) => favorite.categoryId) }, status: 'active' },
      select: { id: true, nameAr: true, slug: true, icon: true, sortOrder: true },
    });
  }

  async addFavoriteCategory(user: AuthPrincipal, categoryId: string) {
    this.assertUser(user);
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, status: 'active' },
      select: { id: true, nameAr: true, slug: true, icon: true, sortOrder: true },
    });
    if (!category) {
      throw new NotFoundException();
    }
    await this.prisma.favoriteCategory.upsert({
      where: { userId_categoryId: { userId: user.id, categoryId } },
      update: {},
      create: { userId: user.id, categoryId },
    });
    return category;
  }

  async removeFavoriteCategory(user: AuthPrincipal, categoryId: string) {
    this.assertUser(user);
    await this.prisma.favoriteCategory.deleteMany({
      where: { userId: user.id, categoryId },
    });
    return { removed: true };
  }

  async suggestStore(user: AuthPrincipal, body: SuggestStoreDto, context: RequestContext) {
    this.assertUser(user);
    this.abuse.assertStoreSuggestionAllowed(user.id);
    const storeName = body.storeName.trim();
    if (!storeName) {
      throw new BadRequestException();
    }
    if (!body.address && !body.notes) {
      throw new BadRequestException();
    }
    await this.assertSuggestionReferences(body);
    const normalizedStoreName = storeName.toLowerCase().replace(/\s+/g, ' ');
    const existing = await this.prisma.storeRequest.findFirst({
      where: {
        normalizedStoreName,
        areaId: body.areaId ?? null,
        status: { notIn: ['added', 'duplicate', 'rejected'] },
      },
      orderBy: { createdAt: 'asc' },
    });
    const storeRequest = existing
      ? await this.prisma.storeRequest.update({
          where: { id: existing.id },
          data: { requestCount: { increment: 1 } },
        })
      : await this.prisma.storeRequest.create({
          data: {
            suggestedStoreName: storeName,
            normalizedStoreName,
            categoryId: body.categoryId,
            cityId: body.cityId,
            areaId: body.areaId,
            address: body.address,
            phone: body.phone,
            instagramUrl: body.instagramUrl,
            facebookUrl: body.facebookUrl,
            googleMapsUrl: body.googleMapsUrl,
            status: 'new',
          },
        });
    const submission = await this.prisma.storeRequestSubmission.create({
      data: {
        storeRequestId: storeRequest.id,
        userId: user.id,
        source: 'user_app',
        notes: body.notes,
      },
    });
    await this.auditLogs.recordUserAction({
      action: 'user_suggested_store_created',
      principal: user,
      entityType: 'store_request',
      entityId: storeRequest.id,
      newValue: { submissionId: submission.id },
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return this.suggestionResponse(storeRequest, submission.notes, submission.createdAt);
  }

  async suggestions(user: AuthPrincipal) {
    this.assertUser(user);
    const submissions = await this.prisma.storeRequestSubmission.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(
      submissions.map(async (submission) => {
        const request = await this.prisma.storeRequest.findUniqueOrThrow({
          where: { id: submission.storeRequestId },
        });
        return this.suggestionResponse(request, submission.notes, submission.createdAt);
      }),
    );
  }

  private suggestionResponse(
    request: Awaited<ReturnType<PrismaService['storeRequest']['findUniqueOrThrow']>>,
    notes: string | null,
    submittedAt: Date,
  ) {
    return {
      id: request.id,
      storeName: request.suggestedStoreName,
      cityId: request.cityId,
      areaId: request.areaId,
      categoryId: request.categoryId,
      address: request.address,
      phone: request.phone,
      instagramUrl: request.instagramUrl,
      facebookUrl: request.facebookUrl,
      googleMapsUrl: request.googleMapsUrl,
      notes,
      status: request.status,
      submittedAt,
    };
  }

  private async assertSuggestionReferences(body: SuggestStoreDto): Promise<void> {
    if (!body.areaId?.trim() || !body.categoryId?.trim()) {
      throw new BadRequestException();
    }
    await this.assertCityArea(body.cityId, body.areaId);
    const category = await this.prisma.category.findFirst({
      where: { id: body.categoryId, status: 'active' },
    });
    if (!category) {
      throw new BadRequestException();
    }
  }

  private async assertCityArea(cityId: string | null, areaId: string | null): Promise<void> {
    if (!cityId) {
      throw new BadRequestException();
    }
    const city = await this.prisma.city.findFirst({ where: { id: cityId, status: 'active' } });
    const area = areaId
      ? await this.prisma.area.findFirst({
          where: { id: areaId, cityId, status: 'active' },
        })
      : null;
    if (!city || !area) {
      throw new BadRequestException();
    }
  }

  private assertUser(user: AuthPrincipal): void {
    if (user.type !== 'user' || user.role !== 'user') {
      throw new ForbiddenException();
    }
  }
}
