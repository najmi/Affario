import "reflect-metadata";
import { PublicStoresQueryDto } from "../src/public-api/dto/public-query.dto";
import { PublicApiService } from "../src/public-api/public-api.service";

const cityId = "00000000-0000-4000-8003-000000000001";
const selectedAreaId = "00000000-0000-4000-8004-000000000007";

function createService(branches: Array<Record<string, unknown>>) {
  const storeFindMany = jest.fn().mockImplementation(({ where }) => {
    const branchMatchedIds = where.OR?.map(
      (entry: { id?: { in?: string[] } }) => entry.id?.in,
    ).find((ids: string[] | undefined) => ids != null);
    return Promise.resolve(
      [
        { id: "store-branch-match", nameAr: "Branch match" },
        { id: "store-area-only", nameAr: "Store area only" },
      ].filter(
        (store) =>
          where.id.in.includes(store.id) &&
          (branchMatchedIds == null || branchMatchedIds.includes(store.id)),
      ),
    );
  });
  const storeCount = jest
    .fn()
    .mockImplementation(({ where }) => Promise.resolve(where.id.in.length));
  const queryRaw = jest
    .fn()
    .mockResolvedValue([{ id: selectedAreaId, count: 1 }]);
  const service = new PublicApiService(
    {
      store: { findMany: storeFindMany, count: storeCount },
      branch: {
        findMany: jest
          .fn()
          .mockImplementation(({ where }) =>
            Promise.resolve(
              branches
                .filter(
                  (branch) =>
                    where.areaId == null || branch.areaId === where.areaId,
                )
                .sort((left, right) =>
                  String(left.id).localeCompare(String(right.id)),
                ),
            ),
          ),
      },
      area: {
        findUnique: jest.fn().mockResolvedValue({ nameAr: "سوق الجمعة" }),
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: selectedAreaId, nameAr: "سوق الجمعة" }]),
      },
      $queryRaw: queryRaw,
    } as never,
    { markExpiredOffers: jest.fn().mockResolvedValue(undefined), markExpiredOffersForPublicRead: jest.fn().mockResolvedValue(undefined) } as never,
    {} as never,
    {} as never,
  );
  jest.spyOn(service as any, "assertLocation").mockResolvedValue(undefined);
  jest
    .spyOn(service as any, "qualifyingStoreIds")
    .mockResolvedValue(["store-branch-match", "store-area-only"]);
  jest.spyOn(service as any, "storeFacets").mockResolvedValue({});
  jest
    .spyOn(service as any, "storeSummaries")
    .mockImplementation(
      async (...args: unknown[]) => {
        const [summaries, contexts] = args as [
          Array<{ id: string; nameAr: string }>,
          Map<string, { matchedBranch?: object }>,
        ];
        return summaries.map((summary) => ({
          id: summary.id,
          nameAr: summary.nameAr,
          ...contexts.get(summary.id)?.matchedBranch,
        }));
      },
    );
  return { queryRaw, service, storeFindMany };
}

function query(areaId = selectedAreaId) {
  return Object.assign(new PublicStoresQueryDto(), {
    page: 1,
    limit: 20,
    cityId,
    areaId,
  });
}

describe("public store Area branch context", () => {
  it("qualifies only active matching branches, deduplicates stores, and returns deterministic context", async () => {
    const { service, storeFindMany } = createService([
      {
        id: "branch-z",
        storeId: "store-branch-match",
        name: "Later branch",
        areaId: selectedAreaId,
        address: "Later address",
      },
      {
        id: "branch-a",
        storeId: "store-branch-match",
        name: "First branch",
        areaId: selectedAreaId,
        address: "First address",
      },
    ]);

    const result = await service.listStores(query());

    expect(storeFindMany.mock.calls[0][0].where.id.in).toEqual([
      "store-branch-match",
    ]);
    expect(result.items).toEqual([
      expect.objectContaining({
        id: "store-branch-match",
        branchId: "branch-a",
        branchName: "First branch",
        branchAreaName: "سوق الجمعة",
        branchAddress: "First address",
      }),
    ]);
  });

  it("excludes stores with no active matching branch, including inactive-only Area matches", async () => {
    const { service, storeFindMany } = createService([]);

    const result = await service.listStores(query());

    expect(storeFindMany.mock.calls[0][0].where.id.in).toEqual([]);
    expect(result.items).toEqual([]);
  });

  it("counts distinct Stores by active branch Area in the Area facets", async () => {
    const { queryRaw, service } = createService([]);

    const counts = await (service as any).storeAreaFacetCounts(
      query(),
      [selectedAreaId],
      [],
      [],
      { cityIds: [], areaIds: [] },
      ["store-branch-match"],
    );

    expect(counts.get(selectedAreaId)).toBe(1);
    const sql = queryRaw.mock.calls[0][0].strings.join(" ");
    expect(sql).toContain("INNER JOIN branches AS branch");
    expect(sql).toContain("branch.status = 'active'");
    expect(sql).toContain("COUNT(DISTINCT store.id)");
  });

  it("uses branch Area eligibility rather than Store.areaId and permits each active Area once", async () => {
    const secondAreaId = "00000000-0000-4000-8004-000000000008";
    const { service, storeFindMany } = createService([
      {
        id: "branch-area-a",
        storeId: "store-branch-match",
        name: "Area A branch",
        areaId: selectedAreaId,
        address: "Area A address",
      },
      {
        id: "branch-area-b",
        storeId: "store-branch-match",
        name: "Area B branch",
        areaId: secondAreaId,
        address: "Area B address",
      },
    ]);

    await service.listStores(query(secondAreaId));

    expect(storeFindMany.mock.calls[0][0].where.id.in).toEqual([
      "store-branch-match",
    ]);
    expect((service as any).prisma.branch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          areaId: secondAreaId,
          cityId,
          status: "active",
        }),
      }),
    );
  });

  it("keeps branch-aware textual Area matches and exposes their context", async () => {
    const { service, storeFindMany } = createService([
      {
        id: "branch-souq",
        storeId: "store-branch-match",
        name: "Souq branch",
        areaId: selectedAreaId,
        address: "سوق الجمعة",
      },
    ]);
    jest.spyOn(service as any, "matchingCategoryIds").mockResolvedValue([]);
    jest
      .spyOn(service as any, "matchingLocationIds")
      .mockResolvedValue({ cityIds: [], areaIds: [selectedAreaId] });

    const result = await service.listStores(
      Object.assign(query(undefined), { q: "سوق الجمعة" }),
    );

    expect(storeFindMany.mock.calls[0][0].where.OR).toContainEqual({
      id: { in: ["store-branch-match"] },
    });
    expect(result.items).toEqual([
      expect.objectContaining({
        id: "store-branch-match",
        branchAreaName: "سوق الجمعة",
      }),
    ]);
  });
});
