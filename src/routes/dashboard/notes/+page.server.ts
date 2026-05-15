import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { note, noteTranslation, siteLanguage } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
  const rows = await db
    .select({
      noteId: note.id,
      highlighted: note.highlighted,
      createdAt: note.createdAt,
      lang: noteTranslation.lang,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      status: noteTranslation.status,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
    })
    .from(note)
    .leftJoin(noteTranslation, eq(noteTranslation.noteId, note.id))
    .orderBy(note.createdAt);

  const noteMap = new Map<
    number,
    {
      noteId: number;
      highlighted: boolean;
      createdAt: Date;
      translations: Array<{
        lang: string;
        slug: string;
        title: string;
        status: string;
        readingTimeMinutes: number;
        publishedAt: Date | null;
      }>;
    }
  >();

  for (const row of rows) {
    if (!noteMap.has(row.noteId)) {
      noteMap.set(row.noteId, {
        noteId: row.noteId,
        highlighted: row.highlighted,
        createdAt: row.createdAt,
        translations: [],
      });
    }
    if (row.lang) {
      noteMap.get(row.noteId)!.translations.push({
        lang: row.lang,
        slug: row.slug!,
        title: row.title!,
        status: row.status!,
        readingTimeMinutes: row.readingTimeMinutes!,
        publishedAt: row.publishedAt ?? null,
      });
    }
  }

  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  return {
    notes: Array.from(noteMap.values()),
    languages,
  };
};

export const actions: Actions = {
  delete: async ({ request }) => {
    const data = await request.formData();
    const noteId = Number(data.get('note_id'));
    if (!Number.isInteger(noteId) || noteId <= 0) {
      return fail(400, { error: 'Invalid note ID' });
    }
    await db.delete(note).where(eq(note.id, noteId));
    return { success: true };
  },
};
