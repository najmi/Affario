import { randomBytes, randomUUID, scryptSync } from 'crypto';
import { Buffer } from 'buffer';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { RequestIdMiddleware } from '../../src/common/middleware/request-id.middleware';
import { PrismaService } from '../../src/database/prisma.service';
import { OfferPublishingService } from '../../src/offers/offer-publishing.service';

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function uniquePhoneSuffix(): string {
  return randomUUID().replace(/[^0-9]/g, '').padEnd(7, '0').slice(0, 7);
}

async function ensurePublicApiFixtures(prisma: PrismaService): Promise<void> {
  const categoryId = '00000000-0000-4000-8002-000000000001';
  const subcategoryId = '00000000-0000-4000-8006-000000000002';
  const cityId = '00000000-0000-4000-8003-000000000001';
  const areaId = '00000000-0000-4000-8004-000000000001';
  const storeId = '00000000-0000-4000-8007-000000000001';
  const inactiveStoreId = '00000000-0000-4000-8007-000000000003';
  const branchId = '00000000-0000-4000-8008-000000000001';
  const inactiveBranchId = '00000000-0000-4000-8008-000000000003';

  await prisma.category.upsert({
    where: { id: categoryId },
    update: { nameAr: 'مطاعم ومقاهي', slug: 'restaurants-cafes', icon: 'utensils', sortOrder: 1, status: 'active' },
    create: { id: categoryId, nameAr: 'مطاعم ومقاهي', slug: 'restaurants-cafes', icon: 'utensils', sortOrder: 1, status: 'active' },
  });
  await prisma.subcategory.upsert({
    where: { id: subcategoryId },
    update: { categoryId, nameAr: 'عروض Affario للاختبار', slug: 'affario-e2e-public-subcategory', sortOrder: 1, status: 'active' },
    create: { id: subcategoryId, categoryId, nameAr: 'عروض Affario للاختبار', slug: 'affario-e2e-public-subcategory', sortOrder: 1, status: 'active' },
  });
  await prisma.city.upsert({
    where: { id: cityId },
    update: { nameAr: 'طرابلس', sortOrder: 1, status: 'active' },
    create: { id: cityId, nameAr: 'طرابلس', sortOrder: 1, status: 'active' },
  });
  await prisma.area.upsert({
    where: { id: areaId },
    update: { cityId, nameAr: 'حي الأندلس', sortOrder: 1, status: 'active' },
    create: { id: areaId, cityId, nameAr: 'حي الأندلس', sortOrder: 1, status: 'active' },
  });
  await prisma.store.upsert({
    where: { id: storeId },
    update: {
      nameAr: 'متجر Affario للاختبار',
      normalizedName: 'affario-e2e-public-store',
      categoryId,
      cityId,
      areaId,
      status: 'active',
      isFeatured: true,
    },
    create: {
      id: storeId,
      nameAr: 'متجر Affario للاختبار',
      normalizedName: 'affario-e2e-public-store',
      categoryId,
      cityId,
      areaId,
      status: 'active',
      isFeatured: true,
    },
  });
  await prisma.store.upsert({
    where: { id: inactiveStoreId },
    update: {
      nameAr: 'متجر Affario غير نشط للاختبار',
      normalizedName: 'affario-e2e-inactive-store',
      categoryId,
      cityId,
      areaId,
      status: 'suspended',
    },
    create: {
      id: inactiveStoreId,
      nameAr: 'متجر Affario غير نشط للاختبار',
      normalizedName: 'affario-e2e-inactive-store',
      categoryId,
      cityId,
      areaId,
      status: 'suspended',
    },
  });
  await prisma.branch.upsert({
    where: { id: branchId },
    update: { storeId, name: 'Affario E2E Branch', cityId, areaId, status: 'active' },
    create: { id: branchId, storeId, name: 'Affario E2E Branch', cityId, areaId, status: 'active' },
  });
  await prisma.branch.upsert({
    where: { id: inactiveBranchId },
    update: { storeId, name: 'Affario E2E Inactive Branch', cityId, areaId, status: 'inactive' },
    create: { id: inactiveBranchId, storeId, name: 'Affario E2E Inactive Branch', cityId, areaId, status: 'inactive' },
  });

  const activeStart = new Date('2020-01-01');
  const activeEnd = new Date('2099-12-31');
  const fixtures = [
    { id: '00000000-0000-4000-8009-000000000001', status: 'draft', startDate: activeStart, endDate: activeEnd, branchId },
    { id: '00000000-0000-4000-8009-000000000003', status: 'pending_review', startDate: activeStart, endDate: activeEnd, branchId },
    { id: '00000000-0000-4000-8009-000000000004', status: 'active', startDate: activeStart, endDate: activeEnd, branchId, isFeatured: true },
    { id: '00000000-0000-4000-8009-000000000005', status: 'rejected', startDate: activeStart, endDate: activeEnd, branchId },
    { id: '00000000-0000-4000-8009-000000000006', status: 'active', startDate: new Date('2099-01-01'), endDate: new Date('2099-12-31'), branchId },
    { id: '00000000-0000-4000-8009-000000000007', status: 'active', startDate: new Date('2020-01-01'), endDate: new Date('2020-01-02'), branchId },
    { id: '00000000-0000-4000-8009-000000000008', status: 'paused', startDate: activeStart, endDate: activeEnd, branchId },
    { id: '00000000-0000-4000-8009-000000000009', status: 'active', startDate: activeStart, endDate: activeEnd, branchId: inactiveBranchId },
    { id: '00000000-0000-4000-8009-000000000010', status: 'active', startDate: activeStart, endDate: activeEnd, branchId: null, storeId: inactiveStoreId },
  ];
  const fixtureCreatedAt = new Date();

  for (const fixture of fixtures) {
    const data = {
      storeId: fixture.storeId ?? storeId,
      branchId: fixture.branchId,
      scope: fixture.branchId ? 'branch' : 'store',
      title: fixture.id.endsWith('004') ? 'Affario active offer' : `Affario public fixture ${fixture.id.slice(-3)}`,
      description: 'Affario public API fixture',
      categoryId,
      discountType: 'percentage',
      discountValue: 20,
      displayDiscountLabel: '20%',
      startDate: fixture.startDate,
      endDate: fixture.endDate,
      status: fixture.status,
      isFeatured: fixture.isFeatured ?? false,
      shareCount: fixture.isFeatured ? 1_000_000 : 0,
      createdAt: fixtureCreatedAt,
      internalReviewNote: fixture.id.endsWith('004') ? 'internal-only fixture note' : null,
      merchantVisibleReviewNote: fixture.id.endsWith('004') ? 'merchant-only fixture note' : null,
      reviewedByAdminUserId: null,
      rejectionReason: fixture.status === 'rejected' ? 'fixture rejection' : null,
    };
    await prisma.deal.upsert({ where: { id: fixture.id }, update: data, create: { id: fixture.id, ...data } });
  }
}

