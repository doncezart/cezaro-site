import { fail } from '@sveltejs/kit';
import { eq, and, sql } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import {
	category,
	categoryTranslation,
	siteLanguage,
	noteCategory,
} from '$lib/server/db/schema';
import { slugify } from '$lib/server/slugify';

export const load: PageServerLoad = async () => {
	const languages = await db
		.select({ code: siteLanguage.code, name: siteLanguage.name })
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(siteLanguage.position);

	const categories = await db
		.select({
			id: category.id,
			parentId: category.parentId,
			position: category.position,
		})
		.from(category)
		.orderBy(category.position, category.id);

	const translations = await db
		.select({
			categoryId: categoryTranslation.categoryId,
			lang: categoryTranslation.lang,
			name: categoryTranslation.name,
			slug: categoryTranslation.slug,
		})
		.from(categoryTranslation);

	// Note counts per category
	const noteCounts = await db
		.select({
			categoryId: noteCategory.categoryId,
			count: sql<number>`count(*)::int`,
		})
		.from(noteCategory)
		.groupBy(noteCategory.categoryId);

	const noteCountMap = Object.fromEntries(noteCounts.map((r) => [r.categoryId, r.count]));

	type TranslationMap = Record<string, { name: string; slug: string }>;
	const catMap = Object.fromEntries(
		categories.map((c) => [c.id, { ...c, translations: {} as TranslationMap }])
	);
	for (const t of translations) {
		if (catMap[t.categoryId]) {
			catMap[t.categoryId].translations[t.lang] = { name: t.name, slug: t.slug };
		}
	}

	return {
		languages,
		categories: Object.values(catMap).map((c) => ({
			...c,
			noteCount: noteCountMap[c.id] ?? 0,
		})),
	};
};

export const actions: Actions = {
	create: async ({ request }) => {
		const data = await request.formData();
		const parentId = data.get('parentId') ? Number(data.get('parentId')) : null;
		const position = Number(data.get('position') ?? 0);

		const languages = await db
			.select({ code: siteLanguage.code })
			.from(siteLanguage)
			.where(eq(siteLanguage.enabled, true));

		// Build name/slug per language; validate slug uniqueness
		const nameValues: Array<{ lang: string; name: string; slug: string; categoryId: number }> = [];
		for (const l of languages) {
			const name = String(data.get(`name_${l.code}`) ?? '').trim() || 'Untitled';
			const slug = String(data.get(`slug_${l.code}`) ?? '').trim() || slugify(name);
			if (!slug) return fail(400, { error: `Slug required for ${l.code}` });
			const [conflict] = await db
				.select({ id: categoryTranslation.id })
				.from(categoryTranslation)
				.where(and(eq(categoryTranslation.lang, l.code), eq(categoryTranslation.slug, slug)));
			if (conflict) return fail(409, { error: `Slug "${slug}" already in use for ${l.code.toUpperCase()}` });
			nameValues.push({ lang: l.code, name, slug, categoryId: 0 });
		}

		if (nameValues.length === 0) return fail(400, { error: 'At least one language required' });

		const [newCat] = await db
			.insert(category)
			.values({ parentId, position })
			.returning({ id: category.id });

		await db.insert(categoryTranslation).values(
			nameValues.map((v) => ({ ...v, categoryId: newCat.id }))
		);

		return { success: true };
	},

	update: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const parentId = data.get('parentId') ? Number(data.get('parentId')) : null;
		const position = Number(data.get('position') ?? 0);

		if (!id) return fail(400, { error: 'id required' });
		if (parentId === id) return fail(400, { error: 'A category cannot be its own parent' });

		const languages = await db
			.select({ code: siteLanguage.code })
			.from(siteLanguage)
			.where(eq(siteLanguage.enabled, true));

		await db.update(category).set({ parentId, position }).where(eq(category.id, id));

		for (const l of languages) {
			const name = String(data.get(`name_${l.code}`) ?? '').trim() || 'Untitled';
			const slug = String(data.get(`slug_${l.code}`) ?? '').trim() || slugify(name);

			const [existing] = await db
				.select({ id: categoryTranslation.id })
				.from(categoryTranslation)
				.where(and(eq(categoryTranslation.categoryId, id), eq(categoryTranslation.lang, l.code)));

			if (existing) {
				// Check slug uniqueness (exclude self)
				const [conflict] = await db
					.select({ id: categoryTranslation.id })
					.from(categoryTranslation)
					.where(
						and(
							eq(categoryTranslation.lang, l.code),
							eq(categoryTranslation.slug, slug),
							// exclude current row
							sql`${categoryTranslation.id} <> ${existing.id}`,
						)
					);
				if (conflict) return fail(409, { error: `Slug "${slug}" already in use for ${l.code.toUpperCase()}` });
				await db.update(categoryTranslation).set({ name, slug }).where(eq(categoryTranslation.id, existing.id));
			} else {
				const [conflict] = await db
					.select({ id: categoryTranslation.id })
					.from(categoryTranslation)
					.where(and(eq(categoryTranslation.lang, l.code), eq(categoryTranslation.slug, slug)));
				if (conflict) return fail(409, { error: `Slug "${slug}" already in use for ${l.code.toUpperCase()}` });
				await db.insert(categoryTranslation).values({ categoryId: id, lang: l.code, name, slug });
			}
		}

		return { success: true };
	},

	delete: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'id required' });

		// Unparent children before deleting
		await db.update(category).set({ parentId: null }).where(eq(category.parentId, id));
		await db.delete(category).where(eq(category.id, id));

		return { success: true };
	},

	autoSlug: async ({ request }) => {
		const data = await request.formData();
		const name = String(data.get('name') ?? '');
		return { slug: slugify(name) };
	},
};
