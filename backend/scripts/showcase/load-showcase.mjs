import { createHash, scryptSync } from 'node:crypto';
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import pg from 'pg';
import {
  SHOWCASE_OWNER_EMAIL,
  SHOWCASE_OWNER_ID,
  SHOWCASE_OWNER_PHONE,
  activeDateWindow,
  expectedCounts,
  includedAssetPaths,
  sharedReferences,
  stores,
} from './showcase-data.mjs';
import { assertShowcaseDatabaseSafety, describeShowcaseDatabaseTarget, loadShowcaseEnvironment } from './showcase-database-safety.mjs';

const root = resolve(import.meta.dirname, '../../..');
const manifestPath = join(root, 'design/demo_content/ASSET_VALIDATION.csv');
const execute = process.argv.includes('--execute');
const csv = (line) => line.match(/(?:^|,)(?:"([^"]*(?:""[^"]*)*)"|([^",]*))/g)
  .map((cell) => cell.replace(/^,/, '').replace(/^"|"$/g, '').replaceAll('""', '"'));

async function validateAssets() {
  const rows = (await readFile(manifestPath, 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(csv);
  const [header, ...values] = rows;
  const records = Object.fromEntries(values.map((row) => [row[0], Object.fromEntries(header.map((key, index) => [key, row[index]]))]));
  for (const relativePath of includedAssetPaths) {
    const record = records[relativePath];
    const file = resolve(root, relativePath);
    const bytes = await readFile(file);
    const info = await stat(file);
    if (!record || record.format !== 'WEBP' || bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP') {
      throw new Error(`Invalid approved WebP asset: ${relativePath}`);
    }
    if (String(info.size) !== record.bytes || createHash('sha256').update(bytes).digest('hex') !== record.sha256) {
      throw new Error(`Approved media manifest mismatch: ${relativePath}`);
    }
  }
  return records;
}

function mediaEntries(store) {
  return [
    { id: store.logoMediaId, usage: 'store_logo', path: store.logoPath },
    { id: store.coverMediaId, usage: 'store_cover', path: store.coverPath },
    ...store.offers.map((offer) => ({ id: offer.mediaId, usage: 'deal_image', path: offer.imagePath, offer })),
  ];
}

function passwordHash() {
  const salt = 'affario-showcase-9729';
  return `scrypt:${salt}:${scryptSync('Showcase-only-not-for-login', salt, 64).toString('hex')}`;
}

async function validateSharedReferences(client) {
  const ids = [
    sharedReferences.cityId,
    ...Object.values(sharedReferences.categories),
    ...Object.values(sharedReferences.areas),
  ];
  const result = await client.query(
    `SELECT id FROM cities WHERE id = $1
     UNION SELECT id FROM categories WHERE id = ANY($2::uuid[])
     UNION SELECT id FROM areas WHERE id = ANY($3::uuid[])`,
    [sharedReferences.cityId, Object.values(sharedReferences.categories), Object.values(sharedReferences.areas)],
  );
  if (result.rowCount !== ids.length) throw new Error('Required shared Showcase categories, city, or areas are missing');
}

async function copyApprovedMedia(manifest) {
  const destination = join(root, 'backend/uploads');
  await mkdir(destination, { recursive: true });
  for (const store of stores) {
    for (const entry of mediaEntries(store)) {
      const target = join(destination, `showcase-${entry.id}.webp`);
      const source = resolve(root, entry.path);
      const sourceInfo = manifest[entry.path];
      const targetInfo = await stat(target).catch(() => null);
      if (!targetInfo || targetInfo.size !== Number(sourceInfo.bytes)) await copyFile(source, target);
    }
  }
}

function dimensions(record) {
  return record.dimensions.split('x').map(Number);
}

async function main() {
  const environment = await loadShowcaseEnvironment(root);
  const target = assertShowcaseDatabaseSafety({
    databaseUrl: environment.DATABASE_URL,
    showcaseEnabled: environment.AFFARIO_ALLOW_SHOWCASE_DATA,
    nodeEnv: environment.NODE_ENV,
    appEnv: environment.APP_ENV,
    environment: environment.DEPLOYMENT_ENV,
  });
  console.info(`Showcase safety confirmed: ${describeShowcaseDatabaseTarget(target)} mode=${execute ? 'load' : 'dry-run'}`);
  const manifest = await validateAssets();
  const client = new pg.Client({ connectionString: environment.DATABASE_URL });
  await client.connect();
  try {
    await validateSharedReferences(client);
    console.info(`Validated ${includedAssetPaths.length} approved local media files and shared references. Expected: ${JSON.stringify(expectedCounts)}.`);
    if (!execute) {
      console.info('Dry run complete. No database records or upload files were changed. Pass --execute to load.');
      return;
    }
    await copyApprovedMedia(manifest);
    const dates = activeDateWindow();
    const summary = { created: 0, updated: 0 };
    const upsert = async (sql, values) => {
      const row = await client.query(`${sql} RETURNING (xmax = 0) AS created`, values);
      summary[row.rows[0].created ? 'created' : 'updated'] += 1;
    };
    await client.query('BEGIN');
    try {
      await upsert(
        `INSERT INTO merchant_users (id,email,phone,password_hash,name,status)
         VALUES ($1,$2,$3,$4,$5,'active')
         ON CONFLICT (id) DO UPDATE SET email=EXCLUDED.email,phone=EXCLUDED.phone,password_hash=EXCLUDED.password_hash,name=EXCLUDED.name,status=EXCLUDED.status`,
        [SHOWCASE_OWNER_ID, SHOWCASE_OWNER_EMAIL, SHOWCASE_OWNER_PHONE, passwordHash(), 'مالك بيانات العرض التجريبي'],
      );
      for (const store of stores) {
        for (const entry of mediaEntries(store)) {
          const meta = manifest[entry.path];
          const [width, height] = dimensions(meta);
          const filename = `showcase-${entry.id}.webp`;
          await upsert(
            `INSERT INTO media_assets (id,uploaded_by_merchant_user_id,owner_type,owner_id,usage_type,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status)
             VALUES ($1,$2,'merchant',$2,$3,$4,$5,'image/webp',$6,$7,$8,'local',$5,$9,'uploaded')
             ON CONFLICT (id) DO UPDATE SET uploaded_by_merchant_user_id=EXCLUDED.uploaded_by_merchant_user_id,owner_type=EXCLUDED.owner_type,owner_id=EXCLUDED.owner_id,usage_type=EXCLUDED.usage_type,original_filename=EXCLUDED.original_filename,sanitized_filename=EXCLUDED.sanitized_filename,mime_type=EXCLUDED.mime_type,file_size_bytes=EXCLUDED.file_size_bytes,width=EXCLUDED.width,height=EXCLUDED.height,storage_provider=EXCLUDED.storage_provider,storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status=EXCLUDED.status`,
            [entry.id, SHOWCASE_OWNER_ID, entry.usage, basename(entry.path), filename, Number(meta.bytes), width, height, `/uploads/${filename}`],
          );
        }
        await upsert(
          `INSERT INTO stores (id,name_ar,normalized_name,logo_image_id,cover_image_id,category_id,description,city_id,area_id,address,phone,whatsapp,status,is_featured)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active',$13)
           ON CONFLICT (id) DO UPDATE SET name_ar=EXCLUDED.name_ar,normalized_name=EXCLUDED.normalized_name,logo_image_id=EXCLUDED.logo_image_id,cover_image_id=EXCLUDED.cover_image_id,category_id=EXCLUDED.category_id,description=EXCLUDED.description,city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,phone=EXCLUDED.phone,whatsapp=EXCLUDED.whatsapp,status=EXCLUDED.status,is_featured=EXCLUDED.is_featured`,
          [store.id, store.nameAr, store.nameAr, store.logoMediaId, store.coverMediaId, store.categoryId, store.description, sharedReferences.cityId, store.areaId, store.address, store.phone, store.whatsapp, store.isFeatured],
        );
        await upsert(
          `INSERT INTO merchant_user_stores (id,merchant_user_id,store_id,role,status)
           VALUES ($1,$2,$3,'owner','active')
           ON CONFLICT (merchant_user_id,store_id) DO UPDATE SET role=EXCLUDED.role,status=EXCLUDED.status`,
          [store.merchantStoreId, SHOWCASE_OWNER_ID, store.id],
        );
        await upsert(
          `INSERT INTO branches (id,store_id,name,city_id,area_id,address,phone,whatsapp,status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active')
           ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,name=EXCLUDED.name,city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,phone=EXCLUDED.phone,whatsapp=EXCLUDED.whatsapp,status=EXCLUDED.status`,
          [store.branchId, store.id, `${store.nameAr} - الفرع الرئيسي`, sharedReferences.cityId, store.areaId, store.address, store.phone, store.whatsapp],
        );
        for (const offer of store.offers) {
          const discount = Math.round((1 - offer.priceAfter / offer.priceBefore) * 100);
          await upsert(
            `INSERT INTO deals (id,store_id,branch_id,scope,created_by_merchant_user_id,title,description,category_id,area_id,discount_type,discount_value,display_discount_label,price_before,price_after,start_date,end_date,status,is_featured)
             VALUES ($1,$2,$3,'branch',$4,$5,$6,$7,$8,'percentage',$9,$10,$11,$12,$13,$14,'active',false)
             ON CONFLICT (id) DO UPDATE SET store_id=EXCLUDED.store_id,branch_id=EXCLUDED.branch_id,scope=EXCLUDED.scope,created_by_merchant_user_id=EXCLUDED.created_by_merchant_user_id,title=EXCLUDED.title,description=EXCLUDED.description,category_id=EXCLUDED.category_id,area_id=EXCLUDED.area_id,discount_type=EXCLUDED.discount_type,discount_value=EXCLUDED.discount_value,display_discount_label=EXCLUDED.display_discount_label,price_before=EXCLUDED.price_before,price_after=EXCLUDED.price_after,start_date=EXCLUDED.start_date,end_date=EXCLUDED.end_date,status=EXCLUDED.status,is_featured=EXCLUDED.is_featured`,
            [offer.id, store.id, store.branchId, SHOWCASE_OWNER_ID, offer.title, offer.description, store.categoryId, store.areaId, discount, `${discount}%`, offer.priceBefore, offer.priceAfter, dates.startDate, dates.endDateFor(offer.endsOffsetDays)],
          );
          const meta = manifest[offer.imagePath];
          const [width, height] = dimensions(meta);
          const filename = `showcase-${offer.mediaId}.webp`;
          await upsert(
            `INSERT INTO deal_images (id,deal_id,media_asset_id,uploaded_by_merchant_user_id,original_filename,sanitized_filename,mime_type,file_size_bytes,width,height,storage_provider,storage_key,image_url,status)
             VALUES ($1,$2,$3,$4,$5,$6,'image/webp',$7,$8,$9,'local',$6,$10,'uploaded')
             ON CONFLICT (id) DO UPDATE SET deal_id=EXCLUDED.deal_id,media_asset_id=EXCLUDED.media_asset_id,uploaded_by_merchant_user_id=EXCLUDED.uploaded_by_merchant_user_id,original_filename=EXCLUDED.original_filename,sanitized_filename=EXCLUDED.sanitized_filename,mime_type=EXCLUDED.mime_type,file_size_bytes=EXCLUDED.file_size_bytes,width=EXCLUDED.width,height=EXCLUDED.height,storage_provider=EXCLUDED.storage_provider,storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status=EXCLUDED.status`,
            [offer.imageId, offer.id, offer.mediaId, SHOWCASE_OWNER_ID, basename(offer.imagePath), filename, Number(meta.bytes), width, height, `/uploads/${filename}`],
          );
        }
      }
      await client.query('COMMIT');
      console.info(`Showcase load complete: created=${summary.created} updated=${summary.updated} failed=0.`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
