import { randomBytes, randomUUID, scryptSync } from "crypto";
import { Buffer } from "buffer";
import { access, mkdtemp, rm, unlink } from "fs/promises";
import { tmpdir } from "os";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import {
  static as serveStatic,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { join } from "path";
import * as request from "supertest";
import { AppModule } from "../../src/app.module";
import { AllExceptionsFilter } from "../../src/common/filters/all-exceptions.filter";
import { configureCors } from "../../src/common/http/configure-cors";
import { RequestIdMiddleware } from "../../src/common/middleware/request-id.middleware";
import { PrismaService } from "../../src/database/prisma.service";
import { OfferPublishingService } from "../../src/offers/offer-publishing.service";
import { assertE2eDatabaseSafety } from "./e2e-database-safety";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

const E2E = {
  marker: "affario-e2e-728",
  requestIdPrefix: "affario-e2e-728-",
  phones: [
    "+218917280001",
    "+218917280002",
    "+218917280003",
    "+218917280004",
    "+218917280005",
    "+218917280006",
    "+218917280007",
  ],
  storeRequestName: "affario-e2e-728 suggested store",
  password: "AffarioE2E728!",
  ids: {
    category: "00000000-0000-4000-9e28-000000000001",
    subcategory: "00000000-0000-4000-9e28-000000000002",
    city: "00000000-0000-4000-9e28-000000000003",
    area: "00000000-0000-4000-9e28-000000000004",
    primaryStore: "00000000-0000-4000-9e28-000000000005",
    inactiveStore: "00000000-0000-4000-9e28-000000000006",
    secondStore: "00000000-0000-4000-9e28-000000000007",
    primaryBranch: "00000000-0000-4000-9e28-000000000008",
    inactiveBranch: "00000000-0000-4000-9e28-000000000009",
    secondBranch: "00000000-0000-4000-9e28-000000000010",
    draftDeal: "00000000-0000-4000-9e28-000000000011",
    pendingDeal: "00000000-0000-4000-9e28-000000000012",
    activeDeal: "00000000-0000-4000-9e28-000000000013",
    rejectedDeal: "00000000-0000-4000-9e28-000000000014",
    futureDeal: "00000000-0000-4000-9e28-000000000015",
    expiredDeal: "00000000-0000-4000-9e28-000000000016",
    pausedDeal: "00000000-0000-4000-9e28-000000000017",
    inactiveBranchDeal: "00000000-0000-4000-9e28-000000000018",
    inactiveStoreDeal: "00000000-0000-4000-9e28-000000000019",
    owner: "00000000-0000-4000-9e28-000000000020",
    staff: "00000000-0000-4000-9e28-000000000021",
    secondOwner: "00000000-0000-4000-9e28-000000000022",
    superAdmin: "00000000-0000-4000-9e28-000000000023",
    admin: "00000000-0000-4000-9e28-000000000024",
    suspendedAdmin: "00000000-0000-4000-9e28-000000000025",
    secondDeal: "00000000-0000-4000-9e28-000000000026",
    facetAreaB: "00000000-0000-4000-9e28-000000000027",
    facetStore: "00000000-0000-4000-9e28-000000000028",
    facetBranchAreaA: "00000000-0000-4000-9e28-000000000029",
    facetBranchAreaB: "00000000-0000-4000-9e28-000000000030",
    facetAreaC: "00000000-0000-4000-9e28-000000000031",
    facetInactiveBranchAreaC: "00000000-0000-4000-9e28-000000000032",
    facetDuplicateDeal: "00000000-0000-4000-9e28-000000000033",
    facetMultiAreaDeal: "00000000-0000-4000-9e28-000000000034",
    facetInactiveBranchDeal: "00000000-0000-4000-9e28-000000000035",
    facetStoreBranchAreaA: "00000000-0000-4000-9e28-000000000036",
    facetStoreBranchAreaB: "00000000-0000-4000-9e28-000000000037",
    canonicalAreaCity: "00000000-0000-4000-9e28-000000000038",
    canonicalArea: "00000000-0000-4000-9e28-000000000039",
    canonicalCafeStore: "00000000-0000-4000-9e28-000000000040",
    canonicalRestaurantStore: "00000000-0000-4000-9e28-000000000041",
    canonicalCafeBranch: "00000000-0000-4000-9e28-000000000042",
    canonicalRestaurantBranch: "00000000-0000-4000-9e28-000000000043",
    canonicalCafeDeal: "00000000-0000-4000-9e28-000000000044",
    canonicalRestaurantDeal: "00000000-0000-4000-9e28-000000000045",
  },
  emails: {
    owner: "merchant.owner.e2e-728@affario.local",
    staff: "merchant.staff.e2e-728@affario.local",
    secondOwner: "merchant.second.e2e-728@affario.local",
    superAdmin: "superadmin.e2e-728@affario.local",
    admin: "admin.e2e-728@affario.local",
    suspendedAdmin: "suspended.e2e-728@affario.local",
    managedAdmin: "managed.e2e-728@affario.local",
  },
} as const;

const fixedDealIds = [
  E2E.ids.draftDeal,
  E2E.ids.pendingDeal,
  E2E.ids.activeDeal,
  E2E.ids.rejectedDeal,
  E2E.ids.futureDeal,
  E2E.ids.expiredDeal,
  E2E.ids.pausedDeal,
  E2E.ids.inactiveBranchDeal,
  E2E.ids.inactiveStoreDeal,
  E2E.ids.secondDeal,
  E2E.ids.facetDuplicateDeal,
  E2E.ids.facetMultiAreaDeal,
  E2E.ids.facetInactiveBranchDeal,
  E2E.ids.canonicalCafeDeal,
  E2E.ids.canonicalRestaurantDeal,
] as const;

const runtime = {
  branchIds: new Set<string>(),
  dealIds: new Set<string>(),
  mediaIds: new Set<string>(),
  otpChallengeIds: new Set<string>(),
  storeRequestIds: new Set<string>(),
  userIds: new Set<string>(),
};

let e2ePhoneIndex = 0;
let e2eMediaRoot = "";

type BaselineFingerprints = {
  subcategory: unknown;
  store: unknown;
  branch: unknown;
  deal: unknown;
};

function e2ePhone(): string {
  const phone = E2E.phones[e2ePhoneIndex];
  e2ePhoneIndex += 1;
  if (phone == null) {
    throw new Error(
      "E2E test requested more deterministic phone identities than configured.",
    );
  }
  return phone;
}

function trackedDealIds(): string[] {
  return [...fixedDealIds, ...runtime.dealIds];
}

function trackedBranchIds(): string[] {
  return [
    E2E.ids.primaryBranch,
    E2E.ids.inactiveBranch,
    E2E.ids.secondBranch,
    E2E.ids.facetBranchAreaA,
    E2E.ids.facetBranchAreaB,
    E2E.ids.facetInactiveBranchAreaC,
    E2E.ids.facetStoreBranchAreaA,
    E2E.ids.facetStoreBranchAreaB,
    E2E.ids.canonicalCafeBranch,
    E2E.ids.canonicalRestaurantBranch,
    ...runtime.branchIds,
  ];
}

function resetRuntime(): void {
  runtime.branchIds.clear();
  runtime.dealIds.clear();
  runtime.mediaIds.clear();
  runtime.otpChallengeIds.clear();
  runtime.storeRequestIds.clear();
  runtime.userIds.clear();
  e2ePhoneIndex = 0;
}

async function captureBaselineFingerprints(
  prisma: PrismaService,
): Promise<BaselineFingerprints> {
  const [subcategory, store, branch, deal] = await Promise.all([
    prisma.subcategory.findUniqueOrThrow({
      where: { id: "00000000-0000-4000-8006-000000000002" },
      select: {
        id: true,
        categoryId: true,
        nameAr: true,
        slug: true,
        sortOrder: true,
        status: true,
      },
    }),
    prisma.store.findUniqueOrThrow({
      where: { id: "00000000-0000-4000-8007-000000000001" },
      select: {
        id: true,
        nameAr: true,
        normalizedName: true,
        categoryId: true,
        cityId: true,
        areaId: true,
        description: true,
        phone: true,
        whatsapp: true,
        logoImageId: true,
        coverImageId: true,
        status: true,
        isFeatured: true,
      },
    }),
    prisma.branch.findUniqueOrThrow({
      where: { id: "00000000-0000-4000-8008-000000000001" },
      select: {
        id: true,
        storeId: true,
        name: true,
        cityId: true,
        areaId: true,
        address: true,
        phone: true,
        whatsapp: true,
        status: true,
      },
    }),
    prisma.deal.findUniqueOrThrow({
      where: { id: "00000000-0000-4000-8009-000000000004" },
      select: {
        id: true,
        storeId: true,
        branchId: true,
        title: true,
        categoryId: true,
        status: true,
        startDate: true,
        endDate: true,
        isFeatured: true,
        shareCount: true,
      },
    }),
  ]);
  return { subcategory, store, branch, deal };
}

function utcFixtureDate(daysFromToday: number): Date {
  const today = new Date();
  return new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + daysFromToday),
  );
}

function offerDates() {
  return {
    startDate: utcFixtureDate(0).toISOString().slice(0, 10),
    endDate: utcFixtureDate(30).toISOString().slice(0, 10),
  };
}

