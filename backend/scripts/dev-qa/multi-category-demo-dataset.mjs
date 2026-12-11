import pg from 'pg';

import {
  assertDevQaDatabaseSafety,
  describeDevQaTarget,
} from './dev-qa-database-safety.mjs';

const FIXTURE_PREFIX = '00000000-0000-4000-9842-';
const id = (value) => `${FIXTURE_PREFIX}${String(value).padStart(12, '0')}`;
const execute = process.argv.includes('--execute');
const cleanup = process.argv.includes('--cleanup');

const stores = [
  {
    key: 'taste-house',
    nameAr: 'QA بيت المذاق',
    categoryNames: ['مطاعم'],
    areaNames: ['بن عاشور'],
    address: 'شارع بن عاشور الرئيسي، طرابلس',
    branches: [
      { name: 'الفرع الرئيسي — بن عاشور', areaNames: ['بن عاشور'], address: 'شارع بن عاشور الرئيسي، طرابلس' },
      { name: 'فرع حي الأندلس', areaNames: ['حي الأندلس'], address: 'شارع الجرابة، حي الأندلس، طرابلس' },
    ],
  },
  {
    key: 'elegance',
    nameAr: 'QA أناقة',
    categoryNames: ['ملابس', 'ملابس وأناقة'],
    areaNames: ['حي الأندلس'],
    address: 'شارع قرطبة، حي الأندلس، طرابلس',
  },
  {
    key: 'healing',
    nameAr: 'QA الشفاء',
    categoryNames: ['صيدليات', 'صحة وصيدليات'],
    areaNames: ['أبو سليم', 'أبوسليم'],
    address: 'طريق المطار، أبوسليم، طرابلس',
  },
  {
    key: 'tech',
    nameAr: 'QA تك',
    categoryNames: ['إلكترونيات'],
    areaNames: ['قرقارش'],
    address: 'شارع قرقارش التجاري، طرابلس',
    branches: [
      { name: 'الفرع الرئيسي — قرقارش', areaNames: ['قرقارش'], address: 'شارع قرقارش التجاري، طرابلس' },
      { name: 'فرع السراج', areaNames: ['السراج'], address: 'الطريق الدائري، السراج، طرابلس' },
    ],
  },
  {
    key: 'market',
    nameAr: 'QA ماركت',
    categoryNames: ['مواد غذائية', 'تسوق يومي'],
    areaNames: ['عين زارة'],
    address: 'طريق عين زارة الرئيسي، طرابلس',
    status: 'suspended',
  },
  {
    key: 'perfume',
    nameAr: 'QA عطر',
    categoryNames: ['عطور', 'جمال وعناية'],
    areaNames: ['زاوية الدهماني'],
    address: 'شارع الجمهورية، زاوية الدهماني، طرابلس',
  },
  {
    key: 'step',
    nameAr: 'QA خطوة',
    categoryNames: ['أحذية', 'ملابس وأناقة'],
    areaNames: ['سوق الجمعة'],
    address: 'طريق سوق الجمعة، طرابلس',
  },
  {
    key: 'sweet',
    nameAr: 'QA حلو',
    categoryNames: ['حلويات', 'حلويات ومخابز'],
    areaNames: ['الفرناج', 'الهضبة'],
    address: 'شارع الخدمات، الهضبة، طرابلس',
    branches: [
      { name: 'الفرع الرئيسي — الهضبة', areaNames: ['الفرناج', 'الهضبة'], address: 'شارع الخدمات، الهضبة، طرابلس' },
      { name: 'فرع النوفليين', areaNames: ['النوفليين'], address: 'شارع النوفليين، طرابلس' },
    ],
  },
  {
    key: 'vision',
    nameAr: 'QA نظر',
    categoryNames: ['بصريات', 'صحة وصيدليات'],
    areaNames: ['السراج'],
    address: 'شارع الجامعات، السراج، طرابلس',
  },
];

