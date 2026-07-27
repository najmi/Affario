import pg from 'pg';
import { resolve } from 'node:path';
import { includedAssetPaths, stores } from './showcase-data.mjs';
import {
  assertShowcaseDatabaseSafety,
  describeShowcaseDatabaseTarget,
  loadShowcaseEnvironment,
} from './showcase-database-safety.mjs';
const root = resolve(import.meta.dirname, '../../..');
const execute = process.argv.includes('--database');
if (!execute) {
  console.info(`Verifier preflight: expects ${stores.length} stores, ${stores.length} branches, ${stores.flatMap((s) => s.offers).length} offers, and ${includedAssetPaths.length} media files. No database connection in preflight mode.`);
} else {
  const environment = await loadShowcaseEnvironment(root);
  const databaseTarget = assertShowcaseDatabaseSafety({
    databaseUrl: environment.DATABASE_URL,
    showcaseEnabled: environment.AFFARIO_SHOWCASE_DATABASE,
    nodeEnv: environment.NODE_ENV,
    appEnv: environment.APP_ENV,
    environment: environment.DEPLOYMENT_ENV,
  });
  console.info(`Showcase safety confirmed: ${describeShowcaseDatabaseTarget(databaseTarget)} mode=verify-database`);
  const client = new pg.Client({ connectionString: environment.DATABASE_URL });
  await client.connect();
  try { console.info((await client.query("SELECT (SELECT count(*) FROM stores WHERE id::text LIKE '00000000-0000-4000-9729-%') stores, (SELECT count(*) FROM branches WHERE id::text LIKE '00000000-0000-4000-9729-%') branches, (SELECT count(*) FROM deals WHERE id::text LIKE '00000000-0000-4000-9729-%') offers, (SELECT count(*) FROM media_assets WHERE id::text LIKE '00000000-0000-4000-9729-%') media, (SELECT count(*) FROM deal_images WHERE id::text LIKE '00000000-0000-4000-9729-%') deal_images")).rows[0]); } finally { await client.end(); }
}