async function cleanupPublicApiFixtures(prisma: PrismaService): Promise<void> {
  // This is the only taxonomy record created exclusively by this E2E suite.
  // The other fixed public IDs are baseline seed IDs and must never be deleted here.
  await prisma.subcategory.deleteMany({
    where: {
      id: '00000000-0000-4000-8006-000000000002',
      slug: 'affario-e2e-public-subcategory',
    },
  });
}

describe('App auth and smoke endpoints', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let publishing: OfferPublishingService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    const config = app.get(ConfigService);
    app.use(new RequestIdMiddleware(config).use);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    prisma = app.get(PrismaService);
    publishing = app.get(OfferPublishingService);
    await app.init();

    await ensurePublicApiFixtures(prisma);

    const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
    await prisma.adminUser.upsert({
      where: { email: 'suspended@affario.local' },
      update: {
        passwordHash: hashPassword('AffarioAdmin123!'),
        roleId: adminRole.id,
        status: 'suspended',
      },
      create: {
        email: 'suspended@affario.local',
        passwordHash: hashPassword('AffarioAdmin123!'),
        name: 'Suspended Admin',
        roleId: adminRole.id,
        status: 'suspended',
      },
    });
  });

  afterAll(async () => {
    try {
      await cleanupPublicApiFixtures(prisma);
    } finally {
      await app.close();
    }
  });

  it('serves public health and taxonomy endpoints', async () => {
    const server = app.getHttpServer();

    await request(server).get('/health').expect(200);
    await request(server)
      .get('/categories')
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.status).toBeUndefined();
        expect(body.data.length).toBeGreaterThan(0);
      });
    await request(server)
      .get('/categories/00000000-0000-4000-8002-000000000001/subcategories')
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.length).toBeGreaterThan(0);
      });
  });

  it('serves safe public home, offer, store, search, and filter APIs', async () => {
    const server = app.getHttpServer();
    const publishableOfferId = '00000000-0000-4000-8009-000000000004';
    const excludedOfferIds = [
      '00000000-0000-4000-8009-000000000001',
      '00000000-0000-4000-8009-000000000003',
      '00000000-0000-4000-8009-000000000005',
      '00000000-0000-4000-8009-000000000006',
      '00000000-0000-4000-8009-000000000007',
      '00000000-0000-4000-8009-000000000008',
      '00000000-0000-4000-8009-000000000009',
      '00000000-0000-4000-8009-000000000010',
    ];

    await request(server)
      .get('/public/home')
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.requestId).toBeDefined();
        expect(body.data.featuredOffers.some((offer: { id: string }) => offer.id === publishableOfferId)).toBe(true);
        expect(body.data.latestOffers.some((offer: { id: string }) => offer.id === publishableOfferId)).toBe(true);
        expect(body.data.categories.length).toBeGreaterThan(0);
        expect(body.data.stores.length).toBeGreaterThan(0);
      });

    const offers = await request(server).get('/public/offers?limit=100').expect(200);
    const publicIds = offers.body.data.items.map((offer: { id: string }) => offer.id);
    expect(publicIds).toContain(publishableOfferId);
    for (const id of excludedOfferIds) {
      expect(publicIds).not.toContain(id);
    }
    expect(offers.body.data.pagination.limit).toBe(100);
    expect(JSON.stringify(offers.body)).not.toContain('internalReviewNote');
    expect(JSON.stringify(offers.body)).not.toContain('merchantVisibleReviewNote');
    expect(JSON.stringify(offers.body)).not.toContain('reviewedByAdminUserId');
    expect(JSON.stringify(offers.body)).not.toContain('passwordHash');

    await request(server)
      .get('/public/offers')
      .query({ categoryId: '00000000-0000-4000-8002-000000000001' })
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.items.every(
            (offer: { category: { id: string } }) =>
              offer.category.id === '00000000-0000-4000-8002-000000000001',
          ),
        ).toBe(true);
      });
    await request(server)
      .get('/public/offers')
      .query({ storeId: '00000000-0000-4000-8007-000000000001' })
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.items.every(
            (offer: { store: { id: string } }) =>
              offer.store.id === '00000000-0000-4000-8007-000000000001',
          ),
        ).toBe(true);
      });
    await request(server)
      .get('/public/offers')
      .query({ q: 'active offer', sort: 'popular' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.items.some((offer: { id: string }) => offer.id === publishableOfferId)).toBe(true);
      });

    await request(server)
      .get(`/public/offers/${publishableOfferId}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.id).toBe(publishableOfferId);
        expect(body.data.store.id).toBe('00000000-0000-4000-8007-000000000001');
        expect(body.data.deepLink).toBe(`affario://offers/${publishableOfferId}`);
        expect(body.data.internalReviewNote).toBeUndefined();
        expect(body.data.rejectionReason).toBeUndefined();
      });
    for (const id of excludedOfferIds) {
      await request(server).get(`/public/offers/${id}`).expect(404);
    }

    await request(server)
      .get('/public/stores')
      .expect(200)
      .expect(({ body }) => {
        const storeIds = body.data.items.map((store: { id: string }) => store.id);
        expect(storeIds).toContain('00000000-0000-4000-8007-000000000001');
        expect(storeIds).not.toContain('00000000-0000-4000-8007-000000000003');
      });
    await request(server)
      .get('/public/stores/00000000-0000-4000-8007-000000000001')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.offers.some((offer: { id: string }) => offer.id === publishableOfferId)).toBe(true);
        expect(
          body.data.branches.some(
            (branch: { id: string }) =>
              branch.id === '00000000-0000-4000-8008-000000000003',
          ),
        ).toBe(false);
        expect(body.data.merchantUsers).toBeUndefined();
      });
    await request(server)
      .get('/public/stores/00000000-0000-4000-8007-000000000003')
      .expect(404);

    await request(server).get('/public/offers?limit=101').expect(400);
    await request(server).get('/public/offers/not-a-uuid').expect(400);
    await request(server)
      .get('/public/offers')
      .query({ subcategoryId: '00000000-0000-4000-8006-000000000001' })
      .expect(400);
  });

  it('supports user OTP identity, profile, favorites, suggestions, refresh, and logout', async () => {
    const server = app.getHttpServer();
    const suffix = uniquePhoneSuffix();
    const phone = `+21891${suffix}`;
    const secondPhone = `+21892${suffix}`;
    const expiredPhone = `+21893${suffix}`;

    await request(server).post('/user-auth/request-otp').send({ phone: '12345' }).expect(400);
    const otpRequest = await request(server)
      .post('/user-auth/request-otp')
      .send({ phone })
      .expect(201);
    expect(otpRequest.body.data.developmentOtp).toMatch(/^\d{6}$/);

    await request(server)
      .post('/user-auth/verify-otp')
      .send({ phone, code: '000000' })
      .expect(401);
    const verified = await request(server)
      .post('/user-auth/verify-otp')
      .send({ phone, code: otpRequest.body.data.developmentOtp })
      .expect(201);
    const userToken = verified.body.data.accessToken;
    const userRefreshToken = verified.body.data.refreshToken;

    await request(server)
      .get('/user-auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.phone).toBe(phone);
        expect(body.data.permissions).toBeUndefined();
        expect(body.data.passwordHash).toBeUndefined();
      });
    await request(server)
      .patch('/users/me')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Affario Test User',
        preferredCityId: '00000000-0000-4000-8003-000000000001',
        areaId: '00000000-0000-4000-8004-000000000001',
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.name).toBe('Affario Test User');
        expect(body.data.preferredCityId).toBe(
          '00000000-0000-4000-8003-000000000001',
        );
      });

    const publishableOfferId = '00000000-0000-4000-8009-000000000004';
    await request(server)
      .post(`/users/me/favorites/offers/${publishableOfferId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post(`/users/me/favorites/offers/${publishableOfferId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post('/users/me/favorites/offers/00000000-0000-4000-8009-000000000001')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
    await request(server)
      .post('/users/me/favorites/offers/00000000-0000-4000-8009-000000000007')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
    await request(server)
      .get('/users/me/favorites/offers')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.filter((offer: { id: string }) => offer.id === publishableOfferId),
        ).toHaveLength(1);
        const serialized = JSON.stringify(body);
        expect(serialized).not.toContain('internalReviewNote');
        expect(serialized).not.toContain('reviewedByAdminUserId');
        expect(serialized).not.toContain('merchantVisibleReviewNote');
      });

    await request(server)
      .post('/users/me/favorites/stores/00000000-0000-4000-8007-000000000001')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post('/users/me/favorites/categories/00000000-0000-4000-8002-000000000001')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .get('/users/me/favorites/stores')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(1);
      });
    await request(server)
      .get('/users/me/favorites/categories')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(1);
      });

    await request(server).post('/users/me/suggest-stores').send({}).expect(401);
    await request(server)
      .post('/users/me/suggest-stores')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        storeName: 'Missing practical location',
        cityId: '00000000-0000-4000-8003-000000000001',
      })
      .expect(400);
    const suggestion = await request(server)
      .post('/users/me/suggest-stores')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        storeName: `Affario Suggested Store ${suffix}`,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId: '00000000-0000-4000-8004-000000000001',
        categoryId: '00000000-0000-4000-8002-000000000001',
        address: 'Tripoli test address',
        googleMapsUrl: 'https://maps.google.com/?q=Tripoli',
        instagramUrl: 'https://instagram.com/affario_test',
        notes: 'User suggestion e2e',
      })
      .expect(201);
    await request(server)
      .get('/users/me/suggest-stores')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.some((item: { id: string }) => item.id === suggestion.body.data.id),
        ).toBe(true);
      });

    const secondOtp = await request(server)
      .post('/user-auth/request-otp')
      .send({ phone: secondPhone })
      .expect(201);
    const secondVerified = await request(server)
      .post('/user-auth/verify-otp')
      .send({ phone: secondPhone, code: secondOtp.body.data.developmentOtp })
      .expect(201);
    await request(server)
      .get('/users/me/favorites/offers')
      .set('Authorization', `Bearer ${secondVerified.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(0);
      });

    const expiredOtp = await request(server)
      .post('/user-auth/request-otp')
      .send({ phone: expiredPhone })
      .expect(201);
    await prisma.userOtpChallenge.update({
      where: { id: expiredOtp.body.data.challengeId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await request(server)
      .post('/user-auth/verify-otp')
      .send({ phone: expiredPhone, code: expiredOtp.body.data.developmentOtp })
      .expect(401);

    const rateLimitedPhone = `+21894${suffix}`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await request(server)
        .post('/user-auth/request-otp')
        .send({ phone: rateLimitedPhone })
        .expect(201);
      await prisma.userOtpChallenge.updateMany({
        where: { phone: rateLimitedPhone },
        data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
      });
    }
    await request(server)
      .post('/user-auth/request-otp')
      .send({ phone: rateLimitedPhone })
      .expect(429);

    await request(server)
      .delete(`/users/me/favorites/offers/${publishableOfferId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    await request(server)
      .delete(`/users/me/favorites/offers/${publishableOfferId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    const refreshed = await request(server)
      .post('/user-auth/refresh')
      .send({ refreshToken: userRefreshToken })
      .expect(201);
    await request(server)
      .get('/user-auth/me')
      .set('Authorization', `Bearer ${refreshed.body.data.accessToken}`)
      .expect(200);
    await request(server)
      .post('/user-auth/logout')
      .set('Authorization', `Bearer ${refreshed.body.data.accessToken}`)
      .expect(201);
    await request(server)
      .post('/user-auth/refresh')
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401);
    const merchantLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    await request(server)
      .post('/user-auth/refresh')
      .send({ refreshToken: merchantLogin.body.data.refreshToken })
      .expect(401);

    const auditActions = await prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            'user_otp_requested',
            'user_otp_verified',
            'user_otp_failed',
            'user_login_success',
            'user_logout',
            'user_refresh_token_rotated',
            'user_suggested_store_created',
          ],
        },
      },
      select: { action: true },
    });
    const actions = new Set(auditActions.map((entry) => entry.action));
    for (const action of [
      'user_otp_requested',
      'user_otp_verified',
      'user_otp_failed',
      'user_login_success',
      'user_logout',
      'user_refresh_token_rotated',
      'user_suggested_store_created',
    ]) {
      expect(actions.has(action)).toBe(true);
    }

    await request(server).get('/public/home').expect(200);
  });

  it('supports secure media uploads, merchant linking, and public image URLs', async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;
    const secondLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.second@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const secondToken = secondLogin.body.data.accessToken;
    const adminLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'superadmin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);
    const adminToken = adminLogin.body.data.accessToken;
    const suffix = (Date.now() % 10_000_000).toString().padStart(7, '0');
    const userPhone = `+21896${suffix}`;
    const userOtp = await request(server)
      .post('/user-auth/request-otp')
      .send({ phone: userPhone })
      .expect(201);
    const userLogin = await request(server)
      .post('/user-auth/verify-otp')
      .send({ phone: userPhone, code: userOtp.body.data.developmentOtp })
      .expect(201);

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const webp = Buffer.from('RIFF0000WEBP', 'ascii');

    await request(server)
      .post('/media/uploads')
      .field('purpose', 'store_logo')
      .attach('file', png, { filename: 'logo.png', contentType: 'image/png' })
      .expect(401);
    await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${userLogin.body.data.accessToken}`)
      .field('purpose', 'store_logo')
      .attach('file', png, { filename: 'logo.png', contentType: 'image/png' })
      .expect(403);
    await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'invalid_purpose')
      .attach('file', png, { filename: 'logo.png', contentType: 'image/png' })
      .expect(400);
    await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'store_logo')
      .attach('file', Buffer.from('not an image'), {
        filename: 'bad.txt',
        contentType: 'text/plain',
      })
      .expect(400);
    await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'store_logo')
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'large.png',
        contentType: 'image/png',
      })
      .expect(413);

    const logoUpload = await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'store_logo')
      .attach('file', png, { filename: 'logo.png', contentType: 'image/png' })
      .expect(201);
    const coverUpload = await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'store_cover')
      .attach('file', jpeg, { filename: 'cover.jpg', contentType: 'image/jpeg' })
      .expect(201);
    const offerUpload = await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('purpose', 'offer_image')
      .attach('file', webp, { filename: 'offer.webp', contentType: 'image/webp' })
      .expect(201);
    for (const upload of [logoUpload, coverUpload, offerUpload]) {
      expect(upload.body.data.imageUrl).toMatch(/^\/uploads\/[0-9a-f-]+\.(png|jpg|webp)$/);
      expect(upload.body.data.storageKey).toBeUndefined();
      expect(JSON.stringify(upload.body)).not.toContain(process.cwd());
    }

    await request(server)
      .patch('/merchant/store/media')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ logoImageId: coverUpload.body.data.id })
      .expect(400);
    await request(server)
      .patch('/merchant/store/media')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        logoImageId: logoUpload.body.data.id,
        coverImageId: coverUpload.body.data.id,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.logoImageUrl).toBe(logoUpload.body.data.imageUrl);
        expect(body.data.coverImageUrl).toBe(coverUpload.body.data.imageUrl);
      });

    const secondLogo = await request(server)
      .post('/media/uploads')
      .set('Authorization', `Bearer ${secondToken}`)
      .field('purpose', 'store_logo')
      .attach('file', png, { filename: 'second-logo.png', contentType: 'image/png' })
      .expect(201);
    await request(server)
      .patch('/merchant/store/media')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ logoImageId: secondLogo.body.data.id })
      .expect(403);

    const createdOffer = await request(server)
      .post('/merchant/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: `Affario media offer ${suffix}`,
        categoryId: '00000000-0000-4000-8002-000000000001',
        branchId: '00000000-0000-4000-8008-000000000001',
        scope: 'branch',
        discountType: 'percentage',
        discountValue: 20,
        startDate: '2026-01-01',
        endDate: '2030-12-31',
      })
      .expect(201);
    const offerId = createdOffer.body.data.id;

    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ imageId: logoUpload.body.data.id })
      .expect(400);
    await request(server)
      .patch('/merchant/offers/00000000-0000-4000-8009-000000000002/media')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(404);
    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.imageUrl).toBe(offerUpload.body.data.imageUrl);
      });
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(409);
    await request(server)
      .patch(`/admin/offers/${offerId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(server)
      .get('/public/stores/00000000-0000-4000-8007-000000000001')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.logoImageId).toBe(logoUpload.body.data.id);
        expect(body.data.logoImageUrl).toBe(logoUpload.body.data.imageUrl);
        expect(body.data.coverImageId).toBe(coverUpload.body.data.id);
        expect(body.data.coverImageUrl).toBe(coverUpload.body.data.imageUrl);
      });
    await request(server)
      .get(`/public/offers/${offerId}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.imageId).toBe(offerUpload.body.data.id);
        expect(body.data.imageUrl).toBe(offerUpload.body.data.imageUrl);
        const serialized = JSON.stringify(body);
        expect(serialized).not.toContain('storageKey');
        expect(serialized).not.toContain(process.cwd());
      });

    const auditActions = await prisma.auditLog.findMany({
      where: {
        action: { in: ['media_uploaded', 'store_media_updated', 'offer_media_updated'] },
      },
      select: { action: true },
    });
    const actions = new Set(auditActions.map((entry) => entry.action));
    expect(actions.has('media_uploaded')).toBe(true);
    expect(actions.has('store_media_updated')).toBe(true);
    expect(actions.has('offer_media_updated')).toBe(true);
  });

  it('supports login, me, refresh, and logout', async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post('/auth/login')
      .send({ identifier: 'superadmin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);

    expect(login.body.success).toBe(true);
    expect(login.body.data.accessToken).toBeDefined();
    expect(login.body.data.refreshToken).toBeDefined();

    await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.email).toBe('superadmin@affario.local');
        expect(body.data.role).toBe('super_admin');
        expect(body.data.permissions).toContain('view_audit_logs');
        expect(body.data.passwordHash).toBeUndefined();
      });

    const refreshed = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(201);
    expect(refreshed.body.data.accessToken).toBeDefined();
    expect(refreshed.body.data.refreshToken).toBeDefined();

    await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe('UNAUTHORIZED');
      });

    await request(server)
      .post('/auth/logout')
      .set('Authorization', `Bearer ${refreshed.body.data.accessToken}`)
      .expect(201);

    await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe('UNAUTHORIZED');
      });

    await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${refreshed.body.data.accessToken}`)
      .expect(401);
  });

  it('accepts a newly issued access token on GET /auth/me', async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post('/auth/login')
      .send({ identifier: 'superadmin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);

    await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe('superadmin@affario.local');
        expect(body.requestId).toBeDefined();
      });
  });

  it('accepts a newly issued merchant owner access token on GET /auth/me', async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);

    expect(login.body.data.accessToken).toBeDefined();
    expect(login.body.data.accessToken).not.toBe(login.body.data.refreshToken);

    await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe('merchant.owner@affario.local');
        expect(body.data.role).toBe('merchant_owner');
        expect(body.requestId).toBeDefined();
      });
  });

  it('rejects invalid refresh tokens without requiring an access token', async () => {
    const server = app.getHttpServer();

    await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-valid-refresh-token' })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe('UNAUTHORIZED');
      });

    await request(server).get('/auth/me').expect(401);
  });

  it('rejects invalid and suspended logins without account disclosure', async () => {
    const server = app.getHttpServer();

    await request(server)
      .post('/auth/login')
      .send({ identifier: 'nobody@affario.local', password: 'WrongPassword123!' })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe('UNAUTHORIZED');
      });

    await request(server)
      .post('/auth/login')
      .send({ identifier: 'suspended@affario.local', password: 'AffarioAdmin123!' })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe('UNAUTHORIZED');
      });
  });

  it('protects admin audit logs by role and permission', async () => {
    const server = app.getHttpServer();

    await request(server).get('/admin/audit-logs').expect(401);

    const merchantOwnerLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);

    await request(server)
      .get('/admin/audit-logs')
      .set('Authorization', `Bearer ${merchantOwnerLogin.body.data.accessToken}`)
      .expect(403);

    const merchantStaffLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.staff@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);

    await request(server)
      .get('/admin/audit-logs')
      .set('Authorization', `Bearer ${merchantStaffLogin.body.data.accessToken}`)
      .expect(403);

    const adminLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'admin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);

    await request(server)
      .get('/admin/audit-logs')
      .set('Authorization', `Bearer ${adminLogin.body.data.accessToken}`)
      .expect(200);
  });

  it('supports merchant profile, branches, offers, and ownership boundaries', async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;

    await request(server).get('/merchant/me').expect(401);

    await request(server)
      .get('/merchant/me')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe('merchant.owner@affario.local');
        expect(body.data.role).toBe('merchant_owner');
        expect(body.data.store.id).toBe('00000000-0000-4000-8007-000000000001');
        expect(body.data.passwordHash).toBeUndefined();
      });

    await request(server)
      .get('/merchant/store')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.id).toBe('00000000-0000-4000-8007-000000000001');
        expect(body.data.branchCount).toBeGreaterThan(0);
      });

    await request(server)
      .patch('/merchant/store')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ description: 'Merchant-owned profile update', phone: '0912345678' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.description).toBe('Merchant-owned profile update');
        expect(body.data.categoryId).toBe('00000000-0000-4000-8002-000000000001');
      });

    await request(server)
      .patch('/merchant/store')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ categoryId: '00000000-0000-4000-8002-000000000002' })
      .expect(400);

    const createdBranch = await request(server)
      .post('/merchant/branches')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Affario E2E Branch',
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId: '00000000-0000-4000-8004-000000000001',
        address: 'Tripoli E2E address',
        phone: '+218910000123',
      })
      .expect(201);
    expect(createdBranch.body.data.storeId).toBe('00000000-0000-4000-8007-000000000001');

    await request(server)
      .patch(`/merchant/branches/${createdBranch.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Affario E2E Branch Updated' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.name).toBe('Affario E2E Branch Updated');
      });

    await request(server)
      .patch('/merchant/branches/00000000-0000-4000-8008-000000000002')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Should Not Update' })
      .expect(404);

    const createdOffer = await request(server)
      .post('/merchant/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Affario E2E Offer',
        description: 'Merchant owned offer',
        categoryId: '00000000-0000-4000-8002-000000000001',
        subcategoryId: '00000000-0000-4000-8006-000000000001',
        branchId: createdBranch.body.data.id,
        scope: 'branch',
        discountType: 'percentage',
        discountValue: 25,
        displayDiscountLabel: '25%',
        startDate: '2026-08-01',
        endDate: '2026-08-31',
      })
      .expect(201);
    expect(createdOffer.body.data.storeId).toBe('00000000-0000-4000-8007-000000000001');
    expect(createdOffer.body.data.status).toBe('draft');

    const olderTimestamp = new Date('2024-01-01T00:00:00.000Z');
    const newerTimestamp = new Date('2025-01-01T00:00:00.000Z');
    await prisma.deal.update({
      where: { id: createdOffer.body.data.id },
      data: { createdAt: olderTimestamp, updatedAt: olderTimestamp },
    });
    const newerOffer = await request(server)
      .post('/merchant/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Affario newer creation sort offer',
        description: 'Created after the older draft',
        categoryId: '00000000-0000-4000-8002-000000000001',
        subcategoryId: '00000000-0000-4000-8006-000000000001',
        branchId: createdBranch.body.data.id,
        scope: 'branch',
        discountType: 'percentage',
        discountValue: 20,
        displayDiscountLabel: '20%',
        startDate: '2026-08-01',
        endDate: '2026-08-31',
      })
      .expect(201);
    await prisma.deal.update({
      where: { id: newerOffer.body.data.id },
      data: { createdAt: newerTimestamp, updatedAt: newerTimestamp },
    });

    const updatedOffer = await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Affario E2E Offer Updated' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.title).toBe('Affario E2E Offer Updated');
        expect(body.data.createdAt).toBe(olderTimestamp.toISOString());
        expect(new Date(body.data.updatedAt).getTime()).toBeGreaterThan(newerTimestamp.getTime());
      });

    const newerOfferForSort = {
      ...newerOffer.body.data,
      createdAt: newerTimestamp.toISOString(),
      updatedAt: newerTimestamp.toISOString(),
    };
    const sortByUpdated = [updatedOffer.body.data, newerOfferForSort].sort(
      (first, second) => new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime(),
    );
    const sortByCreated = [updatedOffer.body.data, newerOfferForSort].sort(
      (first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
    );
    expect(sortByUpdated[0].id).toBe(createdOffer.body.data.id);
    expect(sortByCreated[0].id).toBe(newerOffer.body.data.id);

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'price_drop',
        discountValue: null,
        displayDiscountLabel: null,
        priceBefore: 200,
        priceAfter: 150,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe('price_drop');
        expect(body.data.discountValue).toBeNull();
        expect(body.data.priceBefore).toBe(200);
        expect(body.data.priceAfter).toBe(150);
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'fixed_amount',
        discountValue: 100,
        displayDiscountLabel: null,
        priceBefore: null,
        priceAfter: null,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe('fixed_amount');
        expect(body.data.discountValue).toBe(100);
        expect(body.data.priceBefore).toBeNull();
        expect(body.data.priceAfter).toBeNull();
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'price_drop',
        discountValue: null,
        displayDiscountLabel: null,
        priceBefore: 200,
        priceAfter: 150,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe('price_drop');
        expect(body.data.discountValue).toBeNull();
        expect(body.data.priceBefore).toBe(200);
        expect(body.data.priceAfter).toBe(150);
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'active' })
      .expect(403);

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}/submit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    await request(server)
      .patch('/merchant/offers/00000000-0000-4000-8009-000000000002')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Should Not Update' })
      .expect(404);

    const staffLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.staff@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const staffToken = staffLogin.body.data.accessToken;

    await request(server)
      .get('/merchant/store')
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(200);

    await request(server)
      .post('/merchant/branches')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        name: 'Staff Should Not Create',
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId: '00000000-0000-4000-8004-000000000001',
      })
      .expect(403);

    await request(server)
      .delete(`/merchant/branches/${createdBranch.body.data.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('inactive');
      });
  });

  it('supports merchant submission and permission-protected admin offer review lifecycle', async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.owner@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;
    const staffLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'merchant.staff@affario.local', password: 'AffarioMerchant123!' })
      .expect(201);
    const staffToken = staffLogin.body.data.accessToken;
    const superAdminLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'superadmin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);
    const superAdminToken = superAdminLogin.body.data.accessToken;
    const adminLogin = await request(server)
      .post('/auth/login')
      .send({ identifier: 'admin@affario.local', password: 'AffarioAdmin123!' })
      .expect(201);
    const adminToken = adminLogin.body.data.accessToken;

    await request(server).get('/admin/offers/review-queue').expect(401);
    await request(server)
      .get('/admin/offers/review-queue')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(403);
    await request(server)
      .get('/admin/offers/review-queue')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const offerPayload = {
      title: 'Affario review lifecycle offer',
      description: 'Admin review e2e offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      subcategoryId: '00000000-0000-4000-8006-000000000001',
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      discountType: 'percentage',
      discountValue: 20,
      displayDiscountLabel: '20%',
      startDate: '2026-01-01',
      endDate: '2030-12-31',
    };
    const created = await request(server)
      .post('/merchant/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(offerPayload)
      .expect(201);
    const offerId = created.body.data.id;

    await request(server)
      .patch(`/merchant/offers/${offerId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'active' })
      .expect(403);
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(403);
    await request(server)
      .patch('/merchant/offers/00000000-0000-4000-8009-000000000002/submit')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('pending_review');
      });

    await request(server)
      .patch(`/merchant/offers/${offerId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Pending offers are immutable' })
      .expect(409);

    await request(server)
      .get('/admin/offers/review-queue')
      .query({ storeId: '00000000-0000-4000-8007-000000000001', page: 1, limit: 100 })
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.items.some((item: { id: string }) => item.id === offerId)).toBe(true);
      });
    await request(server)
      .get(`/admin/offers/${offerId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.store.id).toBe('00000000-0000-4000-8007-000000000001');
        expect(body.data.category.id).toBe('00000000-0000-4000-8002-000000000001');
      });

    await request(server)
      .patch(`/admin/offers/${offerId}/approve`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('active');
        expect(body.data.reviewedBy.email).toBe('superadmin@affario.local');
      });
    const publishable = await publishing.findPublishableOffers(new Date('2026-06-24T12:00:00Z'));
    expect(publishable.some((deal) => deal.id === offerId)).toBe(true);

    await request(server)
      .patch(`/admin/offers/${offerId}/pause`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'Temporary operations pause' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('paused');
      });
    await request(server)
      .patch(`/admin/offers/${offerId}/resume`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('active');
      });

    const rejectable = await request(server)
      .post('/merchant/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...offerPayload, title: 'Affario rejectable offer' })
      .expect(201);
    await request(server)
      .patch(`/merchant/offers/${rejectable.body.data.id}/submit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    await request(server)
      .patch(`/admin/offers/${rejectable.body.data.id}/reject`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({})
      .expect(400);
    await request(server)
      .patch(`/admin/offers/${rejectable.body.data.id}/reject`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'Offer terms need clarification' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('rejected');
        expect(body.data.rejectionReason).toBe('Offer terms need clarification');
      });

    const expiredId = randomUUID();
    await prisma.deal.create({
      data: {
        id: expiredId,
        storeId: '00000000-0000-4000-8007-000000000001',
        branchId: '00000000-0000-4000-8008-000000000001',
        scope: 'branch',
        title: 'Affario expired review offer',
        categoryId: '00000000-0000-4000-8002-000000000001',
        startDate: new Date('2025-01-01'),
        endDate: new Date('2025-01-31'),
        status: 'pending_review',
      },
    });
    await request(server)
      .patch(`/admin/offers/${expiredId}/approve`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(409);
    expect((await prisma.deal.findUniqueOrThrow({ where: { id: expiredId } })).status).toBe(
      'expired',
    );

    const auditActions = await prisma.auditLog.findMany({
      where: {
        entityId: { in: [offerId, rejectable.body.data.id] },
        action: {
          in: [
            'offer_submitted_for_review',
            'offer_approved',
            'offer_rejected',
            'offer_paused_by_admin',
            'offer_resumed_by_admin',
            'merchant_attempted_forbidden_status_change',
          ],
        },
      },
      select: { action: true },
    });
    expect(new Set(auditActions.map((entry) => entry.action))).toEqual(
      new Set([
        'offer_submitted_for_review',
        'offer_approved',
        'offer_rejected',
        'offer_paused_by_admin',
        'offer_resumed_by_admin',
        'merchant_attempted_forbidden_status_change',
      ]),
    );
  });
});
