import { loadAlbumWithSongs } from '$lib/server/music-queries';
import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw error(404, 'Album not found');
  const album = await loadAlbumWithSongs(id);
  if (!album) throw error(404, 'Album not found');
  return { album };
};
