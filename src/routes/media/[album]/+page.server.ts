// src/routes/media/[album]/+page.server.ts
import { loadAlbums, loadAlbum, loadAlbumItems, loadAlbumTags } from '$lib/server/media-queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [albums, album] = await Promise.all([
		loadAlbums(),
		loadAlbum(params.album),
	]);

	const [items, tags] = await Promise.all([
		loadAlbumItems(album.id),
		loadAlbumTags(album.id),
	]);

	return { albums, album, items, tags };
};
