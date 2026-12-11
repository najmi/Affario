import pg from 'pg';

import { assertDevQaDatabaseSafety, describeDevQaTarget } from './dev-qa-database-safety.mjs';

const targetStoreId = '00000000-0000-4000-8007-000000000001';
const origin = { latitude: 32.83, longitude: 13.15 };
const execute = process.argv.includes('--execute');
const cleanup = process.argv.includes('--cleanup');
const branches = [
  ['00000000-0000-4000-9731-000000009701', 'QA قريب — فرع A', '00000000-0000-4000-8004-000000000002', 'QA Nearby A — طرابلس', 32.839, 13.15],
  ['00000000-0000-4000-9731-000000009702', 'QA متوسط — فرع B', '00000000-0000-4000-8004-000000000005', 'QA Nearby B — طرابلس', 32.866, 13.15],
  ['00000000-0000-4000-9731-000000009703', 'QA بعيد — فرع C', '00000000-0000-4000-8004-000000000015', 'QA Nearby C — طرابلس', 32.902, 13.15],
].map(([id, name, areaId, address, latitude, longitude]) => ({ id, name, areaId, address, latitude, longitude }));
const offers = [
  ['00000000-0000-4000-9731-000000009801', 'QA Store Scoped Nearby Offer', null, 'store', branches[0].areaId],
  ['00000000-0000-4000-9731-000000009802', 'QA Branch Scoped Offer — B', branches[1].id, 'branch', branches[1].areaId],
].map(([id, title, branchId, scope, areaId]) => ({ id, title, branchId, scope, areaId }));

const distanceKm = (branch) => {
  const radians = (value) => value * Math.PI / 180;
  const a = Math.sin(radians(branch.latitude - origin.latitude) / 2) ** 2 +
    Math.cos(radians(origin.latitude)) * Math.cos(radians(branch.latitude)) *
      Math.sin(radians(branch.longitude - origin.longitude) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
const dateOnly = (offset) => {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return new Date(today.getTime() + offset * 86400000).toISOString().slice(0, 10);
};

async function validateReferences(client) {
  const store = await client.query("SELECT category_id, city_id FROM stores WHERE id = $1 AND status = 'active'", [targetStoreId]);
  if (store.rowCount !== 1) throw new Error('Target QA store is missing or inactive');
  const areas = await client.query("SELECT id FROM areas WHERE id = ANY($1::uuid[]) AND city_id = $2 AND status = 'active'", [branches.map((branch) => branch.areaId), store.rows[0].city_id]);
  if (areas.rowCount !== branches.length) throw new Error('Required active Tripoli QA areas are missing');
  return store.rows[0];
}

async function apply(client, store) {
  await client.query('BEGIN');
  try {
    for (const branch of branches) {
      await client.query(`INSERT INTO branches (id,store_id,name,city_id,area_id,address,latitude,longitude,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active') ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,name=EXCLUDED.name,city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,status='active'`, [branch.id, targetStoreId, branch.name, store.city_id, branch.areaId, branch.address, branch.latitude, branch.longitude]);
    }
    for (const offer of offers) {
      await client.query(`INSERT INTO deals (id,store_id,branch_id,scope,title,description,category_id,area_id,discount_type,discount_value,display_discount_label,price_before,price_after,start_date,end_date,status,is_featured,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'percentage',10,'10%',100,90,$9,$10,'active',false,NOW()) ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,branch_id=EXCLUDED.branch_id,scope=EXCLUDED.scope,title=EXCLUDED.title,description=EXCLUDED.description,category_id=EXCLUDED.category_id,area_id=EXCLUDED.area_id,discount_type=EXCLUDED.discount_type,discount_value=EXCLUDED.discount_value,display_discount_label=EXCLUDED.display_discount_label,price_before=EXCLUDED.price_before,price_after=EXCLUDED.price_after,start_date=EXCLUDED.start_date,end_date=EXCLUDED.end_date,status='active',is_featured=false`, [offer.id, targetStoreId, offer.branchId, offer.scope, offer.title, `QA-only Nearby verification for ${offer.title}.`, store.category_id, offer.areaId, dateOnly(-1), dateOnly(30)]);
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
}

async function remove(client) {
  await client.query('BEGIN');
  try {
    await client.query('DELETE FROM deal_images WHERE deal_id = ANY($1::uuid[])', [offers.map((offer) => offer.id)]);
    await client.query('DELETE FROM deals WHERE id = ANY($1::uuid[])', [offers.map((offer) => offer.id)]);
    await client.query('DELETE FROM branches WHERE id = ANY($1::uuid[])', [branches.map((branch) => branch.id)]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
}

async function main() {
  const target = assertDevQaDatabaseSafety({ databaseUrl: process.env.DATABASE_URL, enabled: process.env.AFFARIO_ALLOW_DEV_QA_DATA, nodeEnv: process.env.NODE_ENV, appEnv: process.env.APP_ENV, environment: process.env.DEPLOYMENT_ENV });
  console.info(`Nearby multi-branch QA fixture: ${describeDevQaTarget(target)} action=${cleanup ? 'cleanup' : 'apply'} mode=${execute ? 'execute' : 'dry-run'}`);
  for (const branch of branches) console.info(`${branch.name}: id=${branch.id} areaId=${branch.areaId} coordinates=${branch.latitude},${branch.longitude} distanceKm=${distanceKm(branch).toFixed(3)}`);
  for (const offer of offers) console.info(`${offer.title}: id=${offer.id} branchId=${offer.branchId ?? 'null'}`);
  if (!execute) return console.info('Dry run complete. Pass --execute to write only deterministic fixture records.');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try { if (cleanup) await remove(client); else await apply(client, await validateReferences(client)); } finally { await client.end(); }
  console.info(`Nearby multi-branch QA fixture ${cleanup ? 'cleanup' : 'apply'} complete.`);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
