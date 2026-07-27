import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const unsafeEnvironmentPattern = /\b(production|staging|prod|live)\b/i;
const unsafeDatabasePattern = /(production|staging|prod|live)/i;
const requiredDatabasePattern = /(?:_showcase|_demo)/i;

function refusal(reason) {
  return new Error(`Refusing Showcase database access: ${reason}.`);
}

export function parseShowcaseDatabaseTarget(databaseUrl) {
  if (!databaseUrl) {
    throw refusal('DATABASE_URL is required');
  }

  let parsed;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw refusal('DATABASE_URL must be a valid PostgreSQL URL');
  }
  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw refusal('DATABASE_URL must use the PostgreSQL protocol');
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  } catch {
    throw refusal('DATABASE_URL must include a valid database name');
  }
  if (!parsed.hostname || !databaseName) {
    throw refusal('DATABASE_URL must include a database name');
  }
  return { databaseName, host: parsed.hostname };
}

export function assertShowcaseDatabaseSafety({
  databaseUrl,
  showcaseEnabled,
  nodeEnv,
  appEnv,
  environment,
} = {}) {
  if (!['true', '1'].includes(String(showcaseEnabled ?? '').toLowerCase())) {
    throw refusal('AFFARIO_SHOWCASE_DATABASE must be true or 1');
  }

  const target = parseShowcaseDatabaseTarget(databaseUrl);
  const deploymentEnvironment = [nodeEnv, appEnv, environment]
    .filter((value) => value?.trim())
    .join(', ');
  if (unsafeEnvironmentPattern.test(deploymentEnvironment)) {
    throw refusal(`unsafe deployment environment ${deploymentEnvironment}`);
  }

  const normalizedDatabaseName = target.databaseName.toLowerCase();
  if (
    unsafeDatabasePattern.test(normalizedDatabaseName) ||
    !requiredDatabasePattern.test(normalizedDatabaseName)
  ) {
    throw refusal(`unsafe database ${target.databaseName}`);
  }

  return { ...target, environment: deploymentEnvironment || 'development' };
}

export function describeShowcaseDatabaseTarget(target) {
  return `database=${target.databaseName} host=${target.host} environment=${target.environment}`;
}

function parseEnvironmentFile(contents) {
  return Object.fromEntries(
    contents
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const separator = line.indexOf('=');
        if (separator < 1) return null;
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
        return [key, value];
      })
      .filter(Boolean),
  );
}

export async function loadShowcaseEnvironment(root, processEnvironment = process.env) {
  const files = ['backend/.env', 'backend/.env.showcase'];
  const fileEnvironment = {};
  for (const file of files) {
    const contents = await readFile(join(root, file), 'utf8').catch(() => '');
    Object.assign(fileEnvironment, parseEnvironmentFile(contents));
  }
  return { ...fileEnvironment, ...processEnvironment };
}
