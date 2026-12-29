import { spawnSync } from 'node:child_process';

const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function assertLocalDatabase(value, variableName) {
  if (!value) throw new Error(`${variableName} is required in .env.development.local.`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variableName} must be a valid PostgreSQL URL for the local development database.`);
  }

  const databaseName = decodeURIComponent(url.pathname.slice(1));
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !localHosts.has(url.hostname) ||
      url.port !== '54329' ||
      databaseName !== 'sudaroli_dev') {
    throw new Error(`${variableName} must point to the loopback-only sudaroli_dev database. No database command was run.`);
  }
  return url;
}

const databaseUrl = assertLocalDatabase(process.env.DATABASE_URL, 'DATABASE_URL');
const directUrl = assertLocalDatabase(process.env.DIRECT_URL, 'DIRECT_URL');
if (databaseUrl.hostname !== directUrl.hostname || databaseUrl.port !== directUrl.port || databaseUrl.pathname !== directUrl.pathname) {
  throw new Error('DATABASE_URL and DIRECT_URL must target the same local database. No database command was run.');
}

const command = process.argv[2];
const commands = {
  migrate: ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
  seed: ['node_modules/tsx/dist/cli.mjs', 'prisma/seed-local.ts'],
};
const args = commands[command];
if (!args) throw new Error('Choose either the local migrate or seed command.');

console.log('Verified local target: sudaroli_dev on loopback.');
const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: process.env });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
