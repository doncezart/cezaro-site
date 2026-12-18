import { env } from '$env/dynamic/private';
import { building } from '$app/environment';

const REQUIRED = [
	'DATABASE_URL',
	'R2_ENDPOINT',
	'R2_ACCESS_KEY_ID',
	'R2_SECRET_ACCESS_KEY',
	'R2_BUCKET_NAME',
	'R2_PUBLIC_URL',
] as const;

const missing = REQUIRED.filter((k) => !env[k] || env[k].includes('replace-me'));
// Checked at runtime only: the build analyses routes without any secrets.
if (missing.length && !building) {
	throw new Error(
		`Missing or placeholder environment variables: ${missing.join(', ')}. See .env.example.`,
	);
}

export const serverEnv = {
	DATABASE_URL: env.DATABASE_URL!,
	R2_ENDPOINT: env.R2_ENDPOINT!,
	R2_ACCESS_KEY_ID: env.R2_ACCESS_KEY_ID!,
	R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY!,
	R2_BUCKET_NAME: env.R2_BUCKET_NAME!,
	R2_PUBLIC_URL: env.R2_PUBLIC_URL!,
} as const;
