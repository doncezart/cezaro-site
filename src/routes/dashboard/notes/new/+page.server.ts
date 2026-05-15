import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { note } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
  const [newNote] = await db.insert(note).values({}).returning({ id: note.id });
  throw redirect(302, `/dashboard/notes/${newNote.id}`);
};
