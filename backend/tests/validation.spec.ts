import 'reflect-metadata';
import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { SuggestStoreDto } from "../src/users/dto/users.dto";
import { AdminOfferReasonDto } from "../src/admin/offers/dto/admin-offer.dto";
import {
  PublicOffersQueryDto,
  PublicStoresQueryDto,
} from "../src/public-api/dto/public-query.dto";

describe("validation rules", () => {
  it.each([undefined, "", "   ", "  a  "])(
    "rejects a missing, blank or too-short offer review reason (%p)",
    async (reason) => {
      const dto = plainToInstance(AdminOfferReasonDto, { reason });

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === "reason")).toBe(true);
    },
  );

  it("accepts an offer review reason and trims its spaces", async () => {
    const dto = plainToInstance(AdminOfferReasonDto, {
      reason: "  الصورة غير واضحة  ",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.reason).toBe("الصورة غير واضحة");
  });

  it("rejects an overlong store suggestion name", async () => {
    const dto = plainToInstance(SuggestStoreDto, {
      storeName: "x".repeat(121),
      cityId: "00000000-0000-4000-8004-000000000001",
      areaId: "00000000-0000-4000-8004-000000000002",
      categoryId: "00000000-0000-4000-8004-000000000003",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe("storeName");
  });

  it.each([undefined, "", "   "])(
    "rejects a missing or blank store suggestion name",
    async (storeName) => {
      const dto = plainToInstance(SuggestStoreDto, {
        storeName,
        cityId: "00000000-0000-4000-8004-000000000001",
        areaId: "00000000-0000-4000-8004-000000000002",
        categoryId: "00000000-0000-4000-8004-000000000003",
      });

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === "storeName")).toBe(true);
    },
  );

  it("trims a valid store suggestion name before validation", async () => {
    const dto = plainToInstance(SuggestStoreDto, {
      storeName: "  متجر Affario  ",
      cityId: "00000000-0000-4000-8004-000000000001",
      areaId: "00000000-0000-4000-8004-000000000002",
      categoryId: "00000000-0000-4000-8004-000000000003",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.storeName).toBe("متجر Affario");
  });

  it.each(["areaId", "categoryId"] as const)(
    "rejects a missing %s for a store suggestion",
    async (field) => {
      const payload: Record<string, unknown> = {
        storeName: "Affario store",
        cityId: "00000000-0000-4000-8004-000000000001",
        areaId: "00000000-0000-4000-8004-000000000002",
        categoryId: "00000000-0000-4000-8004-000000000003",
      };
      delete payload[field];
      const dto = plainToInstance(SuggestStoreDto, payload);

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === field)).toBe(true);
    },
  );

  it("validates optional merchant lead contact fields", async () => {
    const dto = plainToInstance(SuggestStoreDto, {
      storeName: "Affario store",
      cityId: "00000000-0000-4000-8004-000000000001",
      areaId: "00000000-0000-4000-8004-000000000002",
      categoryId: "00000000-0000-4000-8004-000000000003",
      contactPersonName: "  مدير الفرع  ",
      branchCount: 3,
      submitterName: "  مقدم الطلب  ",
      submitterPhone: "0912345678",
      whatsapp: "+218912345678",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.contactPersonName).toBe("مدير الفرع");
    expect(dto.submitterName).toBe("مقدم الطلب");
  });

  it.each([
    ["contactPersonName", "x".repeat(121)],
    ["submitterName", "x".repeat(121)],
    ["submitterPhone", "not-a-phone"],
    ["whatsapp", "not-a-phone"],
    ["branchCount", 0],
    ["branchCount", 1001],
    ["branchCount", 1.5],
  ])(
    "rejects invalid optional merchant lead field %s",
    async (field, value) => {
      const dto = plainToInstance(SuggestStoreDto, {
        storeName: "Affario store",
        cityId: "00000000-0000-4000-8004-000000000001",
        areaId: "00000000-0000-4000-8004-000000000002",
        categoryId: "00000000-0000-4000-8004-000000000003",
        [field]: value,
      });

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === field)).toBe(true);
    },
  );

  it("transforms supported public store boolean filters", async () => {
    const dto = plainToInstance(PublicStoresQueryDto, {
      hasActiveOffers: "true",
      featured: "false",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.hasActiveOffers).toBe(true);
    expect(dto.featured).toBe(false);
  });

  it("rejects invalid public store boolean filters", async () => {
    const dto = plainToInstance(PublicStoresQueryDto, {
      hasActiveOffers: "yes",
      featured: "1",
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(["hasActiveOffers", "featured"]),
    );
  });

  it("transforms supported public offer today filters", async () => {
    const dto = plainToInstance(PublicOffersQueryDto, {
      createdToday: "true",
      endingToday: "false",
      dayStartUtc: "2026-07-23T00:00:00.000Z",
      dayEndUtc: "2026-07-24T00:00:00.000Z",
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.createdToday).toBe(true);
    expect(dto.endingToday).toBe(false);
    expect(dto.dayStartUtc).toBe("2026-07-23T00:00:00.000Z");
    expect(dto.dayEndUtc).toBe("2026-07-24T00:00:00.000Z");
  });

  it("rejects invalid public offer today filters", async () => {
    const dto = plainToInstance(PublicOffersQueryDto, {
      createdToday: "yes",
      endingToday: "1",
      dayStartUtc: "not-a-date",
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(["createdToday", "endingToday", "dayStartUtc"]),
    );
  });
});
