import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { musicAlbum } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const [newAlbum] = await db
    .insert(musicAlbum)
    .values({ title: 'Untitled Album' })
    .returning({ id: musicAlbum.id });
  throw redirect(302, `/dashboard/music/albums/${newAlbum.id}`);
};
