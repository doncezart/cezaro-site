import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { song } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const [newSong] = await db
    .insert(song)
    .values({ title: 'Untitled', artist: '', moods: [], genres: [] })
    .returning({ id: song.id });
  throw redirect(302, `/dashboard/music/${newSong.id}`);
};
