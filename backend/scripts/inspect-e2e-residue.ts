import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(process.cwd(), ".env") });

const ids = {
  category: "00000000-0000-4000-9e28-000000000001",
  subcategory: "00000000-0000-4000-9e28-000000000002",
  city: "00000000-0000-4000-9e28-000000000003",
  area: "00000000-0000-4000-9e28-000000000004",
  stores: [
    "00000000-0000-4000-9e28-000000000005",
    "00000000-0000-4000-9e28-000000000006",
    "00000000-0000-4000-9e28-000000000007",
  ],
  branches: [
    "00000000-0000-4000-9e28-000000000008",
    "00000000-0000-4000-9e28-000000000009",
    "00000000-0000-4000-9e28-000000000010",
  ],
  deals: [
    "00000000-0000-4000-9e28-000000000011",
    "00000000-0000-4000-9e28-000000000012",
    "00000000-0000-4000-9e28-000000000013",
    "00000000-0000-4000-9e28-000000000014",
    "00000000-0000-4000-9e28-000000000015",
    "00000000-0000-4000-9e28-000000000016",
    "00000000-0000-4000-9e28-000000000017",
    "00000000-0000-4000-9e28-000000000018",
    "00000000-0000-4000-9e28-000000000019",
    "00000000-0000-4000-9e28-000000000026",
  ],
  merchantUsers: [
    "00000000-0000-4000-9e28-000000000020",
    "00000000-0000-4000-9e28-000000000021",
    "00000000-0000-4000-9e28-000000000022",
  ],
  adminUsers: [
    "00000000-0000-4000-9e28-000000000023",
    "00000000-0000-4000-9e28-000000000024",
    "00000000-0000-4000-9e28-000000000025",
  ],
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
};

function localDevelopmentDatabase(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for residue inspection.");
  const url = new URL(databaseUrl);
  const databaseName = url.pathname.replace(/^\//, "");
  if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
    throw new Error("Refusing cleanup because DATABASE_URL is not local.");
  }
  if (
    process.env.NODE_ENV === "production" ||
    process.env.NODE_ENV === "staging"
  ) {
    throw new Error("Refusing cleanup outside local development.");
  }
  return databaseName;
}

async function main(): Promise<void> {
  const cleanup = process.argv.includes("--cleanup");
  const confirmed = process.argv.includes("--confirm-local");
  const databaseName = localDevelopmentDatabase();
  if (cleanup && !confirmed) {
    throw new Error("Cleanup requires both --cleanup and --confirm-local.");
  }

  const prisma = new PrismaClient();
  try {
    const counts = await Promise.all([
      prisma.category.count({ where: { id: ids.category } }),
      prisma.subcategory.count({ where: { id: ids.subcategory } }),
      prisma.city.count({ where: { id: ids.city } }),
      prisma.area.count({ where: { id: ids.area, cityId: ids.city } }),
      prisma.store.count({ where: { id: { in: ids.stores } } }),
      prisma.branch.count({ where: { id: { in: ids.branches } } }),
      prisma.deal.count({ where: { id: { in: ids.deals } } }),
      prisma.merchantUser.count({ where: { id: { in: ids.merchantUsers } } }),
      prisma.adminUser.count({ where: { id: { in: ids.adminUsers } } }),
      prisma.user.count({ where: { phone: { in: ids.phones } } }),
      prisma.userOtpChallenge.count({ where: { phone: { in: ids.phones } } }),
      prisma.storeRequest.count({
        where: { suggestedStoreName: ids.storeRequestName },
      }),
    ]);
    console.info(`[e2e-residue] database=${databaseName}`);
    console.info(
      JSON.stringify({
        categories: counts[0],
        subcategories: counts[1],
        cities: counts[2],
        areas: counts[3],
        stores: counts[4],
        branches: counts[5],
        deals: counts[6],
        merchantUsers: counts[7],
        adminUsers: counts[8],
        users: counts[9],
        otpChallenges: counts[10],
        storeRequests: counts[11],
      }),
    );
    if (cleanup) {
      throw new Error(
        "Exact cleanup is intentionally available only through the isolated E2E lifecycle; do not clean development data in this patch.",
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
