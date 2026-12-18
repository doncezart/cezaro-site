import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '$env/dynamic/private';
import { building } from '$app/environment';

// The build loads server modules to analyse routes, without a database or
// secrets (e.g. in a Docker build). Only insist on DATABASE_URL at runtime;
// postgres() doesn't connect until the first query.
if (!env.DATABASE_URL && !building) throw new Error('DATABASE_URL is not set');
const client = postgres(env.DATABASE_URL ?? '');
export const db = drizzle(client);