const offers = [
  { store: 0, title: 'وجبة عائلية من بيت المذاق بخصم خاص', discount: 25, scope: 'store' },
  { store: 0, title: 'عرض الغداء السريع', discount: 15, branch: 1 },
  { store: 1, title: 'تشكيلة الموسم الجديدة', discount: 30, scope: 'store' },
  { store: 1, title: 'أناقة اليوم — عرض ينتهي قريبًا', discount: 20, scope: 'store', timing: 'expiring' },
  { store: 2, title: 'خصم على مستلزمات العناية اليومية', discount: 12, scope: 'store' },
  { store: 2, title: 'عرض الفيتامينات المختارة', discount: 18, scope: 'store' },
  { store: 3, title: 'خصم الإلكترونيات الذكية والملحقات المختارة لفترة محدودة', discount: 35, branch: 0 },
  { store: 3, title: 'عرض ملحقات الهاتف', discount: 22, branch: 1 },
  { store: 3, title: 'عرض تقني قادم', discount: 28, scope: 'store', timing: 'future' },
  { store: 4, title: 'عرض التسوق الأسبوعي', discount: 10, scope: 'store' },
  { store: 5, title: 'عطر مختار بسعر خاص', discount: 40, scope: 'store' },
  { store: 5, title: 'باقة العطور الراقية', discount: 17, scope: 'store' },
  { store: 5, title: 'عرض العطر المتوقف مؤقتًا', discount: 20, scope: 'store', status: 'paused' },
  { store: 6, title: 'خطوتك الجديدة بخصم مميز', discount: 32, scope: 'store' },
  { store: 6, title: 'عرض أحذية منتهي', discount: 15, scope: 'store', timing: 'expired', status: 'expired' },
  { store: 7, title: 'صندوق حلويات للعائلة', discount: 24, branch: 1 },
  { store: 8, title: 'عرض نظارات بانتظار المراجعة', discount: 26, scope: 'store', status: 'pending_review' },
];

const fixtureStoreIds = stores.map((_, index) => id(101 + index));
const branchCount = stores.reduce((total, store) => total + (store.branches?.length ?? 1), 0);
const fixtureBranchIds = Array.from({ length: branchCount }, (_, index) => id(201 + index));
const fixtureDealIds = offers.map((_, index) => id(301 + index));
const fixtureDealImageIds = offers.map((_, index) => id(401 + index));

function dateOnly(offsetDays) {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(today + offsetDays * 86400000).toISOString().slice(0, 10);
}

function resolveNamed(records, candidates, kind) {
  const match = candidates
    .map((name) => records.find((record) => record.name_ar === name))
    .find(Boolean);
  if (!match) {
    throw new Error(`Missing active ${kind}: ${candidates.join(' / ')}`);
  }
  return match;
}

async function loadReferences(client) {
  const cityResult = await client.query(
    "SELECT id,name_ar FROM cities WHERE name_ar = 'طرابلس' AND status = 'active' ORDER BY id LIMIT 1",
  );
  if (cityResult.rowCount !== 1) throw new Error('Active Tripoli city reference is missing');
  const categoryResult = await client.query(
    "SELECT id,name_ar FROM categories WHERE status = 'active' ORDER BY sort_order,name_ar",
  );
  const areaResult = await client.query(
    "SELECT id,name_ar FROM areas WHERE city_id = $1 AND status = 'active' ORDER BY name_ar",
    [cityResult.rows[0].id],
  );
  const mediaResult = await client.query(
    `SELECT id,owner_type,usage_type,original_filename,sanitized_filename,mime_type,
            file_size_bytes,width,height,storage_provider,storage_key,image_url,status
       FROM media_assets
      WHERE status IN ('uploaded','approved')
        AND owner_type = 'dev_qa'
        AND usage_type IN ('store_logo','store_cover','deal_image','offer_image')
      ORDER BY created_at,id`,
  );
  const media = {
    logos: mediaResult.rows.filter((item) => item.usage_type === 'store_logo'),
    covers: mediaResult.rows.filter((item) => item.usage_type === 'store_cover'),
    offers: mediaResult.rows.filter((item) => ['deal_image', 'offer_image'].includes(item.usage_type)),
  };
  if (!media.logos.length || !media.covers.length || !media.offers.length) {
    throw new Error('Existing local QA media is insufficient for store/logo/offer reuse');
  }
  return {
    city: cityResult.rows[0],
    categories: categoryResult.rows,
    areas: areaResult.rows,
    media,
  };
}

