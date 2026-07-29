import pg from 'pg';

const cafeId = '00000000-0000-4000-8002-000000000001';
const restaurantId = '00000000-0000-4000-8002-000000000005';
const legacyCafeName = 'مطاعم ومقاهي';
const legacyCafeSlug = 'restaurants-cafes';
const canonicalCafeName = 'مقاهي';
const canonicalCafeSlug = 'cafes';
const confirm = String(process.env.AFFARIO_CONFIRM_CATEGORY_RECONCILIATION ?? '').toLowerCase() === 'true';

// These IDs are copied from exact repository fixture definitions, never from display text.
// Seed: correctedPilotStores in backend/prisma/seed.ts.
const knownSeedStoreCategories = new Map([
  // Owner-approved legacy Seed/demo Cafe records; these are exact IDs only.
  ['00000000-0000-4000-8007-000000000001', cafeId],
  ['00000000-0000-4000-8007-000000000003', cafeId],
  ['00000000-0000-4000-8014-000000000001', cafeId],
  ['00000000-0000-4000-8014-000000000002', cafeId],
  ['00000000-0000-4000-8014-000000000003', restaurantId],
  ['00000000-0000-4000-8014-000000000004', restaurantId],
]);
// Showcase: definitions and sharedReferences.categories in showcase-data.mjs.
const knownShowcaseStoreCategories = new Map([
  ['00000000-0000-4000-9729-000000000101', cafeId],
  ['00000000-0000-4000-9729-000000000102', restaurantId],
]);

function knownCategoryForStore(storeId) {
  return knownSeedStoreCategories.get(storeId)
    ?? knownShowcaseStoreCategories.get(storeId)
    ?? null;
}

function ownershipForStore(storeId) {
  if (knownSeedStoreCategories.has(storeId)) return 'seed';
  if (knownShowcaseStoreCategories.has(storeId)) return 'showcase';
  return 'owner-or-unknown';
}

function classifyDeal(deal) {
  const categoryId = knownCategoryForStore(deal.store_id);
  // Owner-approved exact store mappings classify their linked deals structurally,
  // without consulting titles, names, or legacy subcategory labels.
  if (!categoryId) return null;
  return categoryId;
}

function target(url) {
  if (!url) throw new Error('DATABASE_URL is required.');
  const parsed = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) throw new Error('PostgreSQL DATABASE_URL is required.');
  const database = parsed.pathname.slice(1).toLowerCase();
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const isLoopbackHost = ['localhost', '127.0.0.1', '::1'].includes(hostname);
  if (!database || /(prod|production|live|primary|main|real)/.test(database)) throw new Error('Refusing unsafe database target.');
  const hasSafeName = /(local|dev|test|e2e|staging)/.test(database);
  // affario_db is the historical local-development database name and is accepted only on loopback hosts.
  const isHistoricalLocalDatabase = database === 'affario_db' && isLoopbackHost;
  if (!hasSafeName && !isHistoricalLocalDatabase) throw new Error('Refusing database without an explicit local/dev/test/e2e/staging name.');
  return { database, hostname };
}

