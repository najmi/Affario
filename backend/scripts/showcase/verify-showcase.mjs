import { access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { expectedCounts, includedAssetPaths, ownership, sharedReferences, stores } from './showcase-data.mjs';
import { assertShowcaseDatabaseSafety, describeShowcaseDatabaseTarget, loadShowcaseEnvironment } from './showcase-database-safety.mjs';

const root = resolve(import.meta.dirname, '../../..');
const database = process.argv.includes('--database');
const checks = [];
const check = (name, passed, detail = '') => checks.push({ name, passed, detail });
const ids = (values) => values;

async function verifyMediaFiles() {
  for (const path of includedAssetPaths) await access(join(root, path));
  check('required local Showcase media exists', true, `${includedAssetPaths.length} files`);
}

async function countByIds(client, table, values) {
  return Number((await client.query(`SELECT count(*)::int AS count FROM ${table} WHERE id = ANY($1::uuid[])`, [values])).rows[0].count);
}

async function main() {
  await verifyMediaFiles();
  if (!database) {
    check('canonical dataset shape', stores.length === expectedCounts.stores && ownership.offerIds.length === expectedCounts.deals, JSON.stringify(expectedCounts));
  } else {
    const environment = await loadShowcaseEnvironment(root);
    const target = assertShowcaseDatabaseSafety({ databaseUrl: environment.DATABASE_URL, showcaseEnabled: environment.AFFARIO_ALLOW_SHOWCASE_DATA, nodeEnv: environment.NODE_ENV, appEnv: environment.APP_ENV, environment: environment.DEPLOYMENT_ENV });
    console.info(`Showcase safety confirmed: ${describeShowcaseDatabaseTarget(target)} mode=verify`);
    const client = new pg.Client({ connectionString: environment.DATABASE_URL });
    await client.connect();
    try {
      const countChecks = [
        ['merchant_users', [ownership.ownerId], expectedCounts.merchantUsers],
        ['merchant_user_stores', ownership.merchantStoreIds, expectedCounts.merchantUserStores],
        ['stores', ownership.storeIds, expectedCounts.stores],
        ['branches', ownership.branchIds, expectedCounts.branches],
        ['deals', ownership.offerIds, expectedCounts.deals],
        ['deal_images', ownership.dealImageIds, expectedCounts.dealImages],
        ['media_assets', ownership.mediaIds, expectedCounts.mediaAssets],
      ];
      for (const [table, values, expected] of countChecks) {
        const actual = await countByIds(client, table, values);
        check(`${table} deterministic count`, actual === expected, `${actual}/${expected}`);
      }
      const owner = await client.query('SELECT id,email,phone,status FROM merchant_users WHERE id=$1', [ownership.ownerId]);
      check('Showcase owner identity', owner.rowCount === 1 && owner.rows[0].email === ownership.ownerEmail && owner.rows[0].phone === ownership.ownerPhone && owner.rows[0].status === 'active');
      const relations = await client.query(
        `SELECT s.id AS store_id, s.category_id, s.city_id, s.area_id, s.logo_image_id, s.cover_image_id,
                b.id AS branch_id, b.store_id AS branch_store_id, b.area_id AS branch_area_id,
                mus.merchant_user_id, mus.status AS merchant_store_status
           FROM stores s
           LEFT JOIN branches b ON b.id = ANY($2::uuid[]) AND b.store_id=s.id
           LEFT JOIN merchant_user_stores mus ON mus.store_id=s.id AND mus.merchant_user_id=$1
          WHERE s.id = ANY($3::uuid[])`,
        [ownership.ownerId, ownership.branchIds, ownership.storeIds],
      );
      const expectedByStore = new Map(stores.map((store) => [store.id, store]));
      check('merchant-store, store-branch, category, city, area, and store media relationships', relations.rowCount === stores.length && relations.rows.every((row) => {
        const store = expectedByStore.get(row.store_id);
        return store && row.merchant_user_id === ownership.ownerId && row.merchant_store_status === 'active' && row.branch_id === store.branchId && row.branch_store_id === store.id && row.branch_area_id === store.areaId && row.category_id === store.categoryId && row.city_id === sharedReferences.cityId && row.area_id === store.areaId && row.logo_image_id === store.logoMediaId && row.cover_image_id === store.coverMediaId;
      }));
      const deals = await client.query(
        `SELECT d.id,d.store_id,d.branch_id,d.created_by_merchant_user_id,d.category_id,d.area_id,d.scope,d.status,d.discount_type,d.discount_value,d.price_before,d.price_after,d.start_date,d.end_date,di.id AS deal_image_id,di.media_asset_id
           FROM deals d LEFT JOIN deal_images di ON di.deal_id=d.id
          WHERE d.id = ANY($1::uuid[])`, [ownership.offerIds],
      );
      const expectedOffers = new Map(stores.flatMap((store) => store.offers.map((offer) => [offer.id, { store, offer }])));
      check('branch-scoped offers, valid prices, discounts, dates, and offer media', deals.rowCount === expectedCounts.deals && deals.rows.every((row) => {
        const expected = expectedOffers.get(row.id);
        return expected && row.store_id === expected.store.id && row.branch_id === expected.store.branchId && row.created_by_merchant_user_id === ownership.ownerId && row.category_id === expected.store.categoryId && row.area_id === expected.store.areaId && row.scope === 'branch' && row.status === 'active' && row.discount_type === 'percentage' && Number(row.discount_value) > 0 && Number(row.price_before) > Number(row.price_after) && row.start_date <= row.end_date && row.deal_image_id === expected.offer.imageId && row.media_asset_id === expected.offer.mediaId;
      }));
      const unexpected = await client.query(
        `SELECT (SELECT count(*)::int FROM merchant_users WHERE id::text LIKE $1 AND id <> $2) AS merchant_users,
                (SELECT count(*)::int FROM stores WHERE id::text LIKE $1 AND id <> ALL($3::uuid[])) AS stores,
                (SELECT count(*)::int FROM branches WHERE id::text LIKE $1 AND id <> ALL($4::uuid[])) AS branches,
                (SELECT count(*)::int FROM deals WHERE id::text LIKE $1 AND id <> ALL($5::uuid[])) AS deals,
                (SELECT count(*)::int FROM media_assets WHERE id::text LIKE $1 AND id <> ALL($6::uuid[])) AS media_assets`,
        [`${ownership.uuidPrefix}%`, ownership.ownerId, ids(ownership.storeIds), ids(ownership.branchIds), ids(ownership.offerIds), ids(ownership.mediaIds)],
      );
      check('no unknown records use the Showcase ownership prefix', Object.values(unexpected.rows[0]).every((value) => Number(value) === 0), JSON.stringify(unexpected.rows[0]));
    } finally { await client.end(); }
  }
  for (const result of checks) console.info(`${result.passed ? 'PASS' : 'FAIL'} ${result.name}${result.detail ? ` — ${result.detail}` : ''}`);
  if (checks.some((result) => !result.passed)) process.exitCode = 1;
}

main().catch((error) => { console.error(`FAIL verifier error — ${error.message}`); process.exitCode = 1; });
