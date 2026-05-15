import { db } from '$lib/server/db';
import { note, photoItem, song } from '$lib/server/db/schema';
import { count } from 'drizzle-orm';
import wallpapers from '$lib/data/wallpapers.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [[{ noteCount }], [{ mediaCount }], [{ songCount }]] = await Promise.all([
		db.select({ noteCount: count() }).from(note),
		db.select({ mediaCount: count() }).from(photoItem),
		db.select({ songCount: count() }).from(song)
	]);

	return {
		counts: {
			posts: noteCount,
			media: mediaCount,
			songs: songCount,
			wallpapers: wallpapers.length
		}
	};
};
