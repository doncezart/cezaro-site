// scripts/seed-user.js
// Creates or updates the admin user.
// Usage: node --env-file=.env scripts/seed-user.js --username <name> --password <secret>

import { hash } from '@node-rs/argon2';
import postgres from 'postgres';

const args = process.argv.slice(2);
const usernameIdx = args.indexOf('--username');
const passwordIdx = args.indexOf('--password');

if (usernameIdx === -1 || passwordIdx === -1) {
  console.error('Usage: node --env-file=.env scripts/seed-user.js --username <name> --password <secret>');
  process.exit(1);
}

const username = args[usernameIdx + 1];
const password = args[passwordIdx + 1];

if (!username || !password) {
  console.error('Both --username and --password values are required.');
  process.exit(1);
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

const passwordHash = await hash(password);
const id = crypto.randomUUID();

const [existing] = await sql`SELECT id FROM "user" WHERE username = ${username}`;

if (existing) {
  await sql`UPDATE "user" SET password_hash = ${passwordHash} WHERE username = ${username}`;
  console.log(`✓ Updated password for user: ${username}`);
} else {
  await sql`INSERT INTO "user" (id, username, password_hash) VALUES (${id}, ${username}, ${passwordHash})`;
  console.log(`✓ Created user: ${username}`);
}

await sql.end();