async function ensurePublicApiFixtures(prisma: PrismaService): Promise<void> {
  const canonicalCafeCategoryId = "00000000-0000-4000-8002-000000000001";
  const canonicalRestaurantCategoryId = "00000000-0000-4000-8002-000000000005";
  const categoryId = E2E.ids.category;
  const subcategoryId = E2E.ids.subcategory;
  const cityId = E2E.ids.city;
  const areaId = E2E.ids.area;
  const storeId = E2E.ids.primaryStore;
  const inactiveStoreId = E2E.ids.inactiveStore;
  const branchId = E2E.ids.primaryBranch;
  const inactiveBranchId = E2E.ids.inactiveBranch;

  await Promise.all([
    prisma.category.findUniqueOrThrow({
      where: { id: canonicalCafeCategoryId },
    }),
    prisma.category.findUniqueOrThrow({
      where: { id: canonicalRestaurantCategoryId },
    }),
  ]);

  await prisma.category.upsert({
    where: { id: categoryId },
    update: {
      nameAr: "مطاعم ومقاهي للاختبار",
      slug: `${E2E.marker}-restaurants`,
      icon: "utensils",
      sortOrder: 1,
      status: "active",
    },
    create: {
      id: categoryId,
      nameAr: "مطاعم ومقاهي للاختبار",
      slug: `${E2E.marker}-restaurants`,
      icon: "utensils",
      sortOrder: 1,
      status: "active",
    },
  });
  await prisma.subcategory.upsert({
    where: { id: subcategoryId },
    update: {
      categoryId,
      nameAr: "عروض Affario E2E",
      slug: `${E2E.marker}-public-subcategory`,
      sortOrder: 1,
      status: "active",
    },
    create: {
      id: subcategoryId,
      categoryId,
      nameAr: "عروض Affario E2E",
      slug: `${E2E.marker}-public-subcategory`,
      sortOrder: 1,
      status: "active",
    },
  });
  await prisma.city.upsert({
    where: { id: cityId },
    update: { nameAr: "طرابلس E2E", sortOrder: 1, status: "active" },
    create: {
      id: cityId,
      nameAr: "طرابلس E2E",
      sortOrder: 1,
      status: "active",
    },
  });
  await prisma.area.upsert({
    where: { id: areaId },
    update: { cityId, nameAr: "حي E2E", sortOrder: 1, status: "active" },
    create: {
      id: areaId,
      cityId,
      nameAr: "حي E2E",
      sortOrder: 1,
      status: "active",
    },
  });
  await prisma.city.upsert({
    where: { id: E2E.ids.canonicalAreaCity },
    update: {
      nameAr: "Canonical Area E2E City",
      sortOrder: 2,
      status: "active",
    },
    create: {
      id: E2E.ids.canonicalAreaCity,
      nameAr: "Canonical Area E2E City",
      sortOrder: 2,
      status: "active",
    },
  });
  await prisma.area.upsert({
    where: { id: E2E.ids.canonicalArea },
    update: {
      cityId: E2E.ids.canonicalAreaCity,
      nameAr: "Canonical Area E2E",
      sortOrder: 1,
      status: "active",
    },
    create: {
      id: E2E.ids.canonicalArea,
      cityId: E2E.ids.canonicalAreaCity,
      nameAr: "Canonical Area E2E",
      sortOrder: 1,
      status: "active",
    },
  });
  await prisma.area.upsert({
    where: { id: E2E.ids.facetAreaB },
    update: { cityId, nameAr: "Facet Area B", sortOrder: 2, status: "active" },
    create: {
      id: E2E.ids.facetAreaB,
      cityId,
      nameAr: "Facet Area B",
      sortOrder: 2,
      status: "active",
    },
  });
  await prisma.area.upsert({
    where: { id: E2E.ids.facetAreaC },
    update: { cityId, nameAr: "Facet Area C", sortOrder: 3, status: "active" },
    create: {
      id: E2E.ids.facetAreaC,
      cityId,
      nameAr: "Facet Area C",
      sortOrder: 3,
      status: "active",
    },
  });
  await prisma.store.upsert({
    where: { id: storeId },
    update: {
      nameAr: "متجر Affario E2E",
      normalizedName: `${E2E.marker}-primary-store`,
      categoryId,
      cityId,
      areaId,
      status: "active",
      isFeatured: true,
    },
    create: {
      id: storeId,
      nameAr: "متجر Affario E2E",
      normalizedName: `${E2E.marker}-primary-store`,
      categoryId,
      cityId,
      areaId,
      status: "active",
      isFeatured: true,
    },
  });
  await prisma.store.upsert({
    where: { id: E2E.ids.canonicalCafeStore },
    update: {
      nameAr: "Canonical Cafe E2E Store",
      normalizedName: `${E2E.marker}-canonical-cafe-store`,
      categoryId: canonicalCafeCategoryId,
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
      isFeatured: false,
    },
    create: {
      id: E2E.ids.canonicalCafeStore,
      nameAr: "Canonical Cafe E2E Store",
      normalizedName: `${E2E.marker}-canonical-cafe-store`,
      categoryId: canonicalCafeCategoryId,
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
      isFeatured: false,
    },
  });
  await prisma.store.upsert({
    where: { id: E2E.ids.canonicalRestaurantStore },
    update: {
      nameAr: "Canonical Restaurant E2E Store",
      normalizedName: `${E2E.marker}-canonical-restaurant-store`,
      categoryId: canonicalRestaurantCategoryId,
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
      isFeatured: false,
    },
    create: {
      id: E2E.ids.canonicalRestaurantStore,
      nameAr: "Canonical Restaurant E2E Store",
      normalizedName: `${E2E.marker}-canonical-restaurant-store`,
      categoryId: canonicalRestaurantCategoryId,
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
      isFeatured: false,
    },
  });
  await prisma.store.upsert({
    where: { id: E2E.ids.facetStore },
    update: {
      nameAr: "Affario E2E Facet Store",
      normalizedName: `${E2E.marker}-facetstoreprobe`,
      categoryId,
      cityId,
      areaId,
      status: "active",
      isFeatured: true,
    },
    create: {
      id: E2E.ids.facetStore,
      nameAr: "Affario E2E Facet Store",
      normalizedName: `${E2E.marker}-facetstoreprobe`,
      categoryId,
      cityId,
      areaId,
      status: "active",
      isFeatured: true,
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.facetStoreBranchAreaA },
    update: {
      storeId: E2E.ids.facetStore,
      name: "Affario E2E Facet Store Branch A",
      cityId,
      areaId,
      status: "active",
    },
    create: {
      id: E2E.ids.facetStoreBranchAreaA,
      storeId: E2E.ids.facetStore,
      name: "Affario E2E Facet Store Branch A",
      cityId,
      areaId,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.facetStoreBranchAreaB },
    update: {
      storeId: E2E.ids.facetStore,
      name: "Affario E2E Facet Store Branch B",
      cityId,
      areaId: E2E.ids.facetAreaB,
      status: "active",
    },
    create: {
      id: E2E.ids.facetStoreBranchAreaB,
      storeId: E2E.ids.facetStore,
      name: "Affario E2E Facet Store Branch B",
      cityId,
      areaId: E2E.ids.facetAreaB,
      status: "active",
    },
  });
  await prisma.store.upsert({
    where: { id: inactiveStoreId },
    update: {
      nameAr: "متجر Affario E2E غير نشط",
      normalizedName: `${E2E.marker}-inactive-store`,
      categoryId,
      cityId,
      areaId,
      status: "suspended",
    },
    create: {
      id: inactiveStoreId,
      nameAr: "متجر Affario E2E غير نشط",
      normalizedName: `${E2E.marker}-inactive-store`,
      categoryId,
      cityId,
      areaId,
      status: "suspended",
    },
  });
  await prisma.branch.upsert({
    where: { id: branchId },
    update: {
      storeId,
      name: "Affario E2E Primary Branch",
      cityId,
      areaId,
      status: "active",
      latitude: 32.8872,
      longitude: 13.1913,
    },
    create: {
      id: branchId,
      storeId,
      name: "Affario E2E Primary Branch",
      cityId,
      areaId,
      status: "active",
      latitude: 32.8872,
      longitude: 13.1913,
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.canonicalCafeBranch },
    update: {
      storeId: E2E.ids.canonicalCafeStore,
      name: "Canonical Cafe E2E Branch",
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
    },
    create: {
      id: E2E.ids.canonicalCafeBranch,
      storeId: E2E.ids.canonicalCafeStore,
      name: "Canonical Cafe E2E Branch",
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.canonicalRestaurantBranch },
    update: {
      storeId: E2E.ids.canonicalRestaurantStore,
      name: "Canonical Restaurant E2E Branch",
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
    },
    create: {
      id: E2E.ids.canonicalRestaurantBranch,
      storeId: E2E.ids.canonicalRestaurantStore,
      name: "Canonical Restaurant E2E Branch",
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.facetBranchAreaA },
    update: {
      storeId,
      name: "Affario E2E Facet Branch A",
      cityId,
      areaId,
      status: "active",
    },
    create: {
      id: E2E.ids.facetBranchAreaA,
      storeId,
      name: "Affario E2E Facet Branch A",
      cityId,
      areaId,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.facetBranchAreaB },
    update: {
      storeId,
      name: "Affario E2E Facet Branch B",
      cityId,
      areaId: E2E.ids.facetAreaB,
      status: "active",
    },
    create: {
      id: E2E.ids.facetBranchAreaB,
      storeId,
      name: "Affario E2E Facet Branch B",
      cityId,
      areaId: E2E.ids.facetAreaB,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.facetInactiveBranchAreaC },
    update: {
      storeId,
      name: "Affario E2E Facet Branch C",
      cityId,
      areaId: E2E.ids.facetAreaC,
      status: "inactive",
    },
    create: {
      id: E2E.ids.facetInactiveBranchAreaC,
      storeId,
      name: "Affario E2E Facet Branch C",
      cityId,
      areaId: E2E.ids.facetAreaC,
      status: "inactive",
    },
  });
  await prisma.branch.upsert({
    where: { id: inactiveBranchId },
    update: {
      storeId,
      name: "Affario E2E Inactive Branch",
      cityId,
      areaId,
      status: "inactive",
    },
    create: {
      id: inactiveBranchId,
      storeId,
      name: "Affario E2E Inactive Branch",
      cityId,
      areaId,
      status: "inactive",
    },
  });

  const activeStart = utcFixtureDate(-30);
  const activeEnd = utcFixtureDate(30);
  const fixtures = [
    {
      id: E2E.ids.draftDeal,
      status: "draft",
      startDate: activeStart,
      endDate: activeEnd,
      branchId,
    },
    {
      id: E2E.ids.pendingDeal,
      status: "pending_review",
      startDate: activeStart,
      endDate: activeEnd,
      branchId,
    },
    {
      id: E2E.ids.activeDeal,
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      branchId,
      isFeatured: true,
    },
    {
      id: E2E.ids.rejectedDeal,
      status: "rejected",
      startDate: activeStart,
      endDate: activeEnd,
      branchId,
    },
    {
      id: E2E.ids.futureDeal,
      status: "active",
      startDate: utcFixtureDate(7),
      endDate: utcFixtureDate(30),
      branchId,
    },
    {
      id: E2E.ids.expiredDeal,
      status: "active",
      startDate: utcFixtureDate(-30),
      endDate: utcFixtureDate(-1),
      branchId,
    },
    {
      id: E2E.ids.pausedDeal,
      status: "paused",
      startDate: activeStart,
      endDate: activeEnd,
      branchId,
    },
    {
      id: E2E.ids.inactiveBranchDeal,
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      branchId: inactiveBranchId,
    },
    {
      id: E2E.ids.inactiveStoreDeal,
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      branchId: null,
      storeId: inactiveStoreId,
    },
    {
      id: E2E.ids.facetDuplicateDeal,
      title: "Affario E2E facet duplicate facetduplicateprobe",
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      branchId: E2E.ids.facetBranchAreaA,
    },
    {
      id: E2E.ids.facetMultiAreaDeal,
      title: "Affario E2E facet multi facetmultiprobe",
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      // Store-level fixture: its two active branches are in distinct areas.
      storeId: E2E.ids.facetStore,
      branchId: null,
    },
    {
      id: E2E.ids.facetInactiveBranchDeal,
      title: "Affario E2E facet inactive facetinactiveprobe",
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
      branchId: E2E.ids.facetInactiveBranchAreaC,
    },
    {
      id: E2E.ids.canonicalCafeDeal,
      title: "Canonical Cafe E2E Offer",
      categoryId: canonicalCafeCategoryId,
      subcategoryId: null,
      storeId: E2E.ids.canonicalCafeStore,
      branchId: E2E.ids.canonicalCafeBranch,
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
    },
    {
      id: E2E.ids.canonicalRestaurantDeal,
      title: "Canonical Restaurant E2E Offer",
      categoryId: canonicalRestaurantCategoryId,
      subcategoryId: null,
      storeId: E2E.ids.canonicalRestaurantStore,
      branchId: E2E.ids.canonicalRestaurantBranch,
      status: "active",
      startDate: activeStart,
      endDate: activeEnd,
    },
  ];
  const fixtureCreatedAt = new Date();

  for (const fixture of fixtures) {
    const data = {
      storeId: fixture.storeId ?? storeId,
      branchId: fixture.branchId,
      scope: fixture.branchId ? "branch" : "store",
      title:
        fixture.title ??
        (fixture.id === E2E.ids.activeDeal
          ? "Affario E2E active offer"
          : `Affario E2E public fixture ${fixture.id.slice(-3)}`),
      description: "Affario public API fixture",
      categoryId: fixture.categoryId ?? categoryId,
      subcategoryId:
        fixture.categoryId == null ? subcategoryId : fixture.subcategoryId,
      discountType: "percentage",
      discountValue: 20,
      displayDiscountLabel: "20%",
      startDate: fixture.startDate,
      endDate: fixture.endDate,
      status: fixture.status,
      isFeatured: fixture.isFeatured ?? false,
      shareCount: fixture.isFeatured ? 1_000_000 : 0,
      createdAt: fixtureCreatedAt,
      internalReviewNote:
        fixture.id === E2E.ids.activeDeal ? "internal-only fixture note" : null,
      merchantVisibleReviewNote:
        fixture.id === E2E.ids.activeDeal ? "merchant-only fixture note" : null,
      reviewedByAdminUserId: null,
      rejectionReason:
        fixture.status === "rejected" ? "fixture rejection" : null,
    };
    await prisma.deal.upsert({
      where: { id: fixture.id },
      update: data,
      create: { id: fixture.id, ...data },
    });
  }
}

