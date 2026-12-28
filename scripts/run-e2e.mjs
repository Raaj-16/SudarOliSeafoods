import { spawnSync } from 'node:child_process';
import nextEnv from '@next/env';

const { loadEnvConfig } = nextEnv;
const resetConfirmed = process.env.ALLOW_E2E_DB_RESET === 'true';
loadEnvConfig(process.cwd());

const e2eDatabaseUrl = process.env.E2E_DATABASE_URL?.trim();
if (!resetConfirmed) {
  throw new Error('Set ALLOW_E2E_DB_RESET=true in your shell to confirm the E2E database may be erased.');
}
if (!e2eDatabaseUrl) {
  throw new Error('Set E2E_DATABASE_URL to a dedicated, non-production PostgreSQL database.');
}

function databaseTarget(connectionString, variableName) {
  let url;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error(`${variableName} must be a valid PostgreSQL connection URL.`);
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) {
    throw new Error(`${variableName} must identify a PostgreSQL database.`);
  }
  return [
    url.hostname.toLowerCase().replace(/-pooler(?=\.)/, ''),
    url.port || '5432',
    decodeURIComponent(url.pathname.slice(1)),
  ].join('/');
}

const e2eTarget = databaseTarget(e2eDatabaseUrl, 'E2E_DATABASE_URL');
if (new URL(e2eDatabaseUrl).hostname.toLowerCase().includes('-pooler')) {
  throw new Error('E2E_DATABASE_URL must be a direct, non-pooled connection for migrations.');
}
for (const variableName of ['DATABASE_URL', 'DIRECT_URL']) {
  const configuredUrl = process.env[variableName]?.trim();
  if (configuredUrl && databaseTarget(configuredUrl, variableName) === e2eTarget) {
    throw new Error(`E2E_DATABASE_URL must not point to the configured ${variableName} database.`);
  }
}

const env = {
  ...process.env,
  DATABASE_URL: e2eDatabaseUrl,
  DIRECT_URL: e2eDatabaseUrl,
  NEXT_TELEMETRY_DISABLED: '1',
};

function run(command, args) {
  const result = spawnSync(command, args, {
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log('Resetting the explicitly configured E2E database, applying migrations, and loading deterministic fixtures.');
run('npm', ['exec', '--', 'prisma', 'generate']);
run('npm', ['exec', '--', 'prisma', 'migrate', 'reset', '--force', '--skip-seed']);
run('npm', ['exec', '--', 'tsx', 'scripts/seed-e2e.ts']);
run('npm', ['exec', '--', 'playwright', 'test']);
