const unsafeEnvironmentPattern = /\b(production|staging|prod|live)\b/i;
const unsafeDatabasePattern = /(?:production|staging|prod|live|primary|main|real)/i;
const requiredDatabasePattern = /(?:_showcase|_demo)/i;
const unsafeHostPattern = /(?:production|staging|prod|live|primary|main|real)/i;

function refusal(reason) {
  return new Error(`Refusing Showcase database access: ${reason}.`);
}

export function parseShowcaseDatabaseTarget(databaseUrl) {
  if (!databaseUrl) throw refusal('DATABASE_URL is required');
  let parsed;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw refusal('DATABASE_URL must be a valid PostgreSQL URL');
  }
  if (!['postgresql:', 'postgres:'].includes(parsed.protocol)) {
    throw refusal('DATABASE_URL must use the PostgreSQL protocol');
  }
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!parsed.hostname || !databaseName || databaseName.includes('/')) {
    throw refusal('DATABASE_URL must include one database name and host');
  }
  const target = { databaseName, host: parsed.hostname };
  Object.defineProperty(target, 'port', { value: parsed.port || '5432', enumerable: false });
  return target;
}

export function assertShowcaseDatabaseSafety({
  databaseUrl,
  showcaseEnabled,
  nodeEnv,
  appEnv,
  environment,
} = {}) {
  if (!['true', '1'].includes(String(showcaseEnabled ?? '').toLowerCase())) {
    throw refusal('AFFARIO_ALLOW_SHOWCASE_DATA (previously AFFARIO_SHOWCASE_DATABASE) must be true');
  }
  const target = parseShowcaseDatabaseTarget(databaseUrl);
  const deploymentEnvironment = [nodeEnv, appEnv, environment]
    .filter((value) => value?.trim())
    .join(', ');
  if (unsafeEnvironmentPattern.test(deploymentEnvironment)) {
    throw refusal(`unsafe deployment environment ${deploymentEnvironment}`);
  }
  if (unsafeHostPattern.test(target.host)) throw refusal(`unsafe database host ${target.host}`);
  if (unsafeDatabasePattern.test(target.databaseName) || !requiredDatabasePattern.test(target.databaseName)) {
    throw refusal(`unsafe database ${target.databaseName}`);
  }
  return { ...target, environment: deploymentEnvironment || 'development' };
}

export function describeShowcaseDatabaseTarget(target) {
  return `host=${target.host} port=${target.port} database=${target.databaseName} environment=${target.environment}`;
}

/** Environment is deliberately process-only: a caller must opt in explicitly. */
export async function loadShowcaseEnvironment(_root, processEnvironment = process.env) {
  return { ...processEnvironment };
}