async function ensureE2eIdentities(prisma: PrismaService): Promise<void> {
  const [superAdminRole, adminRole] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { name: "super_admin" } }),
    prisma.role.findUniqueOrThrow({ where: { name: "admin" } }),
  ]);

  const merchantUsers = [
    [E2E.ids.owner, E2E.emails.owner, "Affario E2E Owner"],
    [E2E.ids.staff, E2E.emails.staff, "Affario E2E Staff"],
    [E2E.ids.secondOwner, E2E.emails.secondOwner, "Affario E2E Second Owner"],
  ] as const;
  for (const [id, email, name] of merchantUsers) {
    await prisma.merchantUser.upsert({
      where: { id },
      update: {
        email,
        name,
        passwordHash: hashPassword(E2E.password),
        status: "active",
      },
      create: {
        id,
        email,
        name,
        passwordHash: hashPassword(E2E.password),
        status: "active",
      },
    });
  }

  const adminUsers = [
    [
      E2E.ids.superAdmin,
      E2E.emails.superAdmin,
      "Affario E2E Super Admin",
      superAdminRole.id,
      "active",
    ],
    [
      E2E.ids.admin,
      E2E.emails.admin,
      "Affario E2E Admin",
      adminRole.id,
      "active",
    ],
    [
      E2E.ids.suspendedAdmin,
      E2E.emails.suspendedAdmin,
      "Affario E2E Suspended Admin",
      adminRole.id,
      "suspended",
    ],
  ] as const;
  for (const [id, email, name, roleId, status] of adminUsers) {
    await prisma.adminUser.upsert({
      where: { id },
      update: {
        email,
        name,
        roleId,
        passwordHash: hashPassword(E2E.password),
        status,
      },
      create: {
        id,
        email,
        name,
        roleId,
        passwordHash: hashPassword(E2E.password),
        status,
      },
    });
  }

  await prisma.store.upsert({
    where: { id: E2E.ids.secondStore },
    update: {
      nameAr: "متجر Affario E2E الثاني",
      normalizedName: `${E2E.marker}-secondstoreprobe`,
      categoryId: E2E.ids.category,
      cityId: E2E.ids.city,
      areaId: E2E.ids.area,
      status: "active",
    },
    create: {
      id: E2E.ids.secondStore,
      nameAr: "متجر Affario E2E الثاني",
      normalizedName: `${E2E.marker}-secondstoreprobe`,
      categoryId: E2E.ids.category,
      cityId: E2E.ids.city,
      areaId: E2E.ids.area,
      status: "active",
    },
  });
  await prisma.branch.upsert({
    where: { id: E2E.ids.secondBranch },
    update: {
      storeId: E2E.ids.secondStore,
      name: "Affario E2E Second Branch",
      cityId: E2E.ids.city,
      areaId: E2E.ids.area,
      status: "active",
      latitude: 32.8882,
      longitude: 13.1923,
    },
    create: {
      id: E2E.ids.secondBranch,
      storeId: E2E.ids.secondStore,
      name: "Affario E2E Second Branch",
      cityId: E2E.ids.city,
      areaId: E2E.ids.area,
      status: "active",
      latitude: 32.8882,
      longitude: 13.1923,
    },
  });

  const assignments = [
    [E2E.ids.owner, E2E.ids.primaryStore, "owner"],
    [E2E.ids.staff, E2E.ids.primaryStore, "staff"],
    [E2E.ids.secondOwner, E2E.ids.secondStore, "owner"],
  ] as const;
  for (const [merchantUserId, storeId, role] of assignments) {
    await prisma.merchantUserStore.upsert({
      where: { merchantUserId_storeId: { merchantUserId, storeId } },
      update: { role, status: "active" },
      create: { merchantUserId, storeId, role, status: "active" },
    });
  }
  await prisma.deal.updateMany({
    where: { id: { in: [...fixedDealIds] } },
    data: { createdByMerchantUserId: E2E.ids.owner },
  });
  await prisma.deal.upsert({
    where: { id: E2E.ids.secondDeal },
    update: {
      storeId: E2E.ids.secondStore,
      branchId: E2E.ids.secondBranch,
      scope: "branch",
      createdByMerchantUserId: E2E.ids.secondOwner,
      title: "Affario E2E second merchant draft offer",
      categoryId: E2E.ids.category,
      subcategoryId: E2E.ids.subcategory,
      discountType: "percentage",
      discountValue: 15,
      displayDiscountLabel: "15%",
      startDate: utcFixtureDate(0),
      endDate: utcFixtureDate(30),
      status: "draft",
      reviewedByAdminUserId: null,
      rejectionReason: null,
    },
    create: {
      id: E2E.ids.secondDeal,
      storeId: E2E.ids.secondStore,
      branchId: E2E.ids.secondBranch,
      scope: "branch",
      createdByMerchantUserId: E2E.ids.secondOwner,
      title: "Affario E2E second merchant draft offer",
      categoryId: E2E.ids.category,
      subcategoryId: E2E.ids.subcategory,
      discountType: "percentage",
      discountValue: 15,
      displayDiscountLabel: "15%",
      startDate: utcFixtureDate(0),
      endDate: utcFixtureDate(30),
      status: "draft",
    },
  });
}

async function removeLocalE2eFiles(imageUrls: string[]): Promise<void> {
  for (const imageUrl of imageUrls) {
    if (!imageUrl.startsWith("/uploads/") || imageUrl.includes("..")) continue;
    await unlink(join(process.cwd(), imageUrl.slice(1))).catch(
      (error: unknown) => {
        if (
          typeof error !== "object" ||
          error === null ||
          !("code" in error) ||
          error.code !== "ENOENT"
        ) {
          throw error;
        }
      },
    );
  }
}

async function cleanupE2eFixtures(prisma: PrismaService): Promise<void> {
  // Rate-limit counters now persist in the database; start every run clean
  // (this suite only runs against an isolated e2e database).
  await prisma.rateLimitBucket.deleteMany({});
  const storeIds = [
    E2E.ids.primaryStore,
    E2E.ids.inactiveStore,
    E2E.ids.secondStore,
    E2E.ids.facetStore,
    E2E.ids.canonicalCafeStore,
    E2E.ids.canonicalRestaurantStore,
  ];
  const merchantUserIds = [E2E.ids.owner, E2E.ids.staff, E2E.ids.secondOwner];
  // Admins created through the API during the suite have generated ids.
  const managedAdmins = await prisma.adminUser.findMany({
    where: { email: E2E.emails.managedAdmin },
    select: { id: true },
  });
  const adminUserIds = [
    E2E.ids.superAdmin,
    E2E.ids.admin,
    E2E.ids.suspendedAdmin,
    ...managedAdmins.map((admin) => admin.id),
  ];
  const staleUsers = await prisma.user.findMany({
    where: { phone: { in: [...E2E.phones] } },
    select: { id: true, phone: true },
  });
  const userIds = [
    ...new Set([...runtime.userIds, ...staleUsers.map((user) => user.id)]),
  ];
  const staleDeals = await prisma.deal.findMany({
    where: { storeId: { in: storeIds } },
    select: { id: true },
  });
  const dealIds = [
    ...new Set([...trackedDealIds(), ...staleDeals.map((deal) => deal.id)]),
  ];
  const staleBranches = await prisma.branch.findMany({
    where: { storeId: { in: storeIds } },
    select: { id: true },
  });
  const branchIds = [
    ...new Set([
      ...trackedBranchIds(),
      ...staleBranches.map((branch) => branch.id),
    ]),
  ];
  const staleRequests = await prisma.storeRequest.findMany({
    where: { suggestedStoreName: E2E.storeRequestName },
    select: { id: true },
  });
  const storeRequestIds = [
    ...new Set([
      ...runtime.storeRequestIds,
      ...staleRequests.map((request) => request.id),
    ]),
  ];
  const media = await prisma.mediaAsset.findMany({
    where: { uploadedByMerchantUserId: { in: merchantUserIds } },
    select: { id: true, imageUrl: true },
  });
  const mediaIds = [
    ...new Set([...runtime.mediaIds, ...media.map((asset) => asset.id)]),
  ];
  const entityIds = [
    ...new Set([
      ...storeIds,
      ...branchIds,
      ...dealIds,
      ...userIds,
      ...storeRequestIds,
      ...mediaIds,
    ]),
  ];

  await prisma.auditLog.deleteMany({
    where: {
      OR: [
        { adminUserId: { in: adminUserIds } },
        { entityId: { in: entityIds } },
        { requestId: { startsWith: E2E.requestIdPrefix } },
      ],
    },
  });
  await prisma.dealReviewNote.deleteMany({
    where: { dealId: { in: dealIds } },
  });
  await prisma.dealImage.deleteMany({ where: { dealId: { in: dealIds } } });
  await prisma.favoriteDeal.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { dealId: { in: dealIds } }] },
  });
  await prisma.followedStore.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { storeId: { in: storeIds } }] },
  });
  await prisma.favoriteCategory.deleteMany({
    where: { userId: { in: userIds } },
  });
  await prisma.storeRequestSubmission.deleteMany({
    where: {
      OR: [
        { userId: { in: userIds } },
        { storeRequestId: { in: storeRequestIds } },
      ],
    },
  });
  await prisma.storeRequestNote.deleteMany({
    where: { storeRequestId: { in: storeRequestIds } },
  });
  await prisma.storeRequest.deleteMany({
    where: { id: { in: storeRequestIds } },
  });
  await prisma.deal.deleteMany({ where: { id: { in: dealIds } } });
  await prisma.store.updateMany({
    where: { id: { in: storeIds } },
    data: { logoImageId: null, coverImageId: null },
  });
  await removeLocalE2eFiles(media.map((asset) => asset.imageUrl));
  await prisma.mediaAsset.deleteMany({ where: { id: { in: mediaIds } } });
  await prisma.branch.deleteMany({ where: { id: { in: branchIds } } });
  await prisma.merchantUserStore.deleteMany({
    where: {
      OR: [
        { merchantUserId: { in: merchantUserIds } },
        { storeId: { in: storeIds } },
      ],
    },
  });
  await prisma.store.deleteMany({ where: { id: { in: storeIds } } });
  await prisma.userSession.deleteMany({
    where: {
      OR: [
        { principalType: "user", principalId: { in: userIds } },
        { principalType: "merchant", principalId: { in: merchantUserIds } },
        { principalType: "admin", principalId: { in: adminUserIds } },
      ],
    },
  });
  await prisma.userOtpChallenge.deleteMany({
    where: { phone: { in: [...E2E.phones] } },
  });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.merchantUser.deleteMany({
    where: { id: { in: merchantUserIds } },
  });
  await prisma.adminUser.deleteMany({ where: { id: { in: adminUserIds } } });
  await prisma.subcategory.deleteMany({
    where: {
      id: E2E.ids.subcategory,
      slug: `${E2E.marker}-public-subcategory`,
    },
  });
  await prisma.category.deleteMany({
    where: { id: E2E.ids.category, slug: `${E2E.marker}-restaurants` },
  });
  await prisma.area.deleteMany({
    where: {
      id: { in: [E2E.ids.area, E2E.ids.facetAreaB, E2E.ids.facetAreaC] },
      cityId: E2E.ids.city,
    },
  });
  await prisma.area.deleteMany({
    where: {
      id: E2E.ids.canonicalArea,
      cityId: E2E.ids.canonicalAreaCity,
    },
  });
  await prisma.city.deleteMany({
    where: { id: E2E.ids.city, nameAr: "طرابلس E2E" },
  });
  await prisma.city.deleteMany({
    where: { id: E2E.ids.canonicalAreaCity, nameAr: "Canonical Area E2E City" },
  });
}

