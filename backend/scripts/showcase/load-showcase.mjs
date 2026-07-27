import { createHash, scryptSync } from 'node:crypto';
import { copyFile, readFile, stat } from 'node:fs/promises';
import { resolve, basename, join } from 'node:path';
import pg from 'pg';
import { OWNER_ID, cityId, includedAssetPaths, stores } from './showcase-data.mjs';
import {
  assertShowcaseDatabaseSafety,
  describeShowcaseDatabaseTarget,
  loadShowcaseEnvironment,
} from './showcase-database-safety.mjs';

const root = resolve(import.meta.dirname, '../../..');
const manifestPath = join(root, 'design/demo_content/ASSET_VALIDATION.csv');
const execute = process.argv.includes('--execute');
const uuidPrefix = '00000000-0000-4000-9729-';
const csv = (line) => line.match(/(?:^|,)(?:"([^"]*(?:""[^"]*)*)"|([^",]*))/g).map((cell) => cell.replace(/^,/, '').replace(/^"|"$/g, '').replaceAll('""', '"'));

async function validateAssets() {
  const rows = (await readFile(manifestPath, 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(csv);
  const [header, ...values] = rows; const records = Object.fromEntries(values.map((row) => [row[0], Object.fromEntries(header.map((key, i) => [key, row[i]]))]));
  if (includedAssetPaths.length !== 16) throw new Error(`Expected 16 included files, found ${includedAssetPaths.length}`);
  for (const path of includedAssetPaths) {
    const record = records[path]; const file = resolve(root, path); const bytes = await readFile(file); const info = await stat(file);
    if (!record || record.format !== 'WEBP' || bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP') throw new Error(`Invalid WebP asset: ${path}`);
    if (info.size >= 3 * 1024 * 1024 || String(info.size) !== record.bytes || createHash('sha256').update(bytes).digest('hex') !== record.sha256) throw new Error(`Manifest mismatch: ${path}`);
  }
  return records;
}

function mediaId(storeIndex, kind, offerIndex = 0) { return `${uuidPrefix}${String(301 + storeIndex * 5 + kind + offerIndex).padStart(12, '0')}`; }
function passwordHash() { const salt = 'showcase-affario-9729'; return `scrypt:${salt}:${scryptSync('ShowcaseOnly-NotForLogin', salt, 64).toString('hex')}`; }

async function main() {
  const environment = await loadShowcaseEnvironment(root);
  const databaseTarget = assertShowcaseDatabaseSafety({
    databaseUrl: environment.DATABASE_URL,
    showcaseEnabled: environment.AFFARIO_SHOWCASE_DATABASE,
    nodeEnv: environment.NODE_ENV,
    appEnv: environment.APP_ENV,
    environment: environment.DEPLOYMENT_ENV,
  });
  console.info(`Showcase safety confirmed: ${describeShowcaseDatabaseTarget(databaseTarget)} mode=${execute ? 'execute' : 'dry-run'}`);
  const manifest = await validateAssets();
  const planned = { stores: stores.length, branches: stores.length, offers: stores.reduce((n, store) => n + store.offers.length, 0), media: includedAssetPaths.length };
  console.info(`Showcase ${execute ? 'EXECUTE' : 'DRY RUN'}: ${JSON.stringify(planned)}`);
  if (!execute) {
    const client = new pg.Client({ connectionString: environment.DATABASE_URL }); await client.connect();
    try {
      const canonical = [...new Set([cityId, ...stores.flatMap((store) => [store.categoryId, store.areaId])])];
      const found = await client.query('SELECT id FROM categories WHERE id = ANY($1::uuid[]) UNION SELECT id FROM cities WHERE id = ANY($1::uuid[]) UNION SELECT id FROM areas WHERE id = ANY($1::uuid[])', [canonical]);
      if (found.rowCount !== canonical.length) throw new Error('Canonical category, city, or area ID validation failed');
      const collisions = await client.query("SELECT id FROM stores WHERE id::text LIKE '00000000-0000-4000-9729-%' UNION SELECT id FROM branches WHERE id::text LIKE '00000000-0000-4000-9729-%' UNION SELECT id FROM deals WHERE id::text LIKE '00000000-0000-4000-9729-%' UNION SELECT id FROM media_assets WHERE id::text LIKE '00000000-0000-4000-9729-%'");
      if (collisions.rowCount) throw new Error(`Reserved UUID collision: ${collisions.rowCount} existing Showcase records`);
      console.info('Validated 16 approved assets, 7 canonical IDs, and no reserved UUID collisions. No database write or upload copy will occur. Pass --execute to apply.');
    } finally { await client.end(); }
    return;
  }
  const client = new pg.Client({ connectionString: environment.DATABASE_URL }); await client.connect();
  try {
    const ids = [OWNER_ID, ...stores.flatMap((store, storeIndex) => [store.id, store.branchId, mediaId(storeIndex, 0), mediaId(storeIndex, 1), ...store.offers.flatMap((offer, offerIndex) => [offer.id, offer.imageId, mediaId(storeIndex, 2, offerIndex)])])];
    const canonical = [...new Set([cityId, ...stores.flatMap((store) => [store.categoryId, store.areaId])])];
    const found = await client.query('SELECT id FROM categories WHERE id = ANY($1::uuid[]) UNION SELECT id FROM cities WHERE id = ANY($1::uuid[]) UNION SELECT id FROM areas WHERE id = ANY($1::uuid[])', [canonical]);
    if (found.rowCount !== canonical.length) throw new Error('Canonical category, city, or area ID validation failed');
    await client.query('BEGIN');
    await client.query('INSERT INTO merchant_users (id,email,password_hash,name,status) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,status=EXCLUDED.status', [OWNER_ID, 'showcase.owner@affario.local', passwordHash(), 'Affario Showcase Owner', 'active']);
    for (const [storeIndex, store] of stores.entries()) {
      const entries = [['logo', store.logoPath, mediaId(storeIndex, 0)], ['cover', store.coverPath, mediaId(storeIndex, 1)], ...store.offers.map((offer, offerIndex) => ['offer', offer.imagePath, mediaId(storeIndex, 2, offerIndex), offer, offerIndex])];
      for (const [usage, relativePath, id] of entries) {
        const name = `showcase-${id}.webp`; const target = join(root, 'backend/uploads', name); const meta = manifest[relativePath];
        await copyFile(resolve(root, relativePath), target);
        await client.query('INSERT INTO media_assets (id,uploaded_by_merchant_user_id,owner_type,owner_id,usage_type,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT (id) DO UPDATE SET file_size_bytes=EXCLUDED.file_size_bytes,storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status=EXCLUDED.status', [id, OWNER_ID, 'merchant', OWNER_ID, usage === 'offer' ? 'deal_image' : `store_${usage}`, basename(relativePath), name, 'image/webp', Number(meta.bytes), Number(meta.dimensions.split('x')[0]), Number(meta.dimensions.split('x')[1]), 'local', name, `/uploads/${name}`, 'uploaded']);
      }
      await client.query('INSERT INTO stores (id,name_ar,normalized_name,logo_image_id,cover_image_id,category_id,description,city_id,area_id,address,phone,whatsapp,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO UPDATE SET logo_image_id=EXCLUDED.logo_image_id,cover_image_id=EXCLUDED.cover_image_id,description=EXCLUDED.description,status=EXCLUDED.status', [store.id, store.nameAr, store.nameAr, mediaId(storeIndex, 0), mediaId(storeIndex, 1), store.categoryId, store.description, cityId, store.areaId, store.address, store.phone, store.whatsapp, 'active']);
      await client.query('INSERT INTO branches (id,store_id,name,city_id,area_id,address,phone,whatsapp,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO UPDATE SET status=EXCLUDED.status', [store.branchId, store.id, `${store.nameAr} - الفرع الرئيسي`, cityId, store.areaId, store.address, store.phone, store.whatsapp, 'active']);
      for (const [offerIndex, offer] of store.offers.entries()) {
        const discount = Math.round((1 - offer.priceAfter / offer.priceBefore) * 100);
        await client.query('INSERT INTO deals (id,store_id,branch_id,scope,created_by_merchant_user_id,title,description,category_id,area_id,discount_type,discount_value,display_discount_label,price_before,price_after,start_date,end_date,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,CURRENT_DATE,CURRENT_DATE + ($15::int),$16) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,price_before=EXCLUDED.price_before,price_after=EXCLUDED.price_after,status=EXCLUDED.status', [offer.id, store.id, store.branchId, 'branch', OWNER_ID, offer.title, offer.description, store.categoryId, store.areaId, 'percentage', discount, `${discount}%`, offer.priceBefore, offer.priceAfter, offer.endsOffsetDays, 'active']);
        const assetId = mediaId(storeIndex, 2, offerIndex); const meta = manifest[offer.imagePath]; const name = `showcase-${assetId}.webp`;
        await client.query('INSERT INTO deal_images (id,deal_id,media_asset_id,uploaded_by_merchant_user_id,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO UPDATE SET media_asset_id=EXCLUDED.media_asset_id,image_url=EXCLUDED.image_url,status=EXCLUDED.status', [offer.imageId, offer.id, assetId, OWNER_ID, basename(offer.imagePath), name, 'image/webp', Number(meta.bytes), Number(meta.dimensions.split('x')[0]), Number(meta.dimensions.split('x')[1]), 'local', name, `/uploads/${name}`, 'uploaded']);
      }
    }
    await client.query('COMMIT'); console.info('Showcase load complete.');
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { await client.end(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
