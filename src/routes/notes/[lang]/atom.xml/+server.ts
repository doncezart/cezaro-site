import { error } from '@sveltejs/kit';
import { eq, and, desc } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
  note,
  noteTranslation,
  siteLanguage,
  noteCategory,
  category,
  categoryTranslation,
} from '$lib/server/db/schema';
import { buildAtomFeed, type FeedNote } from '$lib/server/feed';
import { renderMarkdown } from '$lib/server/markdown';

export const GET: RequestHandler = async ({ params }) => {
  const lang = params.lang;

  const [langRow] = await db
    .select({ code: siteLanguage.code })
    .from(siteLanguage)
    .where(and(eq(siteLanguage.code, lang), eq(siteLanguage.enabled, true)));

  if (!langRow) throw error(404, 'Language not found');

  const rows = await db
    .select({
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
      noteId: noteTranslation.noteId,
    })
    .from(noteTranslation)
    .innerJoin(note, eq(noteTranslation.noteId, note.id))
    .where(and(eq(noteTranslation.lang, lang), eq(noteTranslation.status, 'published')))
    .orderBy(desc(noteTranslation.publishedAt))
    .limit(50);

  if (rows.length === 0) {
    const xml = buildAtomFeed(lang, []);
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/atom+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const noteIds = rows.map((r) => r.noteId);

  const catRows = await db
    .select({
      noteId: noteCategory.noteId,
      catName: categoryTranslation.name,
      catSlug: categoryTranslation.slug,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .leftJoin(
      categoryTranslation,
      and(eq(categoryTranslation.categoryId, category.id), eq(categoryTranslation.lang, lang)),
    )
    .where(eq(noteCategory.position, 0));

  const catByNoteId = new Map<number, string>();
  for (const c of catRows) {
    if (noteIds.includes(c.noteId)) {
      const name = c.catName ?? c.catSlug;
      if (name !== null) catByNoteId.set(c.noteId, name);
    }
  }

  const feedNotes: FeedNote[] = await Promise.all(
    rows.map(async (r) => {
      const { html } = await renderMarkdown(r.content);
      return {
        slug: r.slug,
        title: r.title,
        description: r.description,
        html,
        publishedAt: r.publishedAt,
        updatedAt: r.updatedAt,
        categories: catByNoteId.has(r.noteId) ? [catByNoteId.get(r.noteId)!] : [],
      };
    }),
  );

  const xml = buildAtomFeed(lang, feedNotes);

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
