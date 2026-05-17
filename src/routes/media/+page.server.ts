// src/routes/media/+page.server.ts
import { loadAlbums } from '$lib/server/media-queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const albums = await loadAlbums();
	return { albums };
};
