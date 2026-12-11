#!/usr/bin/env node

/**
 * Read-only development audit for public discovery facets. Start the local API
 * first, then run `node scripts/dev-qa/audit-discovery-consistency.mjs` from
 * backend. The script never connects to or mutates the database directly.
 */
const baseUrl = (process.env.AFFARIO_PUBLIC_API_URL ?? 'http://127.0.0.1:3000')
  .replace(/\/$/, '');
const representativeQueries = [
  '',
  'قهوة',
  'مطاعم',
  'برجر',
  'بيتزا',
  'هاتف',
  'إلكترونيات',
  'رياضة',
];
const limit = 100;

async function request(path, parameters = {}) {
  const url = new URL(`${baseUrl}${path}`);
  for (const [key, value] of Object.entries(parameters)) {
    if (value != null && value !== '') url.searchParams.set(key, String(value));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const payload = await response.json();
  return payload.data;
}

function contextLabel(context) {
  return Object.entries(context)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${value}`)
    .join(' ') || 'unfiltered';
}

async function auditResultType(path, context, kind) {
  const result = await request(path, { ...context, page: 1, limit });
  const contradictions = [];
  for (const facet of result.facets.categories.filter((item) => item.count > 0)) {
    const selected = await request(path, {
      ...context,
      categoryId: facet.id,
      page: 1,
      limit: 1,
    });
    if (selected.pagination.total === 0) {
      contradictions.push({
        surface: kind,
        dimension: 'category',
        context,
        facetId: facet.id,
        facetName: facet.name,
        facetCount: facet.count,
        actualTotal: selected.pagination.total,
      });
    }
  }
  for (const facet of result.facets.areas.filter((item) => item.count > 0)) {
    const selected = await request(path, {
      ...context,
      areaId: facet.id,
      page: 1,
      limit: 1,
    });
    if (selected.pagination.total === 0) {
      contradictions.push({
        surface: kind,
        dimension: 'area',
        context,
        facetId: facet.id,
        facetName: facet.name,
        facetCount: facet.count,
        actualTotal: selected.pagination.total,
      });
    }
  }
  return { checked: 1, contradictions };
}

const locations = await request('/public/locations');
const areas = locations.cities
  .flatMap((city) => city.areas.map((area) => ({ cityId: city.id, areaId: area.id })))
  .slice(0, 6);
const contexts = [
  ...representativeQueries.map((q) => ({ q })),
  ...areas.flatMap((location) => representativeQueries.slice(0, 4).map((q) => ({ ...location, q }))),
].slice(0, 32);

const contradictions = [];
let checks = 0;
for (const context of contexts) {
  for (const [path, kind] of [
    ['/public/offers', 'Offers'],
    ['/public/stores', 'Stores'],
  ]) {
    const audited = await auditResultType(path, context, kind);
    checks += audited.checked;
    contradictions.push(...audited.contradictions);
  }
}

console.log(`DISCOVERY AUDIT contexts=${contexts.length} resultChecks=${checks}`);
if (!contradictions.length) {
  console.log('DISCOVERY AUDIT PASSED: no positive facet produced a zero-total selected result.');
} else {
  for (const contradiction of contradictions) {
    console.log(
      `CONTRADICTION: surface=${contradiction.surface} dimension=${contradiction.dimension} ` +
        `${contextLabel(contradiction.context)} facet=${contradiction.facetName} ` +
        `facetCount=${contradiction.facetCount} actualTotal=${contradiction.actualTotal}`,
    );
  }
  process.exitCode = 1;
}
