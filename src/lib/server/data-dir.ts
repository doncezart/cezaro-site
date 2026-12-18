import { resolve } from 'node:path';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { env } from '$env/dynamic/private';

/**
 * Resolves the directory that holds writable JSON state (desktop_icons.json,
 * websites.json, wallpapers.json). In production set DATA_DIR to a volume-mounted path so the
 * container's filesystem can stay read-only.
 *
 * Falls back to the in-repo seed dir (src/lib/data) when DATA_DIR is unset
 * (i.e. local dev).
 */
const SEED_DIR = resolve('src/lib/data');
const DATA_DIR = env.DATA_DIR ? resolve(env.DATA_DIR) : SEED_DIR;

const SEEDED = ['desktop_icons.json', 'wallpapers.json', 'websites.json'];

if (env.DATA_DIR && !existsSync(DATA_DIR)) {
	mkdirSync(DATA_DIR, { recursive: true });
}

// First-run seed: if DATA_DIR is set and the file is missing, copy from SEED_DIR.
if (env.DATA_DIR) {
	for (const name of SEEDED) {
		const dest = resolve(DATA_DIR, name);
		const src = resolve(SEED_DIR, name);
		if (!existsSync(dest) && existsSync(src)) copyFileSync(src, dest);
	}
}

export function dataPath(filename: string): string {
	return resolve(DATA_DIR, filename);
}