async function e2eResidueCounts(
  prisma: PrismaService,
): Promise<Record<string, number>> {
  const storeIds = [
    E2E.ids.primaryStore,
    E2E.ids.inactiveStore,
    E2E.ids.secondStore,
    E2E.ids.facetStore,
    E2E.ids.canonicalCafeStore,
    E2E.ids.canonicalRestaurantStore,
  ];
  const merchantUserIds = [E2E.ids.owner, E2E.ids.staff, E2E.ids.secondOwner];
  // Admins created through the API during the suite have generated ids.
  const managedAdmins = await prisma.adminUser.findMany({
    where: { email: E2E.emails.managedAdmin },
    select: { id: true },
  });
  const adminUserIds = [
    E2E.ids.superAdmin,
    E2E.ids.admin,
    E2E.ids.suspendedAdmin,
    ...managedAdmins.map((admin) => admin.id),
  ];
  const dealIds = trackedDealIds();
  const branchIds = trackedBranchIds();
  const userIds = [...runtime.userIds];
  const storeRequestIds = [...runtime.storeRequestIds];
  const mediaIds = [...runtime.mediaIds];
  const [
    categories,
    subcategories,
    cities,
    areas,
    stores,
    branches,
    deals,
    dealImages,
    reviewNotes,
    assignments,
    sessions,
    users,
    merchants,
    admins,
    otpChallenges,
    media,
    requests,
    auditLogs,
  ] = await Promise.all([
    prisma.category.count({ where: { id: E2E.ids.category } }),
    prisma.subcategory.count({ where: { id: E2E.ids.subcategory } }),
    prisma.city.count({
      where: { id: { in: [E2E.ids.city, E2E.ids.canonicalAreaCity] } },
    }),
    prisma.area.count({
      where: {
        id: {
          in: [
            E2E.ids.area,
            E2E.ids.facetAreaB,
            E2E.ids.facetAreaC,
            E2E.ids.canonicalArea,
          ],
        },
      },
    }),
    prisma.store.count({ where: { id: { in: storeIds } } }),
    prisma.branch.count({ where: { id: { in: branchIds } } }),
    prisma.deal.count({ where: { id: { in: dealIds } } }),
    prisma.dealImage.count({ where: { dealId: { in: dealIds } } }),
    prisma.dealReviewNote.count({ where: { dealId: { in: dealIds } } }),
    prisma.merchantUserStore.count({
      where: {
        OR: [
          { merchantUserId: { in: merchantUserIds } },
          { storeId: { in: storeIds } },
        ],
      },
    }),
    prisma.userSession.count({
      where: {
        OR: [
          { principalType: "merchant", principalId: { in: merchantUserIds } },
          { principalType: "admin", principalId: { in: adminUserIds } },
          { principalType: "user", principalId: { in: [...runtime.userIds] } },
        ],
      },
    }),
    prisma.user.count({ where: { phone: { in: [...E2E.phones] } } }),
    prisma.merchantUser.count({ where: { id: { in: merchantUserIds } } }),
    prisma.adminUser.count({ where: { id: { in: adminUserIds } } }),
    prisma.userOtpChallenge.count({
      where: { phone: { in: [...E2E.phones] } },
    }),
    prisma.mediaAsset.count({
      where: {
        OR: [
          { id: { in: [...runtime.mediaIds] } },
          { uploadedByMerchantUserId: { in: merchantUserIds } },
        ],
      },
    }),
    prisma.storeRequest.count({
      where: { suggestedStoreName: E2E.storeRequestName },
    }),
    prisma.auditLog.count({
      where: {
        OR: [
          { adminUserId: { in: adminUserIds } },
          {
            entityId: {
              in: [
                ...storeIds,
                ...branchIds,
                ...dealIds,
                ...userIds,
                ...storeRequestIds,
                ...mediaIds,
              ],
            },
          },
          { requestId: { startsWith: E2E.requestIdPrefix } },
        ],
      },
    }),
  ]);
  return {
    categories,
    subcategories,
    cities,
    areas,
    stores,
    branches,
    deals,
    dealImages,
    reviewNotes,
    assignments,
    sessions,
    users,
    merchants,
    admins,
    otpChallenges,
    media,
    requests,
    auditLogs,
  };
}

async function assertNoE2eResidue(prisma: PrismaService): Promise<void> {
  expect(await e2eResidueCounts(prisma)).toEqual({
    categories: 0,
    subcategories: 0,
    cities: 0,
    areas: 0,
    stores: 0,
    branches: 0,
    deals: 0,
    dealImages: 0,
    reviewNotes: 0,
    assignments: 0,
    sessions: 0,
    users: 0,
    merchants: 0,
    admins: 0,
    otpChallenges: 0,
    media: 0,
    requests: 0,
    auditLogs: 0,
  });
}

