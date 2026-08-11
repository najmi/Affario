import { stat, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { assertDevQaDatabaseSafety, describeDevQaTarget } from './dev-qa-database-safety.mjs';
import { duplicateShowcaseCleanup } from './dev-qa-data.mjs';

const root = resolve(import.meta.dirname, '../../..');
const requestedExecution = process.argv.includes('--execute');
const confirmedExecution = process.argv.includes('--confirm-cleanup-9731-duplicates');

if (requestedExecution && !confirmedExecution) {
  throw new Error('Refusing cleanup execution without --confirm-cleanup-9731-duplicates');
}

const execute = requestedExecution && confirmedExecution;
const countQuery = (table, column, ids) =>
  `SELECT count(*)::int AS count FROM ${table} WHERE ${column} = ANY($1::uuid[])`;

async function collectPlan(client) {
  const { storeIds, branchIds, dealIds, dealImageIds, mediaIds, uploadFilenames } = duplicateShowcaseCleanup;
  const queries = [
    ['merchant links', countQuery('merchant_user_stores', 'store_id', storeIds), storeIds],
    ['followed-store links', countQuery('followed_stores', 'store_id', storeIds), storeIds],
    ['deal-review notes', countQuery('deal_review_notes', 'deal_id', dealIds), dealIds],
    ['favorite-deal links', countQuery('favorite_deals', 'deal_id', dealIds), dealIds],
    ['deal-report notes', 'SELECT count(*)::int AS count FROM deal_report_notes WHERE deal_report_id IN (SELECT id FROM deal_reports WHERE deal_id = ANY($1::uuid[]))', dealIds],
    ['deal-report links', countQuery('deal_reports', 'deal_id', dealIds), dealIds],
    ['campaign-deal links', countQuery('campaign_deals', 'deal_id', dealIds), dealIds],
    ['deal images', countQuery('deal_images', 'id', dealImageIds), dealImageIds],
    ['offers', countQuery('deals', 'id', dealIds), dealIds],
    ['branches', countQuery('branches', 'id', branchIds), branchIds],
    ['stores', countQuery('stores', 'id', storeIds), storeIds],
    ['media assets', countQuery('media_assets', 'id', mediaIds), mediaIds],
  ];
  const rows = [];
  for (const [label, sql, ids] of queries) {
    const { rows: result } = await client.query(sql, [ids]);
    rows.push([label, result[0].count]);
  }
  const uploads = await Promise.all(uploadFilenames.map(async (filename) => {
    const file = join(root, 'backend/uploads', filename);
    return (await stat(file).catch(() => null)) ? filename : null;
  }));
  return { counts: Object.fromEntries(rows), uploadFilenames: uploads.filter(Boolean) };
}

async function executeCleanup(client, plan) {
  const { storeIds, branchIds, dealIds, dealImageIds, mediaIds } = duplicateShowcaseCleanup;
  await client.query('BEGIN');
  try {
    await client.query('DELETE FROM merchant_user_stores WHERE store_id = ANY($1::uuid[])', [storeIds]);
    await client.query('DELETE FROM followed_stores WHERE store_id = ANY($1::uuid[])', [storeIds]);
    await client.query('DELETE FROM deal_review_notes WHERE deal_id = ANY($1::uuid[])', [dealIds]);
    await client.query('DELETE FROM favorite_deals WHERE deal_id = ANY($1::uuid[])', [dealIds]);
    await client.query('DELETE FROM deal_report_notes WHERE deal_report_id IN (SELECT id FROM deal_reports WHERE deal_id = ANY($1::uuid[]))', [dealIds]);
    await client.query('DELETE FROM deal_reports WHERE deal_id = ANY($1::uuid[])', [dealIds]);
    await client.query('DELETE FROM campaign_deals WHERE deal_id = ANY($1::uuid[])', [dealIds]);
    await client.query('DELETE FROM deal_images WHERE id = ANY($1::uuid[])', [dealImageIds]);
    await client.query('DELETE FROM deals WHERE id = ANY($1::uuid[])', [dealIds]);
    await client.query('DELETE FROM branches WHERE id = ANY($1::uuid[])', [branchIds]);
    await client.query('DELETE FROM stores WHERE id = ANY($1::uuid[])', [storeIds]);
    await client.query('DELETE FROM media_assets WHERE id = ANY($1::uuid[])', [mediaIds]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
  await Promise.all(plan.uploadFilenames.map((filename) => unlink(join(root, 'backend/uploads', filename))));
}

async function main() {
  const target = assertDevQaDatabaseSafety({
    databaseUrl: process.env.DATABASE_URL,
    enabled: process.env.AFFARIO_ALLOW_DEV_QA_DATA,
    nodeEnv: process.env.NODE_ENV,
    appEnv: process.env.APP_ENV,
    environment: process.env.DEPLOYMENT_ENV,
  });
  console.info(`Dev-QA duplicate cleanup safety confirmed: ${describeDevQaTarget(target)} mode=${execute ? 'execute' : 'dry-run'}`);
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const plan = await collectPlan(client);
    console.info(`Owned duplicate IDs: stores=${duplicateShowcaseCleanup.storeIds.join(',')} branches=${duplicateShowcaseCleanup.branchIds.join(',')} offers=${duplicateShowcaseCleanup.dealIds.join(',')} dealImages=${duplicateShowcaseCleanup.dealImageIds.join(',')} media=${duplicateShowcaseCleanup.mediaIds.join(',')}`);
    console.info(`Cleanup record counts: ${JSON.stringify(plan.counts)}; upload files=${plan.uploadFilenames.length}.`);
    if (!execute) {
      console.info('Dry run complete. No database records or upload files were changed. Pass --execute --confirm-cleanup-9731-duplicates to remove only these exact IDs.');
      return;
    }
    await executeCleanup(client, plan);
    console.info('Dev-QA duplicate cleanup complete.');
  } finally {
    await client.end();
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
