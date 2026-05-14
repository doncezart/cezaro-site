// scripts/seed-user.js
// Creates or updates the admin user.
// Usage: node --env-file=.env scripts/seed-user.js --username <name> --password <secret>

import { hash } from '@node-rs/argon2';
import postgres from 'postgres';

const args = process.argv.slice(2);
const usernameIdx = args.indexOf('--username');
const passwordIdx = args.indexOf('--password');

if (usernameIdx === -1) {
  console.error('Usage: node --env-file=.env scripts/seed-user.js --username <name> [--password <secret>]');
  console.error('       Or set SEED_PASSWORD env var (more secure — not visible in process list).');
  process.exit(1);
}

const username = args[usernameIdx + 1];
if (!username) {
  console.error('--username value is required.');
  process.exit(1);
}

// Prefer SEED_PASSWORD env var (not visible in ps aux); fall back to --password flag
const password = process.env.SEED_PASSWORD ?? args[passwordIdx + 1];

if (!password) {
  console.error('Password required: set SEED_PASSWORD env var or pass --password <secret>.');
  console.error('Example: SEED_PASSWORD=secret node --env-file=.env scripts/seed-user.js --username admin');
  process.exit(1);
}

if (process.env.SEED_PASSWORD === undefined && passwordIdx !== -1) {
  console.warn('⚠ Password passed via --password flag is visible in process list. Consider using SEED_PASSWORD env var instead.');
}

if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL environment variable is not set. Run with: node --env-file=.env scripts/seed-user.js ...');
  process.exit(1);
}

const sql = postgres(databaseUrl);

try {
  const passwordHash = await hash(password);
  const id = crypto.randomUUID();

  const [result] = await sql`
    INSERT INTO "user" (id, username, password_hash)
    VALUES (${id}, ${username}, ${passwordHash})
    ON CONFLICT (username)
    DO UPDATE SET password_hash = EXCLUDED.password_hash
    RETURNING (xmax = 0) AS inserted
  `;

  if (result.inserted) {
    console.log(`✓ Created user: ${username}`);
  } else {
    console.log(`✓ Updated password for user: ${username}`);
  }
} finally {
  await sql.end();
}
