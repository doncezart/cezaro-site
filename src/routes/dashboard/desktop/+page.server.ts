import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { fail } from '@sveltejs/kit';
import { uploadToR2, deleteFromR2, r2PublicUrl } from '$lib/server/r2';
import type { Actions, PageServerLoad } from './$types';

const ICONS_JSON = resolve('src/lib/data/desktop_icons.json');
const WALLPAPERS_JSON = resolve('src/lib/data/wallpapers.json');
const STATIC_ICONS_DIR = resolve('static/icons');

type WallpaperEntry = {
	id: string;
	src: string;
	title: string;
	author: string;
	url?: string;
	active: boolean;
	r2Key: string | null;
};

export const load: PageServerLoad = () => {
	const icons = JSON.parse(readFileSync(ICONS_JSON, 'utf-8'));
	const wallpapers = JSON.parse(readFileSync(WALLPAPERS_JSON, 'utf-8')) as WallpaperEntry[];
	const availableIcons = readdirSync(STATIC_ICONS_DIR)
		.filter((f) => f.endsWith('.svg'))
		.sort();

	return { icons, wallpapers, availableIcons };
};

export const actions: Actions = {
	saveIcons: async ({ request }) => {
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

	saveWallpapers: async ({ request }) => {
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

	uploadWallpaper: async ({ request }) => {
		const data = await request.formData();
		const file = data.get('file');
		const title = data.get('title');
		const author = data.get('author');
		const url = data.get('url');

		if (!(file instanceof File) || !file.size) return fail(400, { error: 'No file provided' });
		if (typeof title !== 'string' || !title.trim()) return fail(400, { error: 'Title is required' });
		if (typeof author !== 'string' || !author.trim())
			return fail(400, { error: 'Author is required' });

		const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
		const r2Key = `wallpapers/${safeName}`;

		const buffer = Buffer.from(await file.arrayBuffer());
		try {
			await uploadToR2(r2Key, buffer, file.type || 'image/jpeg');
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

	deleteWallpaper: async ({ request }) => {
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
