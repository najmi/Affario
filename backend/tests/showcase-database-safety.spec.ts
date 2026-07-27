import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(__dirname, '..');
const guardPath = resolve(root, 'scripts/showcase/showcase-database-safety.mjs');
const guardModuleUrl = pathToFileURL(guardPath).href;
const safeUrl = 'postgresql://user:password@localhost:5432/affario_showcase?schema=public';

function evaluate(input: Record<string, string | undefined>) {
  const source = `import { assertShowcaseDatabaseSafety } from ${JSON.stringify(guardModuleUrl)};
try { console.log(JSON.stringify(assertShowcaseDatabaseSafety(${JSON.stringify(input)}))); }
catch (error) { console.error(error.message); process.exitCode = 1; }`;
  try {
    return {
      status: 0,
      output: execFileSync(process.execPath, ['--input-type=module', '--eval', source], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim(),
    };
  } catch (error: unknown) {
    const processError = error as { stderr?: string };
    return { status: 1, output: processError.stderr?.trim() ?? '' };
  }
}

function guarded(databaseUrl: string | undefined, overrides: Record<string, string | undefined> = {}) {
  return evaluate({
    databaseUrl,
    showcaseEnabled: 'true',
    nodeEnv: 'development',
    ...overrides,
  });
}

describe('Showcase database safety guard', () => {
  it.each([undefined, 'false', '0', '', 'enabled'])('rejects unsafe showcase flag %p', (showcaseEnabled) => {
    const result = guarded(safeUrl, { showcaseEnabled });
    expect(result.status).toBe(1);
    expect(result.output).toContain('AFFARIO_SHOWCASE_DATABASE');
  });

  it('accepts true and 1 flags for approved showcase names', () => {
    for (const databaseName of ['affario_showcase', 'affario_demo', 'affario_local_showcase']) {
      const result = guarded(`postgresql://user:password@localhost:5432/${databaseName}`, {
        showcaseEnabled: databaseName === 'affario_demo' ? '1' : 'true',
      });
      expect(result.status).toBe(0);
      expect(JSON.parse(result.output)).toEqual({
        databaseName,
        host: 'localhost',
        environment: 'development',
      });
    }
  });

  it.each([
    undefined,
    'not-a-url',
    'mysql://user:password@localhost:3306/affario_showcase',
    'postgresql://user:password@localhost:5432/affario_db',
    'postgresql://user:password@localhost:5432/affario_e2e',
    'postgresql://user:password@localhost:5432/postgres',
    'postgresql://user:password@localhost:5432/template0',
    'postgresql://user:password@localhost:5432/template1',
    'postgresql://user:password@localhost:5432/affario_production_demo',
    'postgresql://user:password@localhost:5432/affario_live_showcase',
    'postgresql://user:password@localhost:5432/staging_affario_demo',
  ])('rejects unsafe database target %p without exposing credentials', (databaseUrl) => {
    const result = guarded(databaseUrl);
    expect(result.status).toBe(1);
    expect(result.output).not.toContain('user:password');
    if (databaseUrl) {
      expect(result.output).not.toContain(databaseUrl);
    }
  });

  it.each([
    { nodeEnv: 'production' },
    { nodeEnv: 'staging' },
    { nodeEnv: 'prod' },
    { nodeEnv: 'live' },
    { appEnv: 'production' },
    { environment: 'staging' },
  ])('rejects unsafe deployment environment %p', (environment) => {
    const result = guarded(safeUrl, environment);
    expect(result.status).toBe(1);
    expect(result.output).toContain('unsafe deployment environment');
  });

  it('parses encoded names and ignores query parameters', () => {
    const result = guarded('postgresql://user:password@example.test:5432/affario%5Fdemo?schema=public');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.output)).toEqual({
      databaseName: 'affario_demo',
      host: 'example.test',
      environment: 'development',
    });
  });

  it('places the loader and verifier guards before PostgreSQL client construction', () => {
    const loader = require('node:fs').readFileSync(resolve(root, 'scripts/showcase/load-showcase.mjs'), 'utf8');
    const verifier = require('node:fs').readFileSync(resolve(root, 'scripts/showcase/verify-showcase.mjs'), 'utf8');
    expect(loader.indexOf('assertShowcaseDatabaseSafety')).toBeLessThan(loader.indexOf('new pg.Client'));
    expect(verifier.indexOf('assertShowcaseDatabaseSafety')).toBeLessThan(verifier.indexOf('new pg.Client'));
  });
});
