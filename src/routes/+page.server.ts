import { readFileSync } from 'node:fs';
import { dataPath } from '$lib/server/data-dir';
import type { DesktopIcon, Website } from '$lib/types/desktop';
import type { PageServerLoad } from './$types';

// Read on every request, not imported at build time, so edits made in
// /dashboard/desktop (which writes to DATA_DIR) show up without a rebuild.
function readJson<T>(name: string, fallback: T): T {
	try {
		return JSON.parse(readFileSync(dataPath(name), 'utf-8')) as T;
	} catch (e) {
		console.error(`Could not read ${name}:`, e);
		return fallback;
	}
}

export const load: PageServerLoad = () => {
	const icons = readJson<DesktopIcon[]>('desktop_icons.json', []);
	const websites = readJson<Website[]>('websites.json', []).filter((site) => !site.hidden);
	return { icons, websites };
};