async function main() {
  const safeTarget = target(process.env.DATABASE_URL);
  console.info(`Category reconciliation safety confirmed: database=${safeTarget.database} mode=${confirm ? 'apply' : 'dry-run'}`);
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    let category = await client.query('SELECT id,name_ar,slug,status FROM categories WHERE id=$1', [cafeId]);
    const stores = await client.query('SELECT id,name_ar,category_id,city_id,area_id FROM stores WHERE category_id=$1 ORDER BY id', [cafeId]);
    const deals = await client.query('SELECT id,title,category_id,subcategory_id,store_id,branch_id,area_id FROM deals WHERE category_id=$1 ORDER BY id', [cafeId]);
    const subcategories = await client.query('SELECT id FROM subcategories WHERE category_id=$1 ORDER BY id', [cafeId]);
    // Category-ID reuse cannot distinguish legacy restaurant rows from canonical cafes.
    // Treat every linked row as ambiguous unless a future deterministic fixture map names it.
    const classifiedStores = stores.rows.map((row) => ({
      ...row,
      deterministicCategoryId: knownCategoryForStore(row.id),
      ownership: ownershipForStore(row.id),
    }));
    const classifiedDeals = deals.rows.map((row) => ({
      ...row,
      deterministicCategoryId: classifyDeal(row),
      ownership: ownershipForStore(row.store_id),
    }));
    const canonicalCafe = [
      ...classifiedStores.filter((row) => row.deterministicCategoryId === cafeId),
      ...classifiedDeals.filter((row) => row.deterministicCategoryId === cafeId),
    ];
    const deterministicRestaurant = [
      ...classifiedStores.filter((row) => row.deterministicCategoryId === restaurantId),
      ...classifiedDeals.filter((row) => row.deterministicCategoryId === restaurantId),
    ];
    const ambiguous = [
      ...classifiedStores.filter((row) => row.deterministicCategoryId == null).map((row) => ({ type: 'store', ...row })),
      ...classifiedDeals.filter((row) => row.deterministicCategoryId == null).map((row) => ({ type: 'deal', ...row })),
    ];
    const linkedRecordCount = classifiedStores.length + classifiedDeals.length;
    let categoryRowsUpdated = 0;
    if (confirm) {
      if (safeTarget.database !== 'affario_db' || !['localhost', '127.0.0.1', '::1'].includes(safeTarget.hostname)) {
        throw new Error('Apply mode requires the loopback affario_db target.');
      }
      const current = category.rows[0];
      if (!current || current.id !== cafeId || current.name_ar !== legacyCafeName || current.slug !== legacyCafeSlug) {
        throw new Error('Category row does not match the approved legacy precondition.');
      }
      if (ambiguous.length !== 0 || deterministicRestaurant.length !== 0 || canonicalCafe.length !== linkedRecordCount) {
        throw new Error('Linked records are not all deterministically classified as canonical Cafe.');
      }
      await client.query('BEGIN');
      try {
        const updated = await client.query(
          'UPDATE categories SET name_ar=$1,slug=$2 WHERE id=$3 AND name_ar=$4 AND slug=$5',
          [canonicalCafeName, canonicalCafeSlug, cafeId, legacyCafeName, legacyCafeSlug],
        );
        if (updated.rowCount !== 1) throw new Error('Category-row update precondition changed before write.');
        const verified = await client.query(
          'SELECT id,name_ar,slug,status FROM categories WHERE id=$1',
          [cafeId],
        );
        const after = verified.rows[0];
        if (!after || after.name_ar !== canonicalCafeName || after.slug !== canonicalCafeSlug) {
          throw new Error('Category-row post-write verification failed.');
        }
        await client.query('COMMIT');
        categoryRowsUpdated = updated.rowCount;
        category = verified;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
    const andalusAreas = await client.query(
      `SELECT a.id AS area_id, a.city_id, c.name_ar AS city_name_ar
       FROM areas a
       JOIN cities c ON c.id = a.city_id
       WHERE a.name_ar = $1
       ORDER BY a.id`,
      ['حي الأندلس'],
    );
    const andalusDiagnostics = [];
    for (const area of andalusAreas.rows) {
      const eligibleOffers = await client.query(
        `SELECT d.id, d.category_id, d.subcategory_id, d.store_id, d.branch_id, d.area_id
         FROM deals d
         JOIN stores s ON s.id = d.store_id
         JOIN categories c ON c.id = d.category_id
         LEFT JOIN branches b ON b.id = d.branch_id
         WHERE d.status = 'active'
           AND d.start_date <= CURRENT_DATE
           AND d.end_date >= CURRENT_DATE
           AND s.status = 'active'
           AND c.status = 'active'
           AND (d.branch_id IS NULL OR d.scope <> 'branch' OR b.status = 'active')
           AND ((s.city_id = $1 AND s.area_id = $2)
             OR (b.city_id = $1 AND b.area_id = $2 AND b.status = 'active'))
         ORDER BY d.id`,
        [area.city_id, area.area_id],
      );
      const categoryCounts = await client.query(
        `SELECT category_id, COUNT(*)::int AS count
         FROM (
           SELECT d.category_id
           FROM deals d
           JOIN stores s ON s.id = d.store_id
           JOIN categories c ON c.id = d.category_id
           LEFT JOIN branches b ON b.id = d.branch_id
           WHERE d.status = 'active'
             AND d.start_date <= CURRENT_DATE
             AND d.end_date >= CURRENT_DATE
             AND s.status = 'active'
             AND c.status = 'active'
             AND (d.branch_id IS NULL OR d.scope <> 'branch' OR b.status = 'active')
             AND ((s.city_id = $1 AND s.area_id = $2)
               OR (b.city_id = $1 AND b.area_id = $2 AND b.status = 'active'))
         ) eligible
         GROUP BY category_id
         ORDER BY category_id`,
        [area.city_id, area.area_id],
      );
      const areaStores = await client.query(
        `SELECT id, category_id, city_id, area_id
         FROM stores
         WHERE city_id = $1 AND area_id = $2
         ORDER BY id`,
        [area.city_id, area.area_id],
      );
      const areaBranches = await client.query(
        `SELECT id, store_id, city_id, area_id, status
         FROM branches
         WHERE city_id = $1 AND area_id = $2
         ORDER BY id`,
        [area.city_id, area.area_id],
      );
      const unsupportedCategoryOffers = await client.query(
        `SELECT d.id, d.category_id
         FROM deals d
         LEFT JOIN categories c ON c.id = d.category_id
         WHERE d.id = ANY($1::uuid[]) AND (c.id IS NULL OR c.status <> 'active')
         ORDER BY d.id`,
        [eligibleOffers.rows.map((offer) => offer.id)],
      );
      andalusDiagnostics.push({
        areaId: area.area_id,
        cityId: area.city_id,
        activeEligibleOffers: eligibleOffers.rows,
        activeEligibleOfferCount: eligibleOffers.rowCount,
        categoryCounts: categoryCounts.rows,
        stores: areaStores.rows,
        branches: areaBranches.rows,
        reusedCafeCategoryOffers: eligibleOffers.rows
          .filter((offer) => offer.category_id === cafeId)
          .map((offer) => ({
            ...offer,
            deterministicCategoryId: classifyDeal(offer),
            ownership: ownershipForStore(offer.store_id),
          })),
        reusedCafeCategoryStores: areaStores.rows
          .filter((store) => store.category_id === cafeId)
          .map((store) => ({
            ...store,
            deterministicCategoryId: knownCategoryForStore(store.id),
            ownership: ownershipForStore(store.id),
          })),
        unsupportedCategoryOffers: unsupportedCategoryOffers.rows,
      });
    }
    const categories = await client.query(
      'SELECT id,name_ar,slug,status FROM categories WHERE id = ANY($1::uuid[]) ORDER BY id',
      [[cafeId, restaurantId]],
    );
    const report = {
      cafeCategory: category.rows[0] ?? null,
      canonicalCategoryRows: categories.rows,
      restaurantCategoryId: restaurantId,
      inspected: classifiedStores.length + classifiedDeals.length + subcategories.rowCount,
      counts: {
        canonicalCafe: {
          stores: canonicalCafe.filter((row) => 'name_ar' in row).length,
          deals: canonicalCafe.filter((row) => 'title' in row).length,
        },
        deterministicRestaurant: {
          stores: deterministicRestaurant.filter((row) => 'name_ar' in row).length,
          deals: deterministicRestaurant.filter((row) => 'title' in row).length,
        },
        ambiguous: {
          stores: ambiguous.filter((row) => row.type === 'store').length,
          deals: ambiguous.filter((row) => row.type === 'deal').length,
        },
        noAction: { subcategories: subcategories.rowCount },
      },
      canonicalCafe,
      deterministicRestaurant,
      ambiguous,
      noAction: subcategories.rows.map((row) => `subcategory:${row.id}`),
      proposedWrites: deterministicRestaurant.map((row) => ({
        type: 'name_ar' in row ? 'store' : 'deal',
        id: row.id,
        categoryId: restaurantId,
      })),
      appliedWrites: { categoryRowsUpdated, storeRowsUpdated: 0, dealRowsUpdated: 0 },
      andalusDiagnostics,
    };
    console.info(JSON.stringify(report));
  } finally { await client.end(); }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