function materialize(references) {
  let branchIndex = 0;
  const resolvedStores = stores.map((store, storeIndex) => {
    const category = resolveNamed(references.categories, store.categoryNames, 'category');
    const area = resolveNamed(references.areas, store.areaNames, 'area');
    const branchDefinitions = store.branches ?? [
      { name: 'الفرع الرئيسي', areaNames: store.areaNames, address: store.address },
    ];
    const branches = branchDefinitions.map((branch) => {
      const branchArea = resolveNamed(references.areas, branch.areaNames, 'branch area');
      return {
        id: fixtureBranchIds[branchIndex++],
        name: `${store.nameAr} — ${branch.name}`,
        area: branchArea,
        address: branch.address,
      };
    });
    return {
      ...store,
      id: fixtureStoreIds[storeIndex],
      category,
      area,
      branches,
      status: store.status ?? 'active',
      logo: references.media.logos[storeIndex % references.media.logos.length],
      cover: references.media.covers[storeIndex % references.media.covers.length],
    };
  });
  const resolvedOffers = offers.map((offer, offerIndex) => {
    const store = resolvedStores[offer.store];
    const branch = Number.isInteger(offer.branch) ? store.branches[offer.branch] : null;
    const timing = offer.timing ?? 'current';
    return {
      ...offer,
      id: fixtureDealIds[offerIndex],
      imageId: fixtureDealImageIds[offerIndex],
      store,
      branch,
      scope: branch ? 'branch' : 'store',
      status: offer.status ?? 'active',
      startDate: timing === 'future' ? dateOnly(5) : timing === 'expired' ? dateOnly(-30) : dateOnly(-5),
      endDate: timing === 'expired' ? dateOnly(-1) : timing === 'expiring' ? dateOnly(1) : dateOnly(30),
      media: references.media.offers[offerIndex % references.media.offers.length],
    };
  });
  return { stores: resolvedStores, offers: resolvedOffers };
}

async function assertFixtureOwnership(client) {
  const storeResult = await client.query('SELECT id,name_ar FROM stores WHERE id = ANY($1::uuid[])', [
    fixtureStoreIds,
  ]);
  const branchResult = await client.query('SELECT id,name FROM branches WHERE id = ANY($1::uuid[])', [
    fixtureBranchIds,
  ]);
  const dealResult = await client.query('SELECT id,title,store_id FROM deals WHERE id = ANY($1::uuid[])', [
    fixtureDealIds,
  ]);
  const imageResult = await client.query('SELECT id,deal_id FROM deal_images WHERE id = ANY($1::uuid[])', [
    fixtureDealImageIds,
  ]);
  const expectedStores = new Map(stores.map((store, index) => [fixtureStoreIds[index], store.nameAr]));
  const expectedBranches = new Map();
  let branchIndex = 0;
  for (const store of stores) {
    const definitions = store.branches ?? [
      { name: 'الفرع الرئيسي', areaNames: store.areaNames, address: store.address },
    ];
    for (const branch of definitions) {
      expectedBranches.set(fixtureBranchIds[branchIndex++], `${store.nameAr} — ${branch.name}`);
    }
  }
  const expectedDeals = new Map(
    offers.map((offer, index) => [fixtureDealIds[index], { title: offer.title, storeId: fixtureStoreIds[offer.store] }]),
  );
  const expectedImages = new Map(fixtureDealImageIds.map((imageId, index) => [imageId, fixtureDealIds[index]]));
  const unsafeStore = storeResult.rows.find((row) => expectedStores.get(row.id) !== row.name_ar);
  const unsafeBranch = branchResult.rows.find((row) => expectedBranches.get(row.id) !== row.name);
  const unsafeDeal = dealResult.rows.find((row) => {
    const expected = expectedDeals.get(row.id);
    return expected?.title !== row.title || expected?.storeId !== row.store_id;
  });
  const unsafeImage = imageResult.rows.find((row) => expectedImages.get(row.id) !== row.deal_id);
  if (unsafeStore || unsafeBranch || unsafeDeal || unsafeImage) {
    throw new Error('A deterministic fixture ID is already owned by unrelated data');
  }
  return {
    stores: new Set(storeResult.rows.map((row) => row.id)),
    branches: new Set(branchResult.rows.map((row) => row.id)),
    deals: new Set(dealResult.rows.map((row) => row.id)),
    images: new Set(imageResult.rows.map((row) => row.id)),
  };
}

async function snapshotProtectedStore(client) {
  const result = await client.query(
    `SELECT id,name_ar,status,category_id,city_id,area_id,address,updated_at
       FROM stores
      WHERE name_ar LIKE '%القمر المضيء%'
      ORDER BY id`,
  );
  return JSON.stringify(result.rows);
}

