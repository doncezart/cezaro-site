import { db } from '$lib/server/db';
import { song, musicAlbum } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
  const [songs, albums] = await Promise.all([
    db.select().from(song).orderBy(asc(song.title)),
    db.select().from(musicAlbum).orderBy(asc(musicAlbum.title)),
  ]);
  return { songs, albums };
};

export const actions: Actions = {
  deleteSong: async ({ request }) => {
    const data = await request.formData();
    const id = Number(data.get('id'));
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });
    await db.delete(song).where(eq(song.id, id));
    return {};
  },
  deleteAlbum: async ({ request }) => {
    const data = await request.formData();
    const id = Number(data.get('id'));
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });
    await db.delete(musicAlbum).where(eq(musicAlbum.id, id));
    return {};
  },
};
