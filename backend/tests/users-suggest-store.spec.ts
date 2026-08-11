import { BadRequestException, HttpException, HttpStatus } from "@nestjs/common";
import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";
import { UsersService } from "../src/users/users.service";

const ids = {
  city: "00000000-0000-4000-8004-000000000001",
  area: "00000000-0000-4000-8004-000000000002",
  category: "00000000-0000-4000-8004-000000000003",
};

const user = { id: "user-1", type: "user", role: "user" } as never;

function request(overrides: Record<string, unknown> = {}) {
  return {
    storeName: "متجر Affario",
    cityId: ids.city,
    areaId: ids.area,
    categoryId: ids.category,
    phone: "0912345678",
    ...overrides,
  } as never;
}

function storeRequest(overrides: Record<string, unknown> = {}) {
  return {
    id: "request-1",
    suggestedStoreName: "متجر Affario",
    normalizedStoreName: "متجر affario",
    categoryId: ids.category,
    cityId: ids.city,
    areaId: ids.area,
    address: null,
    phone: null,
    whatsapp: null,
    contactPersonName: null,
    branchCount: null,
    instagramUrl: null,
    facebookUrl: null,
    googleMapsUrl: null,
    requestCount: 1,
    status: "new",
    createdAt: new Date("2026-08-11T00:00:00.000Z"),
    ...overrides,
  };
}

function createService(existing: Record<string, unknown> | null = null) {
  const prisma = {
    city: { findFirst: jest.fn().mockResolvedValue({ id: ids.city }) },
    area: { findFirst: jest.fn().mockResolvedValue({ id: ids.area }) },
    category: { findFirst: jest.fn().mockResolvedValue({ id: ids.category }) },
    storeRequest: {
      findFirst: jest.fn().mockResolvedValue(existing),
      create: jest.fn().mockResolvedValue(storeRequest()),
      update: jest.fn().mockResolvedValue(storeRequest({ requestCount: 2 })),
    },
    storeRequestSubmission: {
      create: jest.fn().mockResolvedValue({
        id: "submission-1",
        notes: null,
        createdAt: new Date("2026-08-11T00:00:00.000Z"),
      }),
    },
  };
  const abuse = {
    assertStoreSuggestionAllowed: jest.fn(),
    assertGuestStoreSuggestionAllowed: jest.fn(),
  };
  const auditLogs = {
    recordUserAction: jest.fn().mockResolvedValue(undefined),
  };
  const service = new UsersService(
    prisma as never,
    {} as never,
    {} as never,
    abuse as never,
    auditLogs as never,
  );
  return { prisma, service };
}

describe("UsersService.suggestStore merchant lead fields", () => {
  it("persists a guest submission without creating a user and returns no submitter contact", async () => {
    const { prisma, service } = createService();

    const response = await service.suggestStoreGuest(
      request({ submitterName: "مقدم الطلب", submitterPhone: "0923456789" }),
      { ipAddress: "127.0.0.1" },
    );

    expect(prisma.storeRequestSubmission.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: null,
        source: "user_app_guest",
        submitterName: "مقدم الطلب",
        submitterPhone: "0923456789",
      }),
    });
    expect(response).toEqual({
      id: "request-1",
      status: "new",
      requestCount: 1,
    });
    expect(response).not.toHaveProperty("submitterName");
    expect(response).not.toHaveProperty("submitterPhone");
  });

  it("persists new store-side and submission contact fields for an authenticated user", async () => {
    const { prisma, service } = createService();

    await service.suggestStore(
      user,
      request({
        whatsapp: "0912345678",
        contactPersonName: " مدير الفرع ",
        branchCount: 4,
        submitterName: " مقدم الطلب ",
        submitterPhone: "0923456789",
      }),
      {},
    );

    expect(prisma.storeRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        whatsapp: "0912345678",
        contactPersonName: "مدير الفرع",
        branchCount: 4,
      }),
    });
    expect(prisma.storeRequestSubmission.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        submitterName: "مقدم الطلب",
        submitterPhone: "0923456789",
      }),
    });
  });

  it("accepts a useful phone or WhatsApp contact without address or notes", async () => {
    const { service } = createService();

    await expect(
      service.suggestStore(
        user,
        request({ address: undefined, notes: undefined }),
        {},
      ),
    ).resolves.toEqual(expect.objectContaining({ id: "request-1" }));
  });

  it("rejects a lead with no practical context or contact information", async () => {
    const { service } = createService();

    await expect(
      service.suggestStore(
        user,
        request({ phone: undefined, address: undefined, notes: undefined }),
        {},
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("increments a duplicate and fills only empty newly-supported store fields", async () => {
    const existing = storeRequest();
    const { prisma, service } = createService(existing);
    prisma.storeRequest.update.mockResolvedValue(
      storeRequest({ requestCount: 2 }),
    );

    await service.suggestStore(
      user,
      request({
        whatsapp: "0912345678",
        contactPersonName: "مدير الفرع",
        branchCount: 2,
        submitterName: "مقدم مكرر",
        submitterPhone: "0923456789",
      }),
      {},
    );

    expect(prisma.storeRequest.update).toHaveBeenCalledWith({
      where: { id: "request-1" },
      data: expect.objectContaining({
        requestCount: { increment: 1 },
        whatsapp: "0912345678",
        contactPersonName: "مدير الفرع",
        branchCount: 2,
      }),
    });
    expect(prisma.storeRequestSubmission.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        submitterName: "مقدم مكرر",
        submitterPhone: "0923456789",
      }),
    });
  });

  it("does not overwrite non-empty store-side fields on a duplicate", async () => {
    const existing = storeRequest({
      whatsapp: "0911111111",
      contactPersonName: "المسؤول الحالي",
      branchCount: 5,
    });
    const { prisma, service } = createService(existing);

    await service.suggestStore(
      user,
      request({
        whatsapp: "0922222222",
        contactPersonName: "مسؤول جديد",
        branchCount: 9,
      }),
      {},
    );

    expect(prisma.storeRequest.update).toHaveBeenCalledWith({
      where: { id: "request-1" },
      data: { requestCount: { increment: 1 } },
    });
  });
});

describe("AbuseProtectionService guest store suggestions", () => {
  it("enforces five submissions per fifteen minutes for each guest IP", () => {
    const service = new AbuseProtectionService();
    const ipAddress = "203.0.113.10";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(() =>
        service.assertGuestStoreSuggestionAllowed(ipAddress),
      ).not.toThrow();
    }

    try {
      service.assertGuestStoreSuggestionAllowed(ipAddress);
      fail("Expected the sixth submission to be rate limited.");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  });
});
