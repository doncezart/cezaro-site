// scripts/seed-languages.js
// Run with: node --env-file=.env scripts/seed-languages.js
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set in environment');

const sql = postgres(url);

await sql`
  INSERT INTO site_language (code, name, enabled, position)
  VALUES ('en', 'English', true, 0),
         ('ro', 'Romanian', true, 1)
  ON CONFLICT (code) DO NOTHING
`;

console.log('✓ Seeded site_language: en, ro');
await sql.end();
