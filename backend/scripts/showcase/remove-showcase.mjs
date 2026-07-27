import { unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { ownership } from './showcase-data.mjs';
import { assertShowcaseDatabaseSafety, describeShowcaseDatabaseTarget, loadShowcaseEnvironment } from './showcase-database-safety.mjs';

const root = resolve(import.meta.dirname, '../../..');
const confirmed = String(process.env.AFFARIO_CONFIRM_REMOVE_SHOWCASE ?? '').toLowerCase() === 'true';

const deletionPlan = [
  ['deal_images', ownership.dealImageIds],
  ['deals', ownership.offerIds],
  ['branches', ownership.branchIds],
  ['merchant_user_stores', ownership.merchantStoreIds],
  ['stores', ownership.storeIds],
  ['media_assets', ownership.mediaIds],
];

async function count(client, table, values) {
  return Number((await client.query(`SELECT count(*)::int AS count FROM ${table} WHERE id = ANY($1::uuid[])`, [values])).rows[0].count);
}

async function main() {
  const environment = await loadShowcaseEnvironment(root);
  const target = assertShowcaseDatabaseSafety({ databaseUrl: environment.DATABASE_URL, showcaseEnabled: environment.AFFARIO_ALLOW_SHOWCASE_DATA, nodeEnv: environment.NODE_ENV, appEnv: environment.APP_ENV, environment: environment.DEPLOYMENT_ENV });
  console.info(`Showcase safety confirmed: ${describeShowcaseDatabaseTarget(target)} mode=${confirmed ? 'confirmed-remove' : 'dry-run-remove'}`);
  const client = new pg.Client({ connectionString: environment.DATABASE_URL });
  await client.connect();
  try {
    const plan = {};
    for (const [table, values] of deletionPlan) plan[table] = await count(client, table, values);
    plan.merchant_users = Number((await client.query('SELECT count(*)::int AS count FROM merchant_users WHERE id=$1 AND email=$2 AND phone=$3', [ownership.ownerId, ownership.ownerEmail, ownership.ownerPhone])).rows[0].count);
    console.info(`Showcase removal plan: ${JSON.stringify(plan)}`);
    if (!confirmed) {
      console.info('Dry run complete. No records or files were deleted. Set AFFARIO_CONFIRM_REMOVE_SHOWCASE=true to confirm.');
      return;
    }
    await client.query('BEGIN');
    const deleted = {};
    try {
      for (const [table, values] of deletionPlan) {
        deleted[table] = (await client.query(`DELETE FROM ${table} WHERE id = ANY($1::uuid[])`, [values])).rowCount;
      }
      deleted.merchant_users = (await client.query('DELETE FROM merchant_users WHERE id=$1 AND email=$2 AND phone=$3', [ownership.ownerId, ownership.ownerEmail, ownership.ownerPhone])).rowCount;
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    for (const mediaId of ownership.mediaIds) await unlink(join(root, 'backend/uploads', `showcase-${mediaId}.webp`)).catch(() => {});
    console.info(`Showcase removal complete: ${JSON.stringify(deleted)}.`);
  } finally { await client.end(); }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
