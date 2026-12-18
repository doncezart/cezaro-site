import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { error, fail } from '@sveltejs/kit';
import { uploadToR2, deleteFromR2, r2PublicUrl } from '$lib/server/r2';
import { dataPath } from '$lib/server/data-dir';
import type { Actions, PageServerLoad } from './$types';

const ICONS_JSON = dataPath('desktop_icons.json');
const WALLPAPERS_JSON = dataPath('wallpapers.json');
const STATIC_ICONS_DIR = resolve('static/icons');

const ALLOWED_WALLPAPER_TYPES = new Set([
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/avif',
]);
const MAX_WALLPAPER_BYTES = 20 * 1024 * 1024; // 20 MiB

type WallpaperEntry = {
	id: string;
	src: string;
	title: string;
	author: string;
	url?: string;
	active: boolean;
	r2Key: string | null;
};

function requireAuth(locals: App.Locals) {
	if (!locals.user) error(401, 'Unauthorized');
}

export const load: PageServerLoad = () => {
	const icons = JSON.parse(readFileSync(ICONS_JSON, 'utf-8'));
	const wallpapers = JSON.parse(readFileSync(WALLPAPERS_JSON, 'utf-8')) as WallpaperEntry[];
	// Top-level icons plus the app icons in static/icons/app (listed as "app/x.svg").
	const availableIcons = [
		...readdirSync(STATIC_ICONS_DIR).filter((f) => f.endsWith('.svg')),
		...readdirSync(resolve(STATIC_ICONS_DIR, 'app'))
			.filter((f) => f.endsWith('.svg'))
			.map((f) => `app/${f}`)
	].sort();

	return { icons, wallpapers, availableIcons };
};

export const actions: Actions = {
	saveIcons: async ({ request, locals }) => {
		requireAuth(locals);
		const data = await request.formData();
		const iconsStr = data.get('icons');
		if (typeof iconsStr !== 'string') return fail(400, { error: 'Missing icons data' });

		let icons: unknown;
		try {
			icons = JSON.parse(iconsStr);
		} catch {
			return fail(400, { error: 'Invalid JSON' });
		}
		if (!Array.isArray(icons)) return fail(400, { error: 'Icons must be an array' });

		writeFileSync(ICONS_JSON, JSON.stringify(icons, null, 2));
		return {};
	},

	saveWallpapers: async ({ request, locals }) => {
		requireAuth(locals);
		const data = await request.formData();
		const wpStr = data.get('wallpapers');
		if (typeof wpStr !== 'string') return fail(400, { error: 'Missing wallpapers data' });

		let wallpapers: unknown;
		try {
			wallpapers = JSON.parse(wpStr);
		} catch {
			return fail(400, { error: 'Invalid JSON' });
		}
		if (!Array.isArray(wallpapers)) return fail(400, { error: 'Wallpapers must be an array' });

		writeFileSync(WALLPAPERS_JSON, JSON.stringify(wallpapers, null, 2));
		return {};
	},

	uploadWallpaper: async ({ request, locals }) => {
		requireAuth(locals);
		const data = await request.formData();
		const file = data.get('file');
		const title = data.get('title');
		const author = data.get('author');
		const url = data.get('url');

		if (!(file instanceof File) || !file.size) return fail(400, { error: 'No file provided' });
		if (file.size > MAX_WALLPAPER_BYTES) {
			return fail(413, { error: `File too large (max ${MAX_WALLPAPER_BYTES / 1024 / 1024} MiB)` });
		}
		if (!ALLOWED_WALLPAPER_TYPES.has(file.type)) {
			return fail(415, { error: `Unsupported file type: ${file.type}` });
		}
		if (typeof title !== 'string' || !title.trim()) return fail(400, { error: 'Title is required' });
		if (typeof author !== 'string' || !author.trim())
			return fail(400, { error: 'Author is required' });

		const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
		const r2Key = `wallpapers/${safeName}`;

		const buffer = Buffer.from(await file.arrayBuffer());
		try {
			await uploadToR2(r2Key, buffer, file.type);
		} catch (e) {
			console.error('R2 upload error:', e);
			return fail(500, { error: 'Upload failed. Check R2 configuration.' });
		}

		const wallpapers: WallpaperEntry[] = JSON.parse(readFileSync(WALLPAPERS_JSON, 'utf-8'));
		const newEntry: WallpaperEntry = {
			id: `wp-${Date.now()}`,
			src: r2PublicUrl(r2Key),
			title: title.trim(),
			author: author.trim(),
			url: typeof url === 'string' && url.trim() ? url.trim() : undefined,
			active: true,
			r2Key
		};
		wallpapers.push(newEntry);
		writeFileSync(WALLPAPERS_JSON, JSON.stringify(wallpapers, null, 2));

		return { wallpaper: newEntry };
	},

	deleteWallpaper: async ({ request, locals }) => {
		requireAuth(locals);
		const data = await request.formData();
		const id = data.get('id');
		if (typeof id !== 'string') return fail(400, { error: 'Missing id' });

		const wallpapers: WallpaperEntry[] = JSON.parse(readFileSync(WALLPAPERS_JSON, 'utf-8'));
		const entry = wallpapers.find((w) => w.id === id);
		if (!entry) return fail(404, { error: 'Wallpaper not found' });

		if (entry.r2Key) {
			try {
				await deleteFromR2(entry.r2Key);
			} catch (e) {
				console.error('R2 delete error:', e);
				// Continue — remove from JSON even if R2 delete fails
			}
		}

		const updated = wallpapers.filter((w) => w.id !== id);
		writeFileSync(WALLPAPERS_JSON, JSON.stringify(updated, null, 2));
		return {};
	}
};