describe("App auth and smoke endpoints", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let publishing: OfferPublishingService;
  let baselineFingerprints: BaselineFingerprints;

  beforeAll(async () => {
    e2eMediaRoot = await mkdtemp(join(tmpdir(), "affario-e2e-media-"));
    process.env.MEDIA_UPLOAD_ROOT = e2eMediaRoot;
    const databaseName = assertE2eDatabaseSafety();
    console.info(`[e2e] isolated database: ${databaseName}`);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use((request: Request, _response: Response, next: NextFunction) => {
      request.headers["x-request-id"] = `${E2E.requestIdPrefix}${randomUUID()}`;
      next();
    });
    const config = app.get(ConfigService);
    configureCors(app, config);
    app.use(
      "/uploads",
      serveStatic(e2eMediaRoot, {
        index: false,
        fallthrough: false,
      }),
    );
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

    console.info(
      `[e2e] preflight residue: ${JSON.stringify(await e2eResidueCounts(prisma))}`,
    );
    await cleanupE2eFixtures(prisma);
    await assertNoE2eResidue(prisma);
    console.info(
      `[e2e] post-preflight residue: ${JSON.stringify(await e2eResidueCounts(prisma))}`,
    );
    resetRuntime();
    baselineFingerprints = await captureBaselineFingerprints(prisma);
    await ensurePublicApiFixtures(prisma);
    await ensureE2eIdentities(prisma);
  }, 30000);

  afterAll(async () => {
    try {
      if (prisma) {
        await cleanupE2eFixtures(prisma);
        console.info(
          `[e2e] post-suite residue: ${JSON.stringify(await e2eResidueCounts(prisma))}`,
        );
        await assertNoE2eResidue(prisma);
      }
      if (prisma && baselineFingerprints) {
        await expect(captureBaselineFingerprints(prisma)).resolves.toEqual(
          baselineFingerprints,
        );
      }
    } finally {
      if (e2eMediaRoot)
        await rm(e2eMediaRoot, { recursive: true, force: true });
      delete process.env.MEDIA_UPLOAD_ROOT;
      resetRuntime();
      if (app) await app.close();
    }
  });

  it("serves public health and taxonomy endpoints", async () => {
    const server = app.getHttpServer();

    await request(server).get("/health").expect(200);
    await request(server)
      .get("/categories")
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.status).toBeUndefined();
        expect(body.data.length).toBeGreaterThan(0);
      });
    await request(server)
      .get(`/categories/${E2E.ids.category}/subcategories`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.length).toBeGreaterThan(0);
      });
  });

  it("serves safe public home, offer, store, search, and filter APIs", async () => {
    const server = app.getHttpServer();
    const publishableOfferId = E2E.ids.activeDeal;
    const excludedOfferIds = [
      E2E.ids.draftDeal,
      E2E.ids.pendingDeal,
      E2E.ids.rejectedDeal,
      E2E.ids.futureDeal,
      E2E.ids.expiredDeal,
      E2E.ids.pausedDeal,
      E2E.ids.inactiveBranchDeal,
      E2E.ids.inactiveStoreDeal,
    ];

    await request(server)
      .get("/public/home")
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.requestId).toBeDefined();
        expect(
          body.data.featuredOffers.some(
            (offer: { id: string }) => offer.id === publishableOfferId,
          ),
        ).toBe(true);
        expect(
          body.data.latestOffers.some(
            (offer: { id: string }) => offer.id === publishableOfferId,
          ),
        ).toBe(true);
        expect(body.data.categories.length).toBeGreaterThan(0);
        expect(body.data.stores.length).toBeGreaterThan(0);
      });

    await request(server)
      .get("/public/locations")
      .expect(200)
      .expect(({ body }) => {
        const city = body.data.cities.find(
          (item: { id: string }) => item.id === E2E.ids.city,
        );
        expect(city).toEqual(
          expect.objectContaining({
            id: E2E.ids.city,
            activeOffersCount: expect.any(Number),
          }),
        );
        expect(city.activeOffersCount).toBeGreaterThanOrEqual(1);
        expect(city.areas).toContainEqual(
          expect.objectContaining({
            id: E2E.ids.area,
            activeOffersCount: expect.any(Number),
          }),
        );
      });

    const offers = await request(server)
      .get("/public/offers?limit=100")
      .expect(200);
    const publicIds = offers.body.data.items.map(
      (offer: { id: string }) => offer.id,
    );
    expect(publicIds).toContain(publishableOfferId);
    for (const id of excludedOfferIds) {
      expect(publicIds).not.toContain(id);
    }
    expect(offers.body.data.pagination.limit).toBe(100);
    expect(JSON.stringify(offers.body)).not.toContain("internalReviewNote");
    expect(JSON.stringify(offers.body)).not.toContain(
      "merchantVisibleReviewNote",
    );
    expect(JSON.stringify(offers.body)).not.toContain("reviewedByAdminUserId");
    expect(JSON.stringify(offers.body)).not.toContain("passwordHash");

    const facetCount = (
      body: {
        data: { facets: { areas: Array<{ id: string; count: number }> } };
      },
      areaId: string,
    ) => body.data.facets.areas.find((area) => area.id === areaId)?.count;

    // Public search matches any term, so both offers with "facet" qualify.
    const broadFacetSearch = await request(server)
      .get("/public/offers")
      .query({ cityId: E2E.ids.city, q: "facet duplicate" })
      .expect(200);
    expect(
      broadFacetSearch.body.data.items.map((offer: { id: string }) => offer.id).sort(),
    ).toEqual([E2E.ids.facetDuplicateDeal, E2E.ids.facetMultiAreaDeal].sort());

    const duplicateFacet = await request(server)
      .get("/public/offers")
      .query({ cityId: E2E.ids.city, q: "facetduplicateprobe" })
      .expect(200);
    expect(
      duplicateFacet.body.data.items.map((offer: { id: string }) => offer.id),
    ).toEqual([E2E.ids.facetDuplicateDeal]);
    expect(facetCount(duplicateFacet.body, E2E.ids.area)).toBe(1);
    expect(facetCount(duplicateFacet.body, E2E.ids.facetAreaB)).toBe(0);

    const multiAreaFacet = await request(server)
      .get("/public/offers")
      .query({ cityId: E2E.ids.city, q: "facetmultiprobe" })
      .expect(200);
    expect(
      multiAreaFacet.body.data.items.map((offer: { id: string }) => offer.id),
    ).toEqual([E2E.ids.facetMultiAreaDeal]);
    // A store-level offer is represented once for each distinct active branch
    // area, never once per branch row.
    expect(facetCount(multiAreaFacet.body, E2E.ids.area)).toBe(1);
    expect(facetCount(multiAreaFacet.body, E2E.ids.facetAreaB)).toBe(1);
    expect(multiAreaFacet.body.data.facets.areasTotal).toBe(1);

    const inactiveBranchFacet = await request(server)
      .get("/public/offers")
      .query({ cityId: E2E.ids.city, q: "facetinactiveprobe" })
      .expect(200);
    expect(inactiveBranchFacet.body.data.items).toEqual([]);
    expect(facetCount(inactiveBranchFacet.body, E2E.ids.facetAreaC)).toBe(0);

    const filteredFacet = await request(server)
      .get("/public/offers")
      .query({
        cityId: E2E.ids.city,
        q: "facetmultiprobe",
        categoryId: E2E.ids.category,
      })
      .expect(200);
    expect(facetCount(filteredFacet.body, E2E.ids.facetAreaB)).toBe(1);
    const disjunctiveAreaFacet = await request(server)
      .get("/public/offers")
      .query({
        cityId: E2E.ids.city,
        q: "facetmultiprobe",
        areaId: E2E.ids.facetAreaB,
      })
      .expect(200);
    expect(disjunctiveAreaFacet.body.data.pagination.total).toBe(1);
    expect(disjunctiveAreaFacet.body.data.facets.areasTotal).toBe(1);
    expect(facetCount(disjunctiveAreaFacet.body, E2E.ids.facetAreaB)).toBe(1);
    const minimumDiscountFacet = await request(server)
      .get("/public/offers")
      .query({ cityId: E2E.ids.city, q: "facetmultiprobe", minDiscount: 21 })
      .expect(200);
    expect(facetCount(minimumDiscountFacet.body, E2E.ids.facetAreaB)).toBe(0);

    const facetStore = await request(server)
      .get("/public/stores")
      .query({ cityId: E2E.ids.city, q: "facetstoreprobe", featured: true })
      .expect(200);
    expect(
      facetStore.body.data.items.map((store: { id: string }) => store.id),
    ).toEqual([E2E.ids.facetStore]);
    expect(facetCount(facetStore.body, E2E.ids.area)).toBe(1);
    // The same store has an active branch in the second area too.
    expect(facetCount(facetStore.body, E2E.ids.facetAreaB)).toBe(1);
    const storesWithOffers = await request(server)
      .get("/public/stores")
      .query({ cityId: E2E.ids.city, q: "facetstoreprobe", hasActiveOffers: true })
      .expect(200);
    expect(
      storesWithOffers.body.data.items.map((store: { id: string }) => store.id),
    ).toEqual([E2E.ids.facetStore]);

    await request(server)
      .get("/public/offers")
      .query({ categoryId: E2E.ids.category })
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.items.every(
            (offer: { category: { id: string } }) =>
              offer.category.id === E2E.ids.category,
          ),
        ).toBe(true);
      });
    await request(server)
      .get("/public/offers")
      .query({ storeId: E2E.ids.primaryStore })
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.items.every(
            (offer: { store: { id: string } }) =>
              offer.store.id === E2E.ids.primaryStore,
          ),
        ).toBe(true);
      });
    await request(server)
      .get("/public/offers")
      .query({ q: "active offer", sort: "popular" })
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.items.some(
            (offer: { id: string }) => offer.id === publishableOfferId,
          ),
        ).toBe(true);
      });

    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const startOfNextDay = new Date(startOfToday);
    startOfNextDay.setUTCDate(startOfToday.getUTCDate() + 1);
    await prisma.deal.update({
      where: { id: publishableOfferId },
      data: {
        createdAt: new Date(startOfToday.getTime() + 12 * 60 * 60 * 1000),
        endDate: new Date(startOfNextDay.getTime() - 1000),
      },
    });
    const createdTodayOffers = await request(server)
      .get("/public/offers")
      .query({
        createdToday: true,
        dayStartUtc: startOfToday.toISOString(),
        dayEndUtc: startOfNextDay.toISOString(),
        limit: 100,
      })
      .expect(200);
    const createdTodayIds = createdTodayOffers.body.data.items.map(
      (offer: { id: string }) => offer.id,
    );
    expect(createdTodayIds).toContain(publishableOfferId);
    const createdTodayDeals = await prisma.deal.findMany({
      where: { id: { in: createdTodayIds } },
      select: { createdAt: true },
    });
    expect(
      createdTodayDeals.every(
        (deal) =>
          deal.createdAt >= startOfToday && deal.createdAt < startOfNextDay,
      ),
    ).toBe(true);

    const endingTodayOffers = await request(server)
      .get("/public/offers")
      .query({
        endingToday: true,
        dayStartUtc: startOfToday.toISOString(),
        dayEndUtc: startOfNextDay.toISOString(),
        limit: 100,
      })
      .expect(200);
    const endingTodayIds = endingTodayOffers.body.data.items.map(
      (offer: { id: string }) => offer.id,
    );
    expect(endingTodayIds).toContain(publishableOfferId);
    const endingTodayDeals = await prisma.deal.findMany({
      where: { id: { in: endingTodayIds } },
      select: { endDate: true },
    });
    expect(
      endingTodayDeals.every(
        (deal) => deal.endDate >= startOfToday && deal.endDate < startOfNextDay,
      ),
    ).toBe(true);

    await request(server)
      .get("/public/offers")
      .query({
        createdToday: true,
        dayStartUtc: startOfNextDay.toISOString(),
        dayEndUtc: startOfToday.toISOString(),
      })
      .expect(400);
    await request(server)
      .get("/public/offers")
      .query({
        createdToday: true,
        dayStartUtc: "not-a-date",
        dayEndUtc: startOfNextDay.toISOString(),
      })
      .expect(400);
    await request(server)
      .get("/public/offers")
      .query({
        endingToday: true,
        dayStartUtc: startOfToday.toISOString(),
        dayEndUtc: new Date(
          startOfToday.getTime() + 26 * 60 * 60 * 1000,
        ).toISOString(),
      })
      .expect(400);

    await request(server)
      .get(`/public/offers/${publishableOfferId}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.id).toBe(publishableOfferId);
        expect(body.data.store.id).toBe(E2E.ids.primaryStore);
        expect(body.data.deepLink).toBe(
          `affario://offers/${publishableOfferId}`,
        );
        expect(body.data.internalReviewNote).toBeUndefined();
        expect(body.data.rejectionReason).toBeUndefined();
      });
    // Paused offers stay out of discovery but remain available by direct link.
    await request(server)
      .get(`/public/offers/${E2E.ids.pausedDeal}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toMatchObject({ id: E2E.ids.pausedDeal, status: "paused" });
        expect(body.data.internalReviewNote).toBeUndefined();
      });
    for (const id of excludedOfferIds.filter((id) => id !== E2E.ids.pausedDeal)) {
      const response = await request(server).get(`/public/offers/${id}`);
      expect({ id, status: response.status }).toEqual({ id, status: 404 });
    }

    await request(server)
      .get("/public/stores")
      .expect(200)
      .expect(({ body }) => {
        const storeIds = body.data.items.map(
          (store: { id: string }) => store.id,
        );
        expect(storeIds).toContain(E2E.ids.primaryStore);
        expect(storeIds).not.toContain(E2E.ids.secondStore);
        expect(storeIds).not.toContain(E2E.ids.inactiveStore);
      });
    await request(server)
      .get("/public/stores")
      .query({ q: "secondstoreprobe" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.items).toEqual([]);
        expect(body.data.pagination.total).toBe(0);
      });
    await request(server)
      .get("/public/stores")
      .query({ lat: 32.8872, lng: 13.1913 })
      .expect(200)
      .expect(({ body }) => {
        const storeIds = body.data.items.map(
          (store: { id: string }) => store.id,
        );
        expect(storeIds).toContain(E2E.ids.primaryStore);
        expect(storeIds).not.toContain(E2E.ids.secondStore);
      });
    await request(server)
      .get("/public/stores?hasActiveOffers=true")
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.items).toContainEqual(
          expect.objectContaining({ id: E2E.ids.primaryStore }),
        );
        expect(
          body.data.items.every(
            (store: { activeOfferCount: number }) => store.activeOfferCount > 0,
          ),
        ).toBe(true);
      });
    await request(server)
      .get("/public/stores?featured=true")
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.items).toContainEqual(
          expect.objectContaining({ id: E2E.ids.primaryStore }),
        );
        expect(
          body.data.items.every(
            (store: { isFeatured: boolean }) => store.isFeatured,
          ),
        ).toBe(true);
      });
    await request(server)
      .get(`/public/stores/${E2E.ids.primaryStore}`)
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.offers.some(
            (offer: { id: string }) => offer.id === publishableOfferId,
          ),
        ).toBe(true);
        expect(
          body.data.branches.some(
            (branch: { id: string }) => branch.id === E2E.ids.inactiveBranch,
          ),
        ).toBe(false);
        expect(body.data.merchantUsers).toBeUndefined();
      });
    await request(server)
      .get(`/public/stores/${E2E.ids.secondStore}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.id).toBe(E2E.ids.secondStore);
        expect(body.data.offers).toEqual([]);
      });
    await request(server)
      .get(`/public/stores/${E2E.ids.inactiveStore}`)
      .expect(404);

    await request(server).get("/public/offers?limit=101").expect(400);
    await request(server).get("/public/offers/not-a-uuid").expect(400);
    await request(server)
      .get("/public/offers")
      .query({ subcategoryId: E2E.ids.subcategory })
      .expect(400);
  });

  it("keeps canonical Cafe and Restaurant counts aligned in one isolated area", async () => {
    const server = app.getHttpServer();
    const canonicalCafeCategoryId = "00000000-0000-4000-8002-000000000001";
    const canonicalRestaurantCategoryId =
      "00000000-0000-4000-8002-000000000005";
    const location = {
      cityId: E2E.ids.canonicalAreaCity,
      areaId: E2E.ids.canonicalArea,
    };

    const home = await request(server)
      .get("/public/home")
      .query(location)
      .expect(200);
    expect(home.body.success).toBe(true);
    expect(home.body.data.latestOffers).toHaveLength(2);
    const categoryCount = (categoryId: string): number => {
      const category = home.body.data.categories.find(
        (item: { id: string }) => item.id === categoryId,
      );
      expect(category).toBeDefined();
      return category.activeOffersCount;
    };
    const homeCafeCount = categoryCount(canonicalCafeCategoryId);
    const homeRestaurantCount = categoryCount(canonicalRestaurantCategoryId);
    expect(homeCafeCount).toBe(1);
    expect(homeRestaurantCount).toBe(1);
    expect(homeCafeCount + homeRestaurantCount).toBe(2);

    const taxonomy = await request(server).get("/categories").expect(200);
    const canonicalCategoryIds = taxonomy.body.data
      .map((category: { id: string }) => category.id)
      .filter((id: string) =>
        [canonicalCafeCategoryId, canonicalRestaurantCategoryId].includes(id),
      );

    const offers = await request(server)
      .get("/public/offers")
      .query(location)
      .expect(200);
    expect(offers.body.data.pagination.total).toBe(2);
    expect(
      offers.body.data.facets.categories
        .filter((category: { id: string; count: number }) => category.count > 0)
        .map((category: { id: string }) => category.id),
    ).toEqual(canonicalCategoryIds);

    const stores = await request(server)
      .get("/public/stores")
      .query(location)
      .expect(200);
    expect(
      stores.body.data.facets.categories
        .filter((category: { id: string; count: number }) => category.count > 0)
        .map((category: { id: string }) => category.id),
    ).toEqual(canonicalCategoryIds);

    const cafeOffers = await request(server)
      .get("/public/offers")
      .query({ ...location, categoryId: canonicalCafeCategoryId })
      .expect(200);
    expect(cafeOffers.body.data.pagination.total).toBe(1);

    const restaurantOffers = await request(server)
      .get("/public/offers")
      .query({ ...location, categoryId: canonicalRestaurantCategoryId })
      .expect(200);
    expect(restaurantOffers.body.data.pagination.total).toBe(1);

    expect(home.body.data.latestOffers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: E2E.ids.canonicalCafeDeal }),
        expect.objectContaining({ id: E2E.ids.canonicalRestaurantDeal }),
      ]),
    );
  });

  it("supports user OTP identity, profile, favorites, suggestions, refresh, and logout", async () => {
    const server = app.getHttpServer();
    const phone = e2ePhone();
    const secondPhone = e2ePhone();
    const expiredPhone = e2ePhone();

    await request(server)
      .post("/user-auth/request-otp")
      .send({ phone: "12345" })
      .expect(400);
    const otpRequest = await request(server)
      .post("/user-auth/request-otp")
      .send({ phone })
      .expect(201);
    runtime.otpChallengeIds.add(otpRequest.body.data.challengeId);
    expect(otpRequest.body.data.developmentOtp).toMatch(/^\d{6}$/);

    await request(server)
      .post("/user-auth/verify-otp")
      .send({ phone, code: "000000" })
      .expect(401);
    const verified = await request(server)
      .post("/user-auth/verify-otp")
      .send({ phone, code: otpRequest.body.data.developmentOtp })
      .expect(201);
    const userToken = verified.body.data.accessToken;
    const userRefreshToken = verified.body.data.refreshToken;
    runtime.userIds.add(
      (await prisma.user.findUniqueOrThrow({ where: { phone } })).id,
    );

    await request(server)
      .get("/user-auth/me")
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.phone).toBe(phone);
        expect(body.data.permissions).toBeUndefined();
        expect(body.data.passwordHash).toBeUndefined();
      });
    await request(server)
      .patch("/users/me")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Affario Test User",
        preferredCityId: E2E.ids.city,
        areaId: E2E.ids.area,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.name).toBe("Affario Test User");
        expect(body.data.preferredCityId).toBe(E2E.ids.city);
      });

    const publishableOfferId = E2E.ids.activeDeal;
    await request(server)
      .post(`/users/me/favorites/offers/${publishableOfferId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post(`/users/me/favorites/offers/${publishableOfferId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post(`/users/me/favorites/offers/${E2E.ids.draftDeal}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(404);
    await request(server)
      .post(`/users/me/favorites/offers/${E2E.ids.expiredDeal}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(404);
    await request(server)
      .get("/users/me/favorites/offers")
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.filter(
            (offer: { id: string }) => offer.id === publishableOfferId,
          ),
        ).toHaveLength(1);
        const serialized = JSON.stringify(body);
        expect(serialized).not.toContain("internalReviewNote");
        expect(serialized).not.toContain("reviewedByAdminUserId");
        expect(serialized).not.toContain("merchantVisibleReviewNote");
      });

    await request(server)
      .post(`/users/me/favorites/stores/${E2E.ids.primaryStore}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .post(`/users/me/favorites/categories/${E2E.ids.category}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(201);
    await request(server)
      .get("/users/me/favorites/stores")
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(1);
      });
    await request(server)
      .get("/users/me/favorites/categories")
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(1);
      });

    await request(server).post("/users/me/suggest-stores").send({}).expect(401);
    await request(server)
      .post("/users/me/suggest-stores")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        storeName: "Missing practical location",
        cityId: E2E.ids.city,
      })
      .expect(400);
    const suggestion = await request(server)
      .post("/users/me/suggest-stores")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        storeName: E2E.storeRequestName,
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        categoryId: E2E.ids.category,
        address: "Tripoli test address",
        googleMapsUrl: "https://maps.google.com/?q=Tripoli",
        instagramUrl: "https://instagram.com/affario_test",
        notes: "User suggestion e2e",
      })
      .expect(201);
    runtime.storeRequestIds.add(suggestion.body.data.id);

    await request(server)
      .post("/store-suggestions")
      .send({
        storeName: "Invalid guest lead",
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        categoryId: "00000000-0000-4000-8004-000000000099",
        phone: "0912345678",
      })
      .expect(400);
    await request(server)
      .post("/store-suggestions")
      .send({
        storeName: "Invalid guest phone",
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        categoryId: E2E.ids.category,
        phone: "invalid",
      })
      .expect(400);
    await request(server)
      .post("/store-suggestions")
      .send({
        storeName: "Guest lead without context",
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        categoryId: E2E.ids.category,
      })
      .expect(400);
    const guestLead = {
      storeName: `${E2E.storeRequestName} guest`,
      cityId: E2E.ids.city,
      areaId: E2E.ids.area,
      categoryId: E2E.ids.category,
      phone: "0912345678",
      whatsapp: "0923456789",
      contactPersonName: "Guest contact",
      branchCount: 2,
      notes: "Guest suggestion e2e",
      submitterName: "Guest submitter",
      submitterPhone: "0934567890",
    };
    const guestSuggestion = await request(server)
      .post("/store-suggestions")
      .send(guestLead)
      .expect(201)
      .expect(({ body }) => {
        expect(body).toEqual({
          success: true,
          data: { id: expect.any(String), status: "new", requestCount: 1 },
          requestId: expect.any(String),
        });
        expect(JSON.stringify(body)).not.toContain("Guest submitter");
        expect(JSON.stringify(body)).not.toContain("0934567890");
      });
    runtime.storeRequestIds.add(guestSuggestion.body.data.id);
    await request(server)
      .post("/store-suggestions")
      .send({
        ...guestLead,
        whatsapp: "0945678901",
        contactPersonName: "Replacement contact",
        branchCount: 7,
        submitterName: "Guest duplicate submitter",
        submitterPhone: "0956789012",
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body).toEqual({
          success: true,
          data: { id: guestSuggestion.body.data.id, status: "new", requestCount: 2 },
          requestId: expect.any(String),
        });
      });
    const persistedGuestRequest = await prisma.storeRequest.findUniqueOrThrow({
      where: { id: guestSuggestion.body.data.id },
    });
    expect(persistedGuestRequest).toMatchObject({
      requestCount: 2,
      whatsapp: "0923456789",
      contactPersonName: "Guest contact",
      branchCount: 2,
    });
    const persistedGuestSubmissions =
      await prisma.storeRequestSubmission.findMany({
        where: { storeRequestId: guestSuggestion.body.data.id },
        orderBy: { createdAt: "asc" },
      });
    expect(persistedGuestSubmissions).toHaveLength(2);
    expect(persistedGuestSubmissions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: null,
          source: "user_app_guest",
          submitterName: "Guest submitter",
          submitterPhone: "0934567890",
        }),
        expect.objectContaining({
          userId: null,
          source: "user_app_guest",
          submitterName: "Guest duplicate submitter",
          submitterPhone: "0956789012",
        }),
      ]),
    );
    await request(server)
      .get("/users/me/suggest-stores")
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(
          body.data.some(
            (item: { id: string }) => item.id === suggestion.body.data.id,
          ),
        ).toBe(true);
      });

    const secondOtp = await request(server)
      .post("/user-auth/request-otp")
      .send({ phone: secondPhone })
      .expect(201);
    runtime.otpChallengeIds.add(secondOtp.body.data.challengeId);
    const secondVerified = await request(server)
      .post("/user-auth/verify-otp")
      .send({ phone: secondPhone, code: secondOtp.body.data.developmentOtp })
      .expect(201);
    runtime.userIds.add(
      (await prisma.user.findUniqueOrThrow({ where: { phone: secondPhone } }))
        .id,
    );
    await request(server)
      .get("/users/me/favorites/offers")
      .set("Authorization", `Bearer ${secondVerified.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toHaveLength(0);
      });

    const expiredOtp = await request(server)
      .post("/user-auth/request-otp")
      .send({ phone: expiredPhone })
      .expect(201);
    runtime.otpChallengeIds.add(expiredOtp.body.data.challengeId);
    await prisma.userOtpChallenge.update({
      where: { id: expiredOtp.body.data.challengeId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await request(server)
      .post("/user-auth/verify-otp")
      .send({ phone: expiredPhone, code: expiredOtp.body.data.developmentOtp })
      .expect(401);

    const rateLimitedPhone = e2ePhone();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await request(server)
        .post("/user-auth/request-otp")
        .send({ phone: rateLimitedPhone })
        .expect(201);
      const challenge = await prisma.userOtpChallenge.findFirstOrThrow({
        where: { phone: rateLimitedPhone },
        orderBy: { createdAt: "desc" },
      });
      runtime.otpChallengeIds.add(challenge.id);
      await prisma.userOtpChallenge.updateMany({
        where: { phone: rateLimitedPhone },
        data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
      });
    }
    await request(server)
      .post("/user-auth/request-otp")
      .send({ phone: rateLimitedPhone })
      .expect(429);

    await request(server)
      .delete(`/users/me/favorites/offers/${publishableOfferId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200);
    await request(server)
      .delete(`/users/me/favorites/offers/${publishableOfferId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200);

    const refreshed = await request(server)
      .post("/user-auth/refresh")
      .send({ refreshToken: userRefreshToken })
      .expect(201);
    await request(server)
      .get("/user-auth/me")
      .set("Authorization", `Bearer ${refreshed.body.data.accessToken}`)
      .expect(200);
    await request(server)
      .post("/user-auth/logout")
      .set("Authorization", `Bearer ${refreshed.body.data.accessToken}`)
      .expect(201);
    await request(server)
      .post("/user-auth/refresh")
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401);
    const merchantLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);
    await request(server)
      .post("/user-auth/refresh")
      .send({ refreshToken: merchantLogin.body.data.refreshToken })
      .expect(401);

    const auditActions = await prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            "user_otp_requested",
            "user_otp_verified",
            "user_otp_failed",
            "user_login_success",
            "user_logout",
            "user_refresh_token_rotated",
            "user_suggested_store_created",
          ],
        },
      },
      select: { action: true },
    });
    const actions = new Set(auditActions.map((entry) => entry.action));
    for (const action of [
      "user_otp_requested",
      "user_otp_verified",
      "user_otp_failed",
      "user_login_success",
      "user_logout",
      "user_refresh_token_rotated",
      "user_suggested_store_created",
    ]) {
      expect(actions.has(action)).toBe(true);
    }

    await request(server).get("/public/home").expect(200);
  });

  it("deletes a user account and its personal data, and lets the phone sign up again", async () => {
    const server = app.getHttpServer();
    const phone = e2ePhone();
    const signUp = async () => {
      const otp = await request(server)
        .post("/user-auth/request-otp")
        .send({ phone })
        .expect(201);
      runtime.otpChallengeIds.add(otp.body.data.challengeId);
      const verified = await request(server)
        .post("/user-auth/verify-otp")
        .send({ phone, code: otp.body.data.developmentOtp })
        .expect(201);
      const user = await prisma.user.findUniqueOrThrow({ where: { phone } });
      runtime.userIds.add(user.id);
      return { token: verified.body.data.accessToken as string, userId: user.id };
    };

    const { token, userId } = await signUp();
    const auth = { Authorization: `Bearer ${token}` };
    await request(server)
      .post(`/users/me/favorites/offers/${E2E.ids.activeDeal}`)
      .set(auth)
      .expect(201);
    await request(server)
      .post(`/users/me/favorites/stores/${E2E.ids.primaryStore}`)
      .set(auth)
      .expect(201);
    const suggestion = await request(server)
      .post("/users/me/suggest-stores")
      .set(auth)
      .send({
        storeName: E2E.storeRequestName,
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        categoryId: E2E.ids.category,
        address: "Tripoli test address",
        googleMapsUrl: "https://maps.google.com/?q=Tripoli",
        notes: "Account deletion e2e",
      })
      .expect(201);
    runtime.storeRequestIds.add(suggestion.body.data.id);
    await prisma.storeRequestSubmission.updateMany({
      where: { userId },
      data: { submitterName: "Deleted Person", submitterPhone: phone },
    });

    await request(server).delete("/users/me").expect(401);
    await request(server)
      .delete("/users/me")
      .set(auth)
      .expect(200)
      .expect(({ body }) => expect(body.data).toEqual({ deleted: true }));

    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    expect(await prisma.favoriteDeal.count({ where: { userId } })).toBe(0);
    expect(await prisma.followedStore.count({ where: { userId } })).toBe(0);
    expect(
      await prisma.userSession.count({ where: { principalType: "user", principalId: userId } }),
    ).toBe(0);
    expect(await prisma.userOtpChallenge.count({ where: { phone } })).toBe(0);
    expect(await prisma.storeRequestSubmission.count({ where: { userId } })).toBe(0);
    expect(
      await prisma.storeRequestSubmission.count({
        where: { OR: [{ submitterPhone: phone }, { submitterName: "Deleted Person" }] },
      }),
    ).toBe(0);
    // The suggestion itself stays for the sales team.
    expect(
      await prisma.storeRequest.count({ where: { id: suggestion.body.data.id } }),
    ).toBe(1);

    // The old token no longer works, and the phone can register again.
    await request(server).get("/users/me").set(auth).expect(401);
    const again = await signUp();
    expect(again.userId).not.toBe(userId);
  });

  it("supports secure media uploads, merchant linking, and public image URLs", async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;
    const secondLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.secondOwner, password: E2E.password })
      .expect(201);
    const secondToken = secondLogin.body.data.accessToken;
    const adminLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.superAdmin, password: E2E.password })
      .expect(201);
    const adminToken = adminLogin.body.data.accessToken;
    const userPhone = e2ePhone();
    const userOtp = await request(server)
      .post("/user-auth/request-otp")
      .send({ phone: userPhone })
      .expect(201);
    runtime.otpChallengeIds.add(userOtp.body.data.challengeId);
    const userLogin = await request(server)
      .post("/user-auth/verify-otp")
      .send({ phone: userPhone, code: userOtp.body.data.developmentOtp })
      .expect(201);
    runtime.userIds.add(
      (await prisma.user.findUniqueOrThrow({ where: { phone: userPhone } })).id,
    );

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const webp = Buffer.from("RIFF0000WEBP", "ascii");

    await request(server)
      .post("/media/uploads")
      .field("purpose", "store_logo")
      .attach("file", png, { filename: "logo.png", contentType: "image/png" })
      .expect(401);
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${userLogin.body.data.accessToken}`)
      .field("purpose", "store_logo")
      .attach("file", png, { filename: "logo.png", contentType: "image/png" })
      .expect(403);
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "invalid_purpose")
      .attach("file", png, { filename: "logo.png", contentType: "image/png" })
      .expect(400);
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "store_logo")
      .attach("file", Buffer.from("not an image"), {
        filename: "bad.txt",
        contentType: "text/plain",
      })
      .expect(400);
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "store_logo")
      .attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: "large.png",
        contentType: "image/png",
      })
      .expect(413);

    const logoUpload = await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "store_logo")
      .attach("file", png, { filename: "logo.png", contentType: "image/png" })
      .expect(201);
    runtime.mediaIds.add(logoUpload.body.data.id);
    const coverUpload = await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "store_cover")
      .attach("file", jpeg, {
        filename: "cover.jpg",
        contentType: "image/jpeg",
      })
      .expect(201);
    runtime.mediaIds.add(coverUpload.body.data.id);
    const offerUpload = await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("purpose", "offer_image")
      .attach("file", webp, {
        filename: "offer.webp",
        contentType: "image/webp",
      })
      .expect(201);
    runtime.mediaIds.add(offerUpload.body.data.id);
    for (const upload of [logoUpload, coverUpload, offerUpload]) {
      expect(upload.body.data.imageUrl).toMatch(
        /^\/uploads\/[0-9a-f-]+\.(png|jpg|webp)$/,
      );
      expect(upload.body.data.storageKey).toBeUndefined();
      expect(JSON.stringify(upload.body)).not.toContain(process.cwd());
    }

    const flutterWebOrigin = "http://localhost:51327";
    await request(server)
      .get(logoUpload.body.data.imageUrl)
      .set("Origin", flutterWebOrigin)
      .expect(200)
      .expect("Access-Control-Allow-Origin", flutterWebOrigin)
      .expect("Access-Control-Allow-Credentials", "true");

    const disallowedOriginResponse = await request(server)
      .get(logoUpload.body.data.imageUrl)
      .set("Origin", "https://untrusted.example")
      .expect(200);
    expect(
      disallowedOriginResponse.headers["access-control-allow-origin"],
    ).toBeUndefined();

    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ logoImageId: coverUpload.body.data.id })
      .expect(400);
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        logoImageId: logoUpload.body.data.id,
        coverImageId: coverUpload.body.data.id,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.logoImageUrl).toBe(logoUpload.body.data.imageUrl);
        expect(body.data.coverImageUrl).toBe(coverUpload.body.data.imageUrl);
      });

    const staffLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.staff, password: E2E.password })
      .expect(201);
    const staffToken = staffLogin.body.data.accessToken;
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${staffToken}`)
      .field("purpose", "store_logo")
      .attach("file", png, {
        filename: "staff-logo.png",
        contentType: "image/png",
      })
      .expect(403);
    await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${staffToken}`)
      .field("purpose", "store_cover")
      .attach("file", jpeg, {
        filename: "staff-cover.jpg",
        contentType: "image/jpeg",
      })
      .expect(403);
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ logoImageId: null })
      .expect(403);

    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ logoImageId: null })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.logoImageId).toBeNull();
        expect(body.data.logoImageUrl).toBeNull();
        expect(body.data.coverImageId).toBe(coverUpload.body.data.id);
      });
    const retainedLogo = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: logoUpload.body.data.id },
    });
    await expect(
      access(join(e2eMediaRoot, retainedLogo.storageKey)),
    ).resolves.toBeUndefined();
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ logoImageId: null })
      .expect(200)
      .expect(({ body }) => expect(body.data.logoImageId).toBeNull());
    await request(server)
      .get(`/public/stores/${E2E.ids.primaryStore}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.logoImageId).toBeNull();
        expect(body.data.coverImageId).toBe(coverUpload.body.data.id);
      });
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ logoImageId: logoUpload.body.data.id })
      .expect(200);
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ coverImageId: null })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.coverImageId).toBeNull();
        expect(body.data.logoImageId).toBe(logoUpload.body.data.id);
      });
    const retainedCover = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: coverUpload.body.data.id },
    });
    await expect(
      access(join(e2eMediaRoot, retainedCover.storageKey)),
    ).resolves.toBeUndefined();
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ coverImageId: coverUpload.body.data.id })
      .expect(200);

    const secondLogo = await request(server)
      .post("/media/uploads")
      .set("Authorization", `Bearer ${secondToken}`)
      .field("purpose", "store_logo")
      .attach("file", png, {
        filename: "second-logo.png",
        contentType: "image/png",
      })
      .expect(201);
    runtime.mediaIds.add(secondLogo.body.data.id);
    await request(server)
      .patch("/merchant/store/media")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ logoImageId: secondLogo.body.data.id })
      .expect(403);

    const createdOffer = await request(server)
      .post("/merchant/offers")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: `${E2E.marker} media offer`,
        categoryId: E2E.ids.category,
        branchId: E2E.ids.primaryBranch,
        scope: "branch",
        discountType: "percentage",
        discountValue: 20,
        ...offerDates(),
      })
      .expect(201);
    const offerId = createdOffer.body.data.id;
    runtime.dealIds.add(offerId);

    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ imageId: logoUpload.body.data.id })
      .expect(400);
    await request(server)
      .patch(`/merchant/offers/${E2E.ids.secondDeal}/media`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(404);
    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.imageUrl).toBe(offerUpload.body.data.imageUrl);
      });
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200);
    await request(server)
      .patch(`/merchant/offers/${offerId}/media`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ imageId: offerUpload.body.data.id })
      .expect(409);
    await request(server)
      .patch(`/admin/offers/${offerId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    await request(server)
      .get(`/public/stores/${E2E.ids.primaryStore}`)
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
        expect(serialized).not.toContain("storageKey");
        expect(serialized).not.toContain(process.cwd());
      });

    const auditActions = await prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            "media_uploaded",
            "store_media_updated",
            "store_media_unlinked",
            "offer_media_updated",
          ],
        },
      },
      select: { action: true },
    });
    const actions = new Set(auditActions.map((entry) => entry.action));
    expect(actions.has("media_uploaded")).toBe(true);
    expect(actions.has("store_media_updated")).toBe(true);
    expect(actions.has("store_media_unlinked")).toBe(true);
    expect(actions.has("offer_media_updated")).toBe(true);
  });

  it("supports login, me, refresh, and logout", async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.superAdmin, password: E2E.password })
      .expect(201);

    expect(login.body.success).toBe(true);
    expect(login.body.data.accessToken).toBeDefined();
    expect(login.body.data.refreshToken).toBeDefined();

    await request(server)
      .get("/auth/me")
      .set("Authorization", `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.email).toBe(E2E.emails.superAdmin);
        expect(body.data.role).toBe("super_admin");
        expect(body.data.permissions).toContain("view_audit_logs");
        expect(body.data.passwordHash).toBeUndefined();
      });

    const refreshed = await request(server)
      .post("/auth/refresh")
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(201);
    expect(refreshed.body.data.accessToken).toBeDefined();
    expect(refreshed.body.data.refreshToken).toBeDefined();

    await request(server)
      .post("/auth/refresh")
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe("UNAUTHORIZED");
      });

    await request(server)
      .post("/auth/logout")
      .set("Authorization", `Bearer ${refreshed.body.data.accessToken}`)
      .expect(201);

    await request(server)
      .post("/auth/refresh")
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe("UNAUTHORIZED");
      });

    await request(server)
      .get("/auth/me")
      .set("Authorization", `Bearer ${refreshed.body.data.accessToken}`)
      .expect(401);
  });

  it("accepts a newly issued access token on GET /auth/me", async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.superAdmin, password: E2E.password })
      .expect(201);

    await request(server)
      .get("/auth/me")
      .set("Authorization", `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe(E2E.emails.superAdmin);
        expect(body.requestId).toBeDefined();
      });
  });

  it("accepts a newly issued merchant owner access token on GET /auth/me", async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);

    expect(login.body.data.accessToken).toBeDefined();
    expect(login.body.data.accessToken).not.toBe(login.body.data.refreshToken);

    await request(server)
      .get("/auth/me")
      .set("Authorization", `Bearer ${login.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe(E2E.emails.owner);
        expect(body.data.role).toBe("merchant_owner");
        expect(body.requestId).toBeDefined();
      });
  });

  it("rejects invalid refresh tokens without requiring an access token", async () => {
    const server = app.getHttpServer();

    await request(server)
      .post("/auth/refresh")
      .send({ refreshToken: "not-a-valid-refresh-token" })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe("UNAUTHORIZED");
      });

    await request(server).get("/auth/me").expect(401);
  });

  it("rejects invalid and suspended logins without account disclosure", async () => {
    const server = app.getHttpServer();

    await request(server)
      .post("/auth/login")
      .send({
        identifier: "nobody@affario.local",
        password: "WrongPassword123!",
      })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe("UNAUTHORIZED");
      });

    await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.suspendedAdmin, password: E2E.password })
      .expect(401)
      .expect(({ body }) => {
        expect(body.error.code).toBe("UNAUTHORIZED");
      });
  });

  it("protects admin audit logs by role and permission", async () => {
    const server = app.getHttpServer();

    await request(server).get("/admin/audit-logs").expect(401);

    const merchantOwnerLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);

    await request(server)
      .get("/admin/audit-logs")
      .set(
        "Authorization",
        `Bearer ${merchantOwnerLogin.body.data.accessToken}`,
      )
      .expect(403);

    const merchantStaffLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.staff, password: E2E.password })
      .expect(201);

    await request(server)
      .get("/admin/audit-logs")
      .set(
        "Authorization",
        `Bearer ${merchantStaffLogin.body.data.accessToken}`,
      )
      .expect(403);

    const adminLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.admin, password: E2E.password })
      .expect(201);

    await request(server)
      .get("/admin/audit-logs")
      .set("Authorization", `Bearer ${adminLogin.body.data.accessToken}`)
      .expect(200);
  });

  it("manages admin accounts with permissions, safe self-service, session revocation, and an audit trail", async () => {
    const server = app.getHttpServer();
    const login = async (identifier: string, password: string, expected = 201) =>
      (await request(server).post("/auth/login").send({ identifier, password }).expect(expected)).body.data;
    const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

    const superToken = (await login(E2E.emails.superAdmin, E2E.password)).accessToken;
    const adminToken = (await login(E2E.emails.admin, E2E.password)).accessToken;

    // The plain "admin" role lacks manage_admin_users.
    await request(server).get("/admin/admin-users").set(bearer(adminToken)).expect(403);

    const roles = await request(server).get("/admin/admin-users/roles").set(bearer(superToken)).expect(200);
    const roleNames = roles.body.data.map((role: { name: string }) => role.name);
    expect(roleNames).toEqual(expect.arrayContaining(["super_admin", "content_reviewer"]));
    expect(roleNames).not.toContain("merchant_owner");

    const created = await request(server)
      .post("/admin/admin-users")
      .set(bearer(superToken))
      .send({ email: E2E.emails.managedAdmin.toUpperCase(), name: "Managed Reviewer", roleName: "content_reviewer" })
      .expect(201);
    const managedId = created.body.data.admin.id;
    expect(created.body.data.admin).toMatchObject({ email: E2E.emails.managedAdmin, status: "active" });
    const temporaryPassword = created.body.data.temporaryPassword;

    await request(server)
      .post("/admin/admin-users")
      .set(bearer(superToken))
      .send({ email: E2E.emails.managedAdmin, name: "Duplicate", roleName: "content_reviewer" })
      .expect(409);

    // The new admin signs in with the one-time password and replaces it.
    const managedToken = (await login(E2E.emails.managedAdmin, temporaryPassword)).accessToken;
    await request(server)
      .post("/admin/me/password")
      .set(bearer(managedToken))
      .send({ currentPassword: temporaryPassword, newPassword: "A-Brand-New-Passw0rd" })
      .expect(201);
    await login(E2E.emails.managedAdmin, temporaryPassword, 401);
    const secondToken = (await login(E2E.emails.managedAdmin, "A-Brand-New-Passw0rd")).accessToken;

    // Nobody disables themselves; disabling someone else ends their sessions.
    await request(server)
      .patch(`/admin/admin-users/${E2E.ids.superAdmin}`)
      .set(bearer(superToken))
      .send({ status: "disabled" })
      .expect(400);
    await request(server)
      .patch(`/admin/admin-users/${managedId}`)
      .set(bearer(superToken))
      .send({ status: "disabled" })
      .expect(200);
    await request(server).get("/auth/me").set(bearer(secondToken)).expect(401);
    await login(E2E.emails.managedAdmin, "A-Brand-New-Passw0rd", 401);

    const trail = await request(server)
      .get(`/admin/audit-logs?entityType=admin_user&entityId=${managedId}`)
      .set(bearer(superToken))
      .expect(200);
    const actions = trail.body.data.items.map((item: { action: string }) => item.action);
    expect(actions).toEqual(
      expect.arrayContaining(["admin_user_created", "admin_password_changed", "admin_user_updated"]),
    );
    expect(JSON.stringify(trail.body)).not.toContain(temporaryPassword);
    expect(trail.body.data.pagination).toMatchObject({ page: 1, limit: 50 });
  });

  it("supports merchant profile, branches, offers, and ownership boundaries", async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;

    await request(server).get("/merchant/me").expect(401);

    await request(server)
      .get("/merchant/me")
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(body.data.email).toBe(E2E.emails.owner);
        expect(body.data.role).toBe("merchant_owner");
        expect(body.data.store.id).toBe(E2E.ids.primaryStore);
        expect(body.data.passwordHash).toBeUndefined();
      });

    await request(server)
      .get("/merchant/store")
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.id).toBe(E2E.ids.primaryStore);
        expect(body.data.branchCount).toBeGreaterThan(0);
      });

    await request(server)
      .patch("/merchant/store")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        description: "Merchant-owned profile update",
        phone: "0912345678",
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.description).toBe("Merchant-owned profile update");
        expect(body.data.categoryId).toBe(E2E.ids.category);
      });

    await request(server)
      .patch("/merchant/store")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ categoryId: randomUUID() })
      .expect(400);

    const createdBranch = await request(server)
      .post("/merchant/branches")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Affario E2E Branch",
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
        address: "Tripoli E2E address",
        phone: e2ePhone(),
      })
      .expect(201);
    runtime.branchIds.add(createdBranch.body.data.id);
    expect(createdBranch.body.data.storeId).toBe(E2E.ids.primaryStore);

    await request(server)
      .patch(`/merchant/branches/${createdBranch.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Affario E2E Branch Updated" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.name).toBe("Affario E2E Branch Updated");
      });

    await request(server)
      .patch(`/merchant/branches/${E2E.ids.secondBranch}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Should Not Update" })
      .expect(404);

    const createdOffer = await request(server)
      .post("/merchant/offers")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Affario E2E Offer",
        description: "Merchant owned offer",
        categoryId: E2E.ids.category,
        subcategoryId: E2E.ids.subcategory,
        branchId: createdBranch.body.data.id,
        scope: "branch",
        discountType: "percentage",
        discountValue: 25,
        displayDiscountLabel: "25%",
        ...offerDates(),
      })
      .expect(201);
    runtime.dealIds.add(createdOffer.body.data.id);
    expect(createdOffer.body.data.storeId).toBe(E2E.ids.primaryStore);
    expect(createdOffer.body.data.status).toBe("draft");

    const olderTimestamp = new Date("2024-01-01T00:00:00.000Z");
    const newerTimestamp = new Date("2025-01-01T00:00:00.000Z");
    await prisma.deal.update({
      where: { id: createdOffer.body.data.id },
      data: { createdAt: olderTimestamp, updatedAt: olderTimestamp },
    });
    const newerOffer = await request(server)
      .post("/merchant/offers")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Affario newer creation sort offer",
        description: "Created after the older draft",
        categoryId: E2E.ids.category,
        subcategoryId: E2E.ids.subcategory,
        branchId: createdBranch.body.data.id,
        scope: "branch",
        discountType: "percentage",
        discountValue: 20,
        displayDiscountLabel: "20%",
        ...offerDates(),
      })
      .expect(201);
    runtime.dealIds.add(newerOffer.body.data.id);
    await prisma.deal.update({
      where: { id: newerOffer.body.data.id },
      data: { createdAt: newerTimestamp, updatedAt: newerTimestamp },
    });

    const updatedOffer = await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "Affario E2E Offer Updated" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.title).toBe("Affario E2E Offer Updated");
        expect(body.data.createdAt).toBe(olderTimestamp.toISOString());
        expect(new Date(body.data.updatedAt).getTime()).toBeGreaterThan(
          newerTimestamp.getTime(),
        );
      });

    const newerOfferForSort = {
      ...newerOffer.body.data,
      createdAt: newerTimestamp.toISOString(),
      updatedAt: newerTimestamp.toISOString(),
    };
    const sortByUpdated = [updatedOffer.body.data, newerOfferForSort].sort(
      (first, second) =>
        new Date(second.updatedAt).getTime() -
        new Date(first.updatedAt).getTime(),
    );
    const sortByCreated = [updatedOffer.body.data, newerOfferForSort].sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime(),
    );
    expect(sortByUpdated[0].id).toBe(createdOffer.body.data.id);
    expect(sortByCreated[0].id).toBe(newerOffer.body.data.id);

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        discountType: "price_drop",
        discountValue: null,
        displayDiscountLabel: null,
        priceBefore: 200,
        priceAfter: 150,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe("price_drop");
        expect(body.data.discountValue).toBeNull();
        expect(body.data.priceBefore).toBe(200);
        expect(body.data.priceAfter).toBe(150);
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        discountType: "fixed_amount",
        discountValue: 100,
        displayDiscountLabel: null,
        priceBefore: null,
        priceAfter: null,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe("fixed_amount");
        expect(body.data.discountValue).toBe(100);
        expect(body.data.priceBefore).toBeNull();
        expect(body.data.priceAfter).toBeNull();
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        discountType: "price_drop",
        discountValue: null,
        displayDiscountLabel: null,
        priceBefore: 200,
        priceAfter: 150,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.discountType).toBe("price_drop");
        expect(body.data.discountValue).toBeNull();
        expect(body.data.priceBefore).toBe(200);
        expect(body.data.priceAfter).toBe(150);
      });

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}/status`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "active" })
      .expect(409);

    await request(server)
      .patch(`/merchant/offers/${createdOffer.body.data.id}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200);

    await request(server)
      .patch(`/merchant/offers/${E2E.ids.secondDeal}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "Should Not Update" })
      .expect(404);

    const staffLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.staff, password: E2E.password })
      .expect(201);
    const staffToken = staffLogin.body.data.accessToken;

    await request(server)
      .get("/merchant/store")
      .set("Authorization", `Bearer ${staffToken}`)
      .expect(200);

    await request(server)
      .post("/merchant/branches")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        name: "Staff Should Not Create",
        cityId: E2E.ids.city,
        areaId: E2E.ids.area,
      })
      .expect(403);

    await request(server)
      .delete(`/merchant/branches/${createdBranch.body.data.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("inactive");
      });
  });

  it("supports merchant submission and permission-protected admin offer review lifecycle", async () => {
    const server = app.getHttpServer();
    const ownerLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.owner, password: E2E.password })
      .expect(201);
    const ownerToken = ownerLogin.body.data.accessToken;
    const staffLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.staff, password: E2E.password })
      .expect(201);
    const staffToken = staffLogin.body.data.accessToken;
    const superAdminLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.superAdmin, password: E2E.password })
      .expect(201);
    const superAdminToken = superAdminLogin.body.data.accessToken;
    const adminLogin = await request(server)
      .post("/auth/login")
      .send({ identifier: E2E.emails.admin, password: E2E.password })
      .expect(201);
    const adminToken = adminLogin.body.data.accessToken;

    await request(server).get("/admin/offers/review-queue").expect(401);
    await request(server)
      .get("/admin/offers/review-queue")
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(403);
    await request(server)
      .get("/admin/offers/review-queue")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);

    const offerPayload = {
      title: "Affario review lifecycle offer",
      description: "Admin review e2e offer",
      categoryId: E2E.ids.category,
      subcategoryId: E2E.ids.subcategory,
      branchId: E2E.ids.primaryBranch,
      scope: "branch",
      discountType: "percentage",
      discountValue: 20,
      displayDiscountLabel: "20%",
      ...offerDates(),
    };
    const created = await request(server)
      .post("/merchant/offers")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(offerPayload)
      .expect(201);
    const offerId = created.body.data.id;
    runtime.dealIds.add(offerId);

    await request(server)
      .patch(`/merchant/offers/${offerId}/status`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "active" })
      .expect(409);
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set("Authorization", `Bearer ${staffToken}`)
      .expect(403);
    await request(server)
      .patch(`/merchant/offers/${E2E.ids.secondDeal}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(404);
    await request(server)
      .patch(`/merchant/offers/${offerId}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("pending_review");
      });

    await request(server)
      .patch(`/merchant/offers/${offerId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "Pending offers are immutable" })
      .expect(409);

    await request(server)
      .get("/admin/offers/review-queue")
      .query({ storeId: E2E.ids.primaryStore, page: 1, limit: 100 })
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.success).toBe(true);
        expect(
          body.data.items.some((item: { id: string }) => item.id === offerId),
        ).toBe(true);
      });
    await request(server)
      .get(`/admin/offers/${offerId}`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.store.id).toBe(E2E.ids.primaryStore);
        expect(body.data.category.id).toBe(E2E.ids.category);
      });

    await request(server)
      .patch(`/admin/offers/${offerId}/approve`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("active");
        expect(body.data.reviewedBy.email).toBe(E2E.emails.superAdmin);
      });
    const publishable = await publishing.findPublishableOffers(new Date());
    expect(publishable.some((deal) => deal.id === offerId)).toBe(true);

    await request(server)
      .patch(`/merchant/offers/${offerId}/status`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "paused", reason: "PAUSED_BY_STORE" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("paused");
      });
    await request(server)
      .patch(`/merchant/offers/${offerId}/status`)
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ status: "active" })
      .expect(403);
    await request(server)
      .patch(`/merchant/offers/${offerId}/status`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "active" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("active");
      });

    await request(server)
      .patch(`/admin/offers/${offerId}/pause`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ reason: "Temporary operations pause" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("paused");
      });
    await request(server)
      .patch(`/admin/offers/${offerId}/resume`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("active");
      });

    const rejectable = await request(server)
      .post("/merchant/offers")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ ...offerPayload, title: "Affario rejectable offer" })
      .expect(201);
    runtime.dealIds.add(rejectable.body.data.id);
    await request(server)
      .patch(`/merchant/offers/${rejectable.body.data.id}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .expect(200);
    await request(server)
      .patch(`/admin/offers/${rejectable.body.data.id}/reject`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({})
      .expect(400);
    await request(server)
      .patch(`/admin/offers/${rejectable.body.data.id}/reject`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ reason: "Offer terms need clarification" })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe("rejected");
        expect(body.data.rejectionReason).toBe(
          "Offer terms need clarification",
        );
      });

    const expiredId = randomUUID();
    runtime.dealIds.add(expiredId);
    await prisma.deal.create({
      data: {
        id: expiredId,
        storeId: E2E.ids.primaryStore,
        branchId: E2E.ids.primaryBranch,
        scope: "branch",
        title: "Affario expired review offer",
        categoryId: E2E.ids.category,
        startDate: utcFixtureDate(-30),
        endDate: utcFixtureDate(-1),
        status: "pending_review",
      },
    });
    await request(server)
      .patch(`/admin/offers/${expiredId}/approve`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(409);
    expect(
      (await prisma.deal.findUniqueOrThrow({ where: { id: expiredId } }))
        .status,
    ).toBe("expired");

    const auditActions = await prisma.auditLog.findMany({
      where: {
        entityId: { in: [offerId, rejectable.body.data.id] },
        action: {
          in: [
            "offer_submitted_for_review",
            "offer_approved",
            "offer_rejected",
            "offer_paused_by_admin",
            "offer_resumed_by_admin",
            "merchant_attempted_forbidden_status_change",
          ],
        },
      },
      select: { action: true },
    });
    expect(new Set(auditActions.map((entry) => entry.action))).toEqual(
      new Set([
        "offer_submitted_for_review",
        "offer_approved",
        "offer_rejected",
        "offer_paused_by_admin",
        "offer_resumed_by_admin",
        "merchant_attempted_forbidden_status_change",
      ]),
    );
  });
});
