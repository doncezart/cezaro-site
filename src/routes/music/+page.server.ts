import type { PageServerLoad } from './$types';
import { loadAllSongsWithSnippets, loadAllAlbumsWithSongs } from '$lib/server/music-queries';

export const load: PageServerLoad = async () => {
	const [songs, albums] = await Promise.all([
		loadAllSongsWithSnippets(),
		loadAllAlbumsWithSongs(),
	]);
	return { songs, albums };
};
