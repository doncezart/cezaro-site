import { error } from '@sveltejs/kit';
import { eq, and, ne, desc } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import {
	note,
	noteTranslation,
	siteLanguage,
	category,
	categoryTranslation,
	tag,
	tagTranslation,
	noteCategory,
	noteTag,
} from '$lib/server/db/schema';
import { renderMarkdown } from '$lib/server/markdown';

export const load: PageServerLoad = async ({ params, locals }) => {
	const { lang, slug } = params;

	// 1. Load the translation (+ note.highlighted)
	const [translation] = await db
		.select({
			id: noteTranslation.id,
			noteId: noteTranslation.noteId,
			lang: noteTranslation.lang,
			slug: noteTranslation.slug,
			title: noteTranslation.title,
			description: noteTranslation.description,
			content: noteTranslation.content,
			status: noteTranslation.status,
			readingTimeMinutes: noteTranslation.readingTimeMinutes,
			publishedAt: noteTranslation.publishedAt,
			updatedAt: noteTranslation.updatedAt,
			highlighted: note.highlighted,
		})
		.from(noteTranslation)
		.innerJoin(note, eq(noteTranslation.noteId, note.id))
		.where(and(eq(noteTranslation.slug, slug), eq(noteTranslation.lang, lang)));

	if (!translation) throw error(404, 'Note not found');
	// Drafts are only visible to authenticated users
	if (translation.status === 'draft' && !locals.user) throw error(404, 'Note not found');

	// 2. Render markdown → HTML + TOC
	const { html, toc } = await renderMarkdown(translation.content);

	// 3. Categories for this note (ordered by position so primary is first)
	const categoryRows = await db
		.select({
			catId: category.id,
			catSlug: categoryTranslation.slug,
			catName: categoryTranslation.name,
			catParentId: category.parentId,
			position: noteCategory.position,
		})
		.from(noteCategory)
		.innerJoin(category, eq(noteCategory.categoryId, category.id))
		.leftJoin(
			categoryTranslation,
			and(
				eq(categoryTranslation.categoryId, category.id),
				eq(categoryTranslation.lang, lang),
			),
		)
		.where(eq(noteCategory.noteId, translation.noteId))
		.orderBy(noteCategory.position);

	// 4. Tags for this note
	const tagRows = await db
		.select({
			tagId: tag.id,
			tagSlug: tag.slug,
			tagName: tagTranslation.name,
		})
		.from(noteTag)
		.innerJoin(tag, eq(noteTag.tagId, tag.id))
		.leftJoin(
			tagTranslation,
			and(eq(tagTranslation.tagId, tag.id), eq(tagTranslation.lang, lang)),
		)
		.where(eq(noteTag.noteId, translation.noteId));

	// 5. Other-language translations (for language switcher)
	const otherTranslations = await db
		.select({ lang: noteTranslation.lang, slug: noteTranslation.slug })
		.from(noteTranslation)
		.where(
			and(
				eq(noteTranslation.noteId, translation.noteId),
				ne(noteTranslation.lang, lang),
			),
		);

	// 6. Suggested next read (same primary category, published, not this note, most recent first)
	const primaryCat = categoryRows.find((c) => c.position === 0);
	let suggestedNext: {
		slug: string;
		title: string;
		readingTimeMinutes: number;
		publishedAt: Date | null;
	} | null = null;

	if (primaryCat) {
		const [suggested] = await db
			.select({
				slug: noteTranslation.slug,
				title: noteTranslation.title,
				readingTimeMinutes: noteTranslation.readingTimeMinutes,
				publishedAt: noteTranslation.publishedAt,
			})
			.from(noteCategory)
			.innerJoin(
				noteTranslation,
				and(
					eq(noteTranslation.noteId, noteCategory.noteId),
					eq(noteTranslation.lang, lang),
					eq(noteTranslation.status, 'published'),
				),
			)
			.where(
				and(
					eq(noteCategory.categoryId, primaryCat.catId),
					ne(noteCategory.noteId, translation.noteId),
					eq(noteCategory.position, 0),
				),
			)
			.orderBy(desc(noteTranslation.publishedAt))
			.limit(1);

		suggestedNext = suggested ?? null;
	}

	// 7. Enabled languages for the sidebar language switcher
	const languages = await db
		.select({ code: siteLanguage.code, name: siteLanguage.name })
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(siteLanguage.position);

	return {
		translation: { ...translation, html, toc },
		categories: categoryRows.map((c) => ({
			id: c.catId,
			slug: c.catSlug ?? '',
			name: c.catName ?? c.catSlug ?? '',
			parentId: c.catParentId ?? null,
			position: c.position,
		})),
		tags: tagRows.map((t) => ({
			id: t.tagId,
			slug: t.tagSlug,
			name: t.tagName ?? t.tagSlug,
		})),
		otherTranslations,
		suggestedNext,
		languages,
		lang,
	};
};

