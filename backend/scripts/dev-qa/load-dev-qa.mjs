import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import pg from 'pg';
import sharp from 'sharp';
import { assertDevQaDatabaseSafety, describeDevQaTarget } from './dev-qa-database-safety.mjs';
import { allStores, geographicStores, includedAssetPaths, mediaEntries, sharedReferences, stores } from './dev-qa-data.mjs';

const root = resolve(import.meta.dirname, '../../..');
const execute = process.argv.includes('--execute');

function activeDates() {
  const today = new Date();
  const utcDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const date = (value) => value.toISOString().slice(0, 10);
  return { start: date(new Date(utcDate.getTime() - 86400000)), end: (days) => date(new Date(utcDate.getTime() + days * 86400000)) };
}

async function validateMedia() {
  const metadata = new Map();
  for (const relativePath of includedAssetPaths) {
    const file = resolve(root, relativePath);
    const [bytes, info, image] = await Promise.all([readFile(file), stat(file), sharp(file).metadata()]);
    if (bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP' || !image.width || !image.height) {
      throw new Error(`Invalid validated QA media file: ${relativePath}`);
    }
    metadata.set(relativePath, { bytes: info.size, width: image.width, height: image.height });
  }
  return metadata;
}

async function validateReferences(client) {
  const categoryIds = Object.values(sharedReferences.categories);
  const areaIds = Object.values(sharedReferences.areas);
  const [{ rows: cities }, { rows: categories }, { rows: areas }] = await Promise.all([
    client.query('SELECT id FROM cities WHERE id = $1 AND status = \'active\'', [sharedReferences.cityId]),
    client.query('SELECT id FROM categories WHERE id = ANY($1::uuid[]) AND status = \'active\'', [categoryIds]),
    client.query('SELECT id FROM areas WHERE id = ANY($1::uuid[]) AND city_id = $2 AND status = \'active\'', [areaIds, sharedReferences.cityId]),
  ]);
  if (cities.length !== 1 || categories.length !== categoryIds.length || areas.length !== areaIds.length) {
    throw new Error('Required local QA city, category, or area references are missing or inactive');
  }
}

async function copyMedia(metadata) {
  const uploads = join(root, 'backend/uploads');
  await mkdir(uploads, { recursive: true });
  for (const store of stores) {
    for (const entry of mediaEntries(store)) {
      const source = resolve(root, entry.path);
      const target = join(uploads, `dev-qa-${entry.id}.webp`);
      const existing = await stat(target).catch(() => null);
      if (!existing || existing.size !== metadata.get(entry.path).bytes) await copyFile(source, target);
    }
  }
}