async function applyFixture(client, fixture, existing) {
  const beforeProtected = await snapshotProtectedStore(client);
  await client.query('BEGIN');
  try {
    for (const store of fixture.stores) {
      await client.query(
        `INSERT INTO stores
           (id,name_ar,normalized_name,logo_image_id,cover_image_id,category_id,description,
            city_id,area_id,address,latitude,longitude,status,is_featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NULL,NULL,$11,false)
         ON CONFLICT (id) DO UPDATE SET
           name_ar=EXCLUDED.name_ar,normalized_name=EXCLUDED.normalized_name,
           logo_image_id=EXCLUDED.logo_image_id,cover_image_id=EXCLUDED.cover_image_id,
           category_id=EXCLUDED.category_id,description=EXCLUDED.description,
           city_id=EXCLUDED.city_id,area_id=EXCLUDED.area_id,address=EXCLUDED.address,
           latitude=NULL,longitude=NULL,status=EXCLUDED.status,is_featured=false`,
        [
          store.id,
          store.nameAr,
          `qa-multi-category-${store.key}`,
          store.logo.id,
          store.cover.id,
          store.category.id,
          `متجر تجريبي QA قابل للإزالة لاختبار فئة ${store.category.name_ar}.`,
          fixture.city.id,
          store.area.id,
          store.address,
          store.status,
        ],
      );
      for (const branch of store.branches) {
        await client.query(
          `INSERT INTO branches
             (id,store_id,name,city_id,area_id,address,latitude,longitude,status)
           VALUES ($1,$2,$3,$4,$5,$6,NULL,NULL,'active')
           ON CONFLICT (id) DO UPDATE SET
             store_id=EXCLUDED.store_id,name=EXCLUDED.name,city_id=EXCLUDED.city_id,
             area_id=EXCLUDED.area_id,address=EXCLUDED.address,latitude=NULL,
             longitude=NULL,status='active'`,
          [branch.id, store.id, branch.name, fixture.city.id, branch.area.id, branch.address],
        );
      }
    }
    for (const offer of fixture.offers) {
      const priceBefore = 100 + offer.store.id.charCodeAt(offer.store.id.length - 1) * 2;
      const priceAfter = Math.round(priceBefore * (100 - offer.discount)) / 100;
      await client.query(
        `INSERT INTO deals
           (id,store_id,branch_id,scope,title,description,category_id,area_id,
            discount_type,discount_value,display_discount_label,price_before,price_after,
            start_date,end_date,status,pause_reason,paused_at,is_featured,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'percentage',$9,$10,$11,$12,$13,$14,$15,$16,$17,false,NOW(),NOW())
         ON CONFLICT (id) DO UPDATE SET
           store_id=EXCLUDED.store_id,branch_id=EXCLUDED.branch_id,scope=EXCLUDED.scope,
           title=EXCLUDED.title,description=EXCLUDED.description,category_id=EXCLUDED.category_id,
           area_id=EXCLUDED.area_id,discount_type=EXCLUDED.discount_type,
           discount_value=EXCLUDED.discount_value,display_discount_label=EXCLUDED.display_discount_label,
           price_before=EXCLUDED.price_before,price_after=EXCLUDED.price_after,
           start_date=EXCLUDED.start_date,end_date=EXCLUDED.end_date,status=EXCLUDED.status,
           pause_reason=EXCLUDED.pause_reason,paused_at=EXCLUDED.paused_at,is_featured=false,
           updated_at=NOW()`,
        [
          offer.id,
          offer.store.id,
          offer.branch?.id ?? null,
          offer.scope,
          offer.title,
          `عرض QA تجريبي قابل للإزالة من ${offer.store.nameAr}.`,
          offer.store.category.id,
          (offer.branch?.area ?? offer.store.area).id,
          offer.discount,
          `${offer.discount}%`,
          priceBefore,
          priceAfter,
          offer.startDate,
          offer.endDate,
          offer.status,
          offer.status === 'paused' ? 'PAUSED_BY_STORE' : null,
          offer.status === 'paused' ? new Date() : null,
        ],
      );
      const media = offer.media;
      await client.query(
        `INSERT INTO deal_images
           (id,deal_id,media_asset_id,original_filename,sanitized_filename,mime_type,
            file_size_bytes,width,height,storage_provider,storage_key,image_url,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'uploaded')
         ON CONFLICT (id) DO UPDATE SET
           deal_id=EXCLUDED.deal_id,media_asset_id=EXCLUDED.media_asset_id,
           original_filename=EXCLUDED.original_filename,sanitized_filename=EXCLUDED.sanitized_filename,
           mime_type=EXCLUDED.mime_type,file_size_bytes=EXCLUDED.file_size_bytes,
           width=EXCLUDED.width,height=EXCLUDED.height,storage_provider=EXCLUDED.storage_provider,
           storage_key=EXCLUDED.storage_key,image_url=EXCLUDED.image_url,status='uploaded'`,
        [
          offer.imageId,
          offer.id,
          media.id,
          media.original_filename,
          media.sanitized_filename,
          media.mime_type,
          media.file_size_bytes,
          media.width,
          media.height,
          media.storage_provider,
          media.storage_key,
          media.image_url,
        ],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
  const afterProtected = await snapshotProtectedStore(client);
  if (afterProtected !== beforeProtected) {
    throw new Error('Protected القمر المضيء store snapshot changed unexpectedly');
  }
  console.info(
    `QA demo apply: created stores=${stores.length - existing.stores.size}, branches=${branchCount - existing.branches.size}, offers=${offers.length - existing.deals.size}, images=${offers.length - existing.images.size}; reused stores=${existing.stores.size}, branches=${existing.branches.size}, offers=${existing.deals.size}, images=${existing.images.size}; skipped=0.`,
  );
}

async function removeFixture(client) {
  const beforeProtected = await snapshotProtectedStore(client);
  await assertFixtureOwnership(client);
  await client.query('BEGIN');
  try {
    const images = await client.query(
      'DELETE FROM deal_images WHERE id = ANY($1::uuid[]) AND deal_id = ANY($2::uuid[])',
      [fixtureDealImageIds, fixtureDealIds],
    );
    const deals = await client.query('DELETE FROM deals WHERE id = ANY($1::uuid[])', [fixtureDealIds]);
    const branches = await client.query('DELETE FROM branches WHERE id = ANY($1::uuid[])', [fixtureBranchIds]);
    const removedStores = await client.query('DELETE FROM stores WHERE id = ANY($1::uuid[])', [fixtureStoreIds]);
    await client.query('COMMIT');
    console.info(
      `QA demo cleanup: removed stores=${removedStores.rowCount}, branches=${branches.rowCount}, offers=${deals.rowCount}, images=${images.rowCount}.`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
  const afterProtected = await snapshotProtectedStore(client);
  if (afterProtected !== beforeProtected) {
    throw new Error('Protected القمر المضيء store snapshot changed unexpectedly');
  }
}

function printPlan(fixture) {
  for (const store of fixture.stores) {
    const requestedCategory = store.categoryNames[0];
    const requestedArea = store.areaNames[0];
    console.info(
      `${store.nameAr}: id=${store.id} category=${store.category.name_ar}${store.category.name_ar === requestedCategory ? '' : ` (substitutes ${requestedCategory})`} area=${store.area.name_ar}${store.area.name_ar === requestedArea ? '' : ` (substitutes ${requestedArea})`} status=${store.status} branches=${store.branches.length}`,
    );
  }
  const statusCounts = fixture.offers.reduce((counts, offer) => {
    const key = offer.status === 'active' && offer.startDate > dateOnly(0) ? 'future' : offer.status;
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
  console.info(`Offers=${fixture.offers.length} statuses=${JSON.stringify(statusCounts)} deterministicPrefix=${FIXTURE_PREFIX}`);
}

async function main() {
  const target = assertDevQaDatabaseSafety({
    databaseUrl: process.env.DATABASE_URL,
    enabled: process.env.AFFARIO_ALLOW_DEV_QA_DATA,
    nodeEnv: process.env.NODE_ENV,
    appEnv: process.env.APP_ENV,
    environment: process.env.DEPLOYMENT_ENV,
  });
  console.info(
    `Multi-category QA demo: ${describeDevQaTarget(target)} action=${cleanup ? 'cleanup' : 'create'} mode=${execute ? 'execute' : 'dry-run'}`,
  );
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const existing = await assertFixtureOwnership(client);
    if (cleanup) {
      if (!execute) {
        console.info('Dry run complete. Pass --cleanup --execute to remove only deterministic QA demo records.');
        return;
      }
      await removeFixture(client);
      return;
    }
    const references = await loadReferences(client);
    const fixture = { ...materialize(references), city: references.city };
    printPlan(fixture);
    if (!execute) {
      console.info('Dry run complete. Pass --execute to upsert only deterministic QA demo records.');
      return;
    }
    await applyFixture(client, fixture, existing);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
