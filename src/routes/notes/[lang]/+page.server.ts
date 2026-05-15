import { error } from '@sveltejs/kit';
import { eq, and, inArray } from 'drizzle-orm';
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
import { sortNotes, groupByPrimaryCategory, type NoteCard } from '$lib/server/notes-queries';

export const load: PageServerLoad = async ({ params, url }) => {
	const lang = params.lang;
	const sort = (url.searchParams.get('sort') ?? 'date') as 'date' | 'alpha' | 'time';

	// Validate lang
	const [langRow] = await db
		.select({ code: siteLanguage.code })
		.from(siteLanguage)
		.where(and(eq(siteLanguage.code, lang), eq(siteLanguage.enabled, true)));

	if (!langRow) throw error(404, 'Language not found');

	// 1. All published translations for this lang
	const translations = await db
		.select({
			noteId: noteTranslation.noteId,
			slug: noteTranslation.slug,
			title: noteTranslation.title,
			description: noteTranslation.description,
			readingTimeMinutes: noteTranslation.readingTimeMinutes,
			publishedAt: noteTranslation.publishedAt,
			highlighted: note.highlighted,
		})
		.from(noteTranslation)
		.innerJoin(note, eq(noteTranslation.noteId, note.id))
		.where(and(eq(noteTranslation.lang, lang), eq(noteTranslation.status, 'published')));

	if (translations.length === 0) {
		const languages = await db
			.select({ code: siteLanguage.code, name: siteLanguage.name })
			.from(siteLanguage)
			.where(eq(siteLanguage.enabled, true))
			.orderBy(siteLanguage.position);
		return { highlighted: [], groups: [], lang, sort, languages };
	}

	const noteIds = translations.map((t) => t.noteId);

	// 2. Primary categories (position = 0) for these notes
	const primaryCatRows = await db
		.select({
			noteId: noteCategory.noteId,
			catId: category.id,
			catSlug: categoryTranslation.slug,
			catParentId: category.parentId,
			catName: categoryTranslation.name,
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
		.where(and(inArray(noteCategory.noteId, noteIds), eq(noteCategory.position, 0)));

	// 3. Parent category names (one extra query for subcategories)
	const parentIds = [
		...new Set(
			primaryCatRows
				.filter((c) => c.catParentId != null)
				.map((c) => c.catParentId as number),
		),
	];

	const parentRows =
		parentIds.length > 0
			? await db
					.select({
						id: category.id,
						slug: categoryTranslation.slug,
						name: categoryTranslation.name,
					})
					.from(category)
					.leftJoin(
						categoryTranslation,
						and(
							eq(categoryTranslation.categoryId, category.id),
							eq(categoryTranslation.lang, lang),
						),
					)
					.where(inArray(category.id, parentIds))
			: [];

	const parentMap = new Map(parentRows.map((p) => [p.id, p]));

	const catByNoteId = new Map(
		primaryCatRows.map((c) => {
			const parent = c.catParentId ? parentMap.get(c.catParentId) : null;
			return [
				c.noteId,
				{
					id: c.catId,
					slug: c.catSlug ?? '',
					name: c.catName ?? c.catSlug ?? '',
					parentId: c.catParentId ?? null,
					parentSlug: parent?.slug ?? null,
					parentName: parent?.name ?? null,
				},
			];
		}),
	);

	// 4. Tags for these notes
	const tagRows = await db
		.select({
			noteId: noteTag.noteId,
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
		.where(inArray(noteTag.noteId, noteIds));

	const tagsByNoteId = new Map<number, Array<{ id: number; slug: string; name: string }>>();
	for (const nt of tagRows) {
		if (!tagsByNoteId.has(nt.noteId)) tagsByNoteId.set(nt.noteId, []);
		tagsByNoteId.get(nt.noteId)!.push({
			id: nt.tagId,
			slug: nt.tagSlug,
			name: nt.tagName ?? nt.tagSlug,
		});
	}

	// 5. Build NoteCard array
	const notes: NoteCard[] = translations.map((t) => ({
		noteId: t.noteId,
		slug: t.slug,
		title: t.title,
		description: t.description,
		readingTimeMinutes: t.readingTimeMinutes,
		publishedAt: t.publishedAt,
		highlighted: t.highlighted,
		primaryCategory: catByNoteId.get(t.noteId) ?? null,
		tags: tagsByNoteId.get(t.noteId) ?? [],
	}));

	const highlighted = notes.filter((n) => n.highlighted);
	const regular = notes.filter((n) => !n.highlighted);
	const groups = groupByPrimaryCategory(sortNotes(regular, sort));

	const languages = await db
		.select({ code: siteLanguage.code, name: siteLanguage.name })
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(siteLanguage.position);

	return { highlighted, groups, lang, sort, languages };
};

