import type { LayoutServerLoad } from './$types';
import { loadAllSongsWithSnippets, loadAllAlbumsWithSongs } from '$lib/server/music-queries';

/** The whole library, loaded once for every page of the Music app. */
export const load: LayoutServerLoad = async () => {
	const [songs, albums] = await Promise.all([loadAllSongsWithSnippets(), loadAllAlbumsWithSongs()]);
	// Newest album first, like a music app's library.
	return { songs, albums: [...albums].reverse() };
};