async function main() {
  const target = assertDevQaDatabaseSafety({
    databaseUrl: process.env.DATABASE_URL,
    enabled: process.env.AFFARIO_ALLOW_DEV_QA_DATA,
    nodeEnv: process.env.NODE_ENV,
    appEnv: process.env.APP_ENV,
    environment: process.env.DEPLOYMENT_ENV,
  });
  console.info(`Dev-QA safety confirmed: ${describeDevQaTarget(target)} mode=${execute ? 'execute' : 'dry-run'}`);
  const metadata = await validateMedia();
  console.info(`Validated ${metadata.size} referenced local WebP files.`);
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await validateReferences(client);
    console.info(`Validated ${metadata.size} local WebP files, ${allStores.length} deterministic stores, ${allStores.length} branches, and ${allStores.reduce((total, store) => total + store.offers.length, 0)} active offers.`);
    if (!execute) {
      console.info('Dry run complete. No database records or upload files were changed. Pass --execute to write dev-QA records.');
      return;
    }
    await copyMedia(metadata);
    const dates = activeDates();
    await client.query('BEGIN');
    try {
      for (const store of allStores) {
        for (const entry of mediaEntries(store)) {
          const media = metadata.get(entry.path);
          const filename = `dev-qa-${entry.id}.webp`;
          await client.query(
            `INSERT INTO media_assets (id,owner_type,usage_type,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status)
             VALUES ($1,'dev_qa',$2,$3,$4,'image/webp',$5,$6,$7,'local',$4,$8,'uploaded')
             ON CONFLICT (id) DO UPDATE SET owner_type=EXCLUDED.owner_type,usage_type=EXCLUDED.usage_type,original_filename=EXCLUDED.original_filename,sanitized_filename=EXCLUDED.sanitized_filename,mime_type=EXCLUDED.mime_type,file_size_bytes=EXCLUDED.file_size_bytes,width=EXCLUDED.width,height=EXCLUDED.height,storage_provider=EXCLUDED.storage_provider,storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status=EXCLUDED.status`,
            [entry.id, entry.usage, basename(entry.path), filename, media.bytes, media.width, media.height, `/uploads/${filename}`],
          );
        }
        await client.query(
          `INSERT INTO stores (id,name_ar,normalized_name,logo_image_id,cover_image_id,category_id,description,city_id,area_id,address,latitude,longitude,status,is_featured)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active',false)
           ON CONFLICT (id) DO UPDATE SET name_ar=EXCLUDED.name_ar,normalized_name=EXCLUDED.normalized_name,logo_image_id=EXCLUDED.logo_image_id,cover_image_id=EXCLUDED.cover_image_id,category_id=EXCLUDED.category_id,description=EXCLUDED.description,city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,status=EXCLUDED.status,is_featured=EXCLUDED.is_featured`,
          [store.id, store.nameAr, store.slug, store.logoMediaId ?? null, store.coverMediaId ?? null, store.categoryId, store.description, sharedReferences.cityId, store.areaId, store.address, store.latitude, store.longitude],
        );
        await client.query(
          `INSERT INTO branches (id,store_id,name,city_id,area_id,address,latitude,longitude,status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active')
           ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,name=EXCLUDED.name,city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,status=EXCLUDED.status`,
          [store.branchId, store.id, `${store.nameAr} - الفرع الرئيسي`, sharedReferences.cityId, store.areaId, store.address, store.latitude, store.longitude],
        );
        for (const offer of store.offers) {
          const discount = Math.round((1 - offer.priceAfter / offer.priceBefore) * 100);
          await client.query(
            `INSERT INTO deals (id,store_id,branch_id,scope,title,description,category_id,area_id,discount_type,discount_value,display_discount_label,price_before,price_after,start_date,end_date,status,is_featured,created_at)
             VALUES ($1,$2,$3,'branch',$4,$5,$6,$7,'percentage',$8,$9,$10,$11,$12,$13,'active',false,NOW() - ($14 * INTERVAL '1 day'))
             ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,branch_id=EXCLUDED.branch_id,scope=EXCLUDED.scope,title=EXCLUDED.title,description=EXCLUDED.description,category_id=EXCLUDED.category_id,area_id=EXCLUDED.area_id,discount_type=EXCLUDED.discount_type,discount_value=EXCLUDED.discount_value,display_discount_label=EXCLUDED.display_discount_label,price_before=EXCLUDED.price_before,price_after=EXCLUDED.price_after,start_date=EXCLUDED.start_date,end_date=EXCLUDED.end_date,status=EXCLUDED.status,is_featured=EXCLUDED.is_featured,created_at=EXCLUDED.created_at`,
            [offer.id, store.id, store.branchId, offer.title, offer.description, store.categoryId, store.areaId, discount, `${discount}%`, offer.priceBefore, offer.priceAfter, dates.start, dates.end(offer.endsOffsetDays), offer.createdOffsetDays ?? 0],
          );
          if (!offer.path || !offer.imageId || !offer.mediaId) continue;
          const media = metadata.get(offer.path);
          const filename = `dev-qa-${offer.mediaId}.webp`;
          await client.query(
            `INSERT INTO deal_images (id,deal_id,media_asset_id,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status)
             VALUES ($1,$2,$3,$4,$5,'image/webp',$6,$7,$8,'local',$5,$9,'uploaded')
             ON CONFLICT (id) DO UPDATE SET deal_id=EXCLUDED.deal_id,media_asset_id=EXCLUDED.media_asset_id,original_filename=EXCLUDED.original_filename,sanitized_filename=EXCLUDED.sanitized_filename,mime_type=EXCLUDED.mime_type,file_size_bytes=EXCLUDED.file_size_bytes,width=EXCLUDED.width,height=EXCLUDED.height,storage_provider=EXCLUDED.storage_provider,storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status=EXCLUDED.status`,
            [offer.imageId, offer.id, offer.mediaId, basename(offer.path), filename, media.bytes, media.width, media.height, `/uploads/${filename}`],
          );
        }
      }
      await client.query('COMMIT');
      console.info(`Dev-QA load complete: ${allStores.length} stores (${geographicStores.length} geographic QA controls), ${allStores.length} branches, ${allStores.reduce((total, store) => total + store.offers.length, 0)} offers, 16 media assets, and 8 deal images upserted.`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
