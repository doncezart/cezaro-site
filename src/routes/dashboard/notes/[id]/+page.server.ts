import { error, fail } from '@sveltejs/kit';
import { eq, and, ne } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import {
  note,
  noteTranslation,
  siteLanguage,
  category,
  categoryTranslation,
  noteCategory,
  tag,
  tagTranslation,
  noteTag,
} from '$lib/server/db/schema';
import { slugify, generateUntitledSlug, computeReadingTime } from '$lib/server/slugify';
import { FIELD_LIMITS } from '$lib/server/validate';

export const load: PageServerLoad = async ({ params }) => {
  const noteId = Number(params.id);
  if (!Number.isInteger(noteId) || noteId <= 0) throw error(404, 'Note not found');

  const [noteRow] = await db
    .select({ id: note.id, highlighted: note.highlighted, createdAt: note.createdAt })
    .from(note)
    .where(eq(note.id, noteId));

  if (!noteRow) throw error(404, 'Note not found');

  const translations = await db
    .select({
      id: noteTranslation.id,
      lang: noteTranslation.lang,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      status: noteTranslation.status,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
    })
    .from(noteTranslation)
    .where(eq(noteTranslation.noteId, noteId));

  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  const assignedCategories = await db
    .select({
      catId: category.id,
      position: noteCategory.position,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .where(eq(noteCategory.noteId, noteId));

  const allCategories = await db
    .select({
      id: category.id,
      slug: categoryTranslation.slug,
      parentId: category.parentId,
      name: categoryTranslation.name,
    })
    .from(category)
    .leftJoin(
      categoryTranslation,
      and(
        eq(categoryTranslation.categoryId, category.id),
        eq(categoryTranslation.lang, languages[0]?.code ?? 'en'),
      ),
    )
    .orderBy(category.position);

  const assignedTagIds = (
    await db.select({ tagId: noteTag.tagId }).from(noteTag).where(eq(noteTag.noteId, noteId))
  ).map((r) => r.tagId);

  const allTags = await db
    .select({
      id: tag.id,
      slug: tag.slug,
      name: tagTranslation.name,
    })
    .from(tag)
    .leftJoin(
      tagTranslation,
      and(
        eq(tagTranslation.tagId, tag.id),
        eq(tagTranslation.lang, languages[0]?.code ?? 'en'),
      ),
    );

  return {
    note: noteRow,
    translations,
    languages,
    assignedCategories: assignedCategories.map((c) => ({
      id: c.catId,
      position: c.position,
    })),
    allCategories: allCategories.map((c) => ({
      id: c.id,
      slug: c.slug ?? '',
      parentId: c.parentId ?? null,
      name: c.name ?? '',
    })),
    assignedTagIds,
    allTags: allTags.map((t) => ({ id: t.id, slug: t.slug, name: t.name ?? t.slug })),
  };
};

export const actions: Actions = {
  autosave: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const lang = String(data.get('lang') ?? '').slice(0, 10);
    const title = String(data.get('title') ?? 'Untitled Note').slice(0, FIELD_LIMITS.title);
    const clientSlug = data.get('slug') ? String(data.get('slug')).slice(0, 120) : null;
    const content = String(data.get('content') ?? '').slice(0, FIELD_LIMITS.body);
    const description = data.get('description') ? String(data.get('description')).slice(0, FIELD_LIMITS.description) : null;
    const highlighted = data.get('highlighted') === 'true';

    if (!lang) return fail(400, { error: 'lang required' });

    const readingTimeMinutes = computeReadingTime(content);

    const [existing] = await db
      .select({
        id: noteTranslation.id,
        slug: noteTranslation.slug,
        publishedAt: noteTranslation.publishedAt,
      })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.noteId, noteId), eq(noteTranslation.lang, lang)));

    if (existing) {
      // Only apply client slug if it differs from current and is not in conflict
      let slugToSave = existing.slug;
      if (clientSlug && clientSlug !== existing.slug) {
        const [conflict] = await db
          .select({ id: noteTranslation.id })
          .from(noteTranslation)
          .where(and(eq(noteTranslation.slug, clientSlug), ne(noteTranslation.noteId, noteId)));
        if (!conflict) slugToSave = clientSlug;
      }

      await db
        .update(noteTranslation)
        .set({ title, slug: slugToSave, content, description, readingTimeMinutes, updatedAt: new Date() })
        .where(eq(noteTranslation.id, existing.id));

      await db.update(note).set({ highlighted, updatedAt: new Date() }).where(eq(note.id, noteId));

      return { note_id: noteId, translation_id: existing.id, slug: slugToSave };
    } else {
      const slug = clientSlug || (title && title !== 'Untitled Note' ? slugify(title) : generateUntitledSlug());

      const [newTranslation] = await db
        .insert(noteTranslation)
        .values({ noteId, lang, slug, title, content, description, status: 'draft', readingTimeMinutes })
        .returning({ id: noteTranslation.id, slug: noteTranslation.slug });

      await db.update(note).set({ highlighted, updatedAt: new Date() }).where(eq(note.id, noteId));

      return { note_id: noteId, translation_id: newTranslation.id, slug: newTranslation.slug };
    }
  },

  checkSlug: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const slug = String(data.get('slug') ?? '');

    const [conflict] = await db
      .select({ id: noteTranslation.id })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.slug, slug), ne(noteTranslation.noteId, noteId)));

    if (conflict) return fail(409, { error: 'Slug already in use' });
    return { available: true };
  },

  updateCategories: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const categoryIds = data.getAll('categoryIds').map(Number).filter((n) => !isNaN(n) && n > 0);

    await db.delete(noteCategory).where(eq(noteCategory.noteId, noteId));
    if (categoryIds.length > 0) {
      await db.insert(noteCategory).values(
        categoryIds.map((id, pos) => ({ noteId, categoryId: id, position: pos })),
      );
    }
    return { success: true };
  },

  updateTags: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const tagIds = data.getAll('tagIds').map(Number).filter((n) => !isNaN(n) && n > 0);
    const newTagNames = data.getAll('newTags').map(String).filter((s) => s.trim().length > 0).slice(0, 50).map((s) => s.slice(0, FIELD_LIMITS.tagName));

    const createdTagIds: number[] = [];
    const languages = await db
      .select({ code: siteLanguage.code })
      .from(siteLanguage)
      .where(eq(siteLanguage.enabled, true));

    for (const name of newTagNames) {
      const tagSlug = slugify(name);
      const [existing] = await db.select({ id: tag.id }).from(tag).where(eq(tag.slug, tagSlug));
      if (existing) {
        createdTagIds.push(existing.id);
      } else {
        const [newTag] = await db.insert(tag).values({ slug: tagSlug }).returning({ id: tag.id });
        await db
          .insert(tagTranslation)
          .values(languages.map((l) => ({ tagId: newTag.id, lang: l.code, name })));
        createdTagIds.push(newTag.id);
      }
    }

    const allTagIds = [...new Set([...tagIds, ...createdTagIds])];
    await db.delete(noteTag).where(eq(noteTag.noteId, noteId));
    if (allTagIds.length > 0) {
      await db.insert(noteTag).values(allTagIds.map((id) => ({ noteId, tagId: id })));
    }
    return { success: true, allTagIds };
  },

  updateStatus: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const lang = String(data.get('lang') ?? '');
    const status = String(data.get('status') ?? '');

    if (!['draft', 'published', 'unlisted'].includes(status)) {
      return fail(400, { error: 'Invalid status' });
    }

    const [existing] = await db
      .select({ id: noteTranslation.id, publishedAt: noteTranslation.publishedAt })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.noteId, noteId), eq(noteTranslation.lang, lang)));

    if (!existing) return fail(404, { error: 'Translation not found' });

    const publishedAt =
      status === 'published' && !existing.publishedAt ? new Date() : existing.publishedAt;

    await db
      .update(noteTranslation)
      .set({ status, publishedAt, updatedAt: new Date() })
      .where(eq(noteTranslation.id, existing.id));

    return { success: true };
  },

  delete: async ({ params }) => {
    const noteId = Number(params.id);
    if (!Number.isInteger(noteId) || noteId <= 0) return fail(400, { error: 'Invalid ID' });
    await db.delete(note).where(eq(note.id, noteId));
    return { success: true };
  },
};
