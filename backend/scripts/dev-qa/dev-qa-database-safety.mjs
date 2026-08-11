const unsafePattern = /(?:production|staging|prod|live|primary|main|real)/i;
const localNamePattern = /(?:^|[_-])(dev|local|qa)(?:[_-]|$)/i;
const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
const explicitlyAllowedLocalDatabases = new Set(['affario_db']);

function refusal(reason) {
  return new Error(`Refusing dev-QA database access: ${reason}.`);
}

export function assertDevQaDatabaseSafety({ databaseUrl, enabled, nodeEnv, appEnv, environment } = {}) {
  if (!['true', '1'].includes(String(enabled ?? '').toLowerCase())) {
    throw refusal('AFFARIO_ALLOW_DEV_QA_DATA must be true');
  }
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
  if (!databaseName || databaseName.includes('/')) throw refusal('DATABASE_URL must include one database name');
  const deploymentEnvironment = [nodeEnv, appEnv, environment]
    .filter((value) => value?.trim())
    .join(', ');
  if (unsafePattern.test(deploymentEnvironment)) throw refusal(`unsafe deployment environment ${deploymentEnvironment}`);
  if (!localHosts.has(parsed.hostname)) throw refusal(`database host ${parsed.hostname} is not local`);
  if (
    unsafePattern.test(databaseName) ||
    (!localNamePattern.test(databaseName) &&
      !explicitlyAllowedLocalDatabases.has(databaseName.toLowerCase()))
  ) {
    throw refusal(`database ${databaseName} is not explicitly local/dev-QA`);
  }
  return { host: parsed.hostname, port: parsed.port || '5432', databaseName, environment: deploymentEnvironment || 'development' };
}

export function describeDevQaTarget(target) {
  return `host=${target.host} port=${target.port} database=${target.databaseName} environment=${target.environment}`;
}
