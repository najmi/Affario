import { assertDevQaDatabaseSafety } from './dev-qa-database-safety.mjs';

const enabled = 'true';
const localAffarioDb = 'postgresql://user:password@localhost:5432/affario_db';

const allowed = assertDevQaDatabaseSafety({
  databaseUrl: localAffarioDb,
  enabled,
  nodeEnv: 'development',
});
if (allowed.databaseName !== 'affario_db') {
  throw new Error('Local affario_db should be allowed');
}

const rejected = (options) => {
  try {
    assertDevQaDatabaseSafety(options);
  } catch {
    return;
  }
  throw new Error('Unsafe dev-QA target was accepted');
};

rejected({
  databaseUrl: 'postgresql://user:password@db.example.test:5432/affario_db',
  enabled,
  nodeEnv: 'development',
});
rejected({ databaseUrl: localAffarioDb, enabled, nodeEnv: 'production' });
rejected({ databaseUrl: localAffarioDb, enabled, nodeEnv: 'staging' });
rejected({
  databaseUrl: 'postgresql://user:password@localhost:5432/affario_main',
  enabled,
  nodeEnv: 'development',
});

console.info('Dev-QA safety checks passed.');
