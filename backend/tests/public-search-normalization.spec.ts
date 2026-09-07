import { PublicApiService } from "../src/public-api/public-api.service";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

describe("PublicApiService public search normalization", () => {
  const service = new PublicApiService(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  const termsFor = (query: string): string[] =>
    (service as any).searchTerms(query) as string[];

  it.each([
    ["مقهى", ["مقاهي", "كافيه"]],
    ["مقاهي", ["مقهى", "coffee"]],
    ["كافي", ["مقاهي", "cafe"]],
    ["كافيه", ["مقاهي", "coffee"]],
    ["لاتيه", ["مقاهي", "قهوة"]],
    ["لاتي", ["مقاهي", "coffee"]],
    ["latte", ["مقاهي", "cafe"]],
    ["عصير", ["مقاهي", "مطاعم"]],
    ["عصائر", ["مقاهي", "مطعم"]],
    ["juice", ["مقاهي", "مطاعم"]],
    ["كريب", ["حلويات", "مقاهي", "مطاعم"]],
    ["crepe", ["حلويات", "مقاهي", "مطاعم"]],
    ["مطعم", ["مطاعم", "وجبات"]],
    ["restaurant", ["مطعم", "وجبات"]],
    ["صيدلية", ["صيدليات", "دواء"]],
    ["pharmacy", ["صيدلية", "دواء"]],
    ["مكتبة", ["قرطاسية", "ادوات مكتبية"]],
    ["ام وطفل", ["أطفال", "baby"]],
    ["mobile", ["جوال", "إلكترونيات"]],
    ["phone", ["موبايل", "إلكترونيات"]],
    ["burger", ["مطاعم", "pizza"]],
    ["بيتزا", ["مطاعم", "burger"]],
    ["شاورما", ["restaurants", "مشاوي"]],
    ["برغر", ["restaurants", "برجر"]],
    ["مشاوي", ["restaurants", "كباب"]],
    ["سندويتش", ["restaurants", "ساندويتش"]],
    ["ساندويتش", ["restaurants", "سندويتش"]],
    ["football", ["رياضة", "fitness"]],
    ["electronics", ["جوال", "mobile"]],
    ["ملابس", ["أزياء", "fashion"]],
    ["clothes", ["ملابس", "fashion"]],
    ["أحذية", ["ملابس", "fashion"]],
  ])("expands %s through its bounded relevant aliases", (query, expected) => {
    expect(termsFor(query)).toEqual(expect.arrayContaining(expected));
  });

  it("normalizes Arabic diacritics, tatweel, alef variants, and maqsura before matching", () => {
    expect(termsFor("مُقْهًى")).toEqual(expect.arrayContaining(["مقاهي"]));
    expect(termsFor("إلـكترونيات")).toEqual(
      expect.arrayContaining(["جوال", "mobile"]),
    );
  });

  it("matches meaningful tokens from a multi-word query without broadening unrelated text", () => {
    expect(termsFor("قهوة طرابلس")).toEqual(
      expect.arrayContaining(["قهوة", "مقاهي", "tripoli"]),
    );
    expect(termsFor("نباتات")).toEqual(["نباتات"]);
    expect(termsFor("مطعم")).not.toContain("مقاهي");
  });

  it.each([
    ["مطعهم", ["مطاعم", "restaurant"]],
    ["cofee", ["coffee", "مقاهي"]],
  ])("supports only the explicit safe typo alias %s", (query, expected) => {
    expect(termsFor(query)).toEqual(expect.arrayContaining(expected));
  });

  it("does not invent an alias for a clearly unrelated query", () => {
    expect(termsFor("نباتات")).toEqual(["نباتات"]);
    expect(termsFor("نباتات")).not.toContain("رياضة");
  });

  it("keeps generated Flutter and backend dictionaries in sync with the contract", () => {
    execFileSync(process.execPath, ["scripts/generate-search-intents.mjs", "--check"], {
      cwd: resolve(__dirname, "../.."),
      stdio: "pipe",
    });
  });
});
