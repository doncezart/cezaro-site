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
			slug: category.slug,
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

	// Build rich category list
	const catMap = Object.fromEntries(categories.map((c) => [c.id, { ...c, names: {} as Record<string, string> }]));
	for (const t of translations) {
		if (catMap[t.categoryId]) {
			(catMap[t.categoryId].names as Record<string, string>)[t.lang] = t.name;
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
		const slug = String(data.get('slug') ?? '').trim();
		const parentId = data.get('parentId') ? Number(data.get('parentId')) : null;
		const position = Number(data.get('position') ?? 0);

		if (!slug) return fail(400, { error: 'Slug is required' });

		const languages = await db
			.select({ code: siteLanguage.code })
			.from(siteLanguage)
			.where(eq(siteLanguage.enabled, true));

		const [existing] = await db.select({ id: category.id }).from(category).where(eq(category.slug, slug));
		if (existing) return fail(409, { error: 'Slug already in use' });

		const [newCat] = await db
			.insert(category)
			.values({ slug, parentId, position })
			.returning({ id: category.id });

		const nameValues = languages.map((l) => {
			const name = String(data.get(`name_${l.code}`) ?? '').trim() || slug;
			return { categoryId: newCat.id, lang: l.code, name };
		});
		await db.insert(categoryTranslation).values(nameValues);

		return { success: true };
	},

	update: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const slug = String(data.get('slug') ?? '').trim();
		const parentId = data.get('parentId') ? Number(data.get('parentId')) : null;
		const position = Number(data.get('position') ?? 0);

		if (!id || !slug) return fail(400, { error: 'id and slug required' });

		// Guard: a category cannot be its own parent or create a cycle (basic check)
		if (parentId === id) return fail(400, { error: 'A category cannot be its own parent' });

		const languages = await db
			.select({ code: siteLanguage.code })
			.from(siteLanguage)
			.where(eq(siteLanguage.enabled, true));

		await db.update(category).set({ slug, parentId, position }).where(eq(category.id, id));

		for (const l of languages) {
			const name = String(data.get(`name_${l.code}`) ?? '').trim() || slug;
			const [existing] = await db
				.select({ id: categoryTranslation.id })
				.from(categoryTranslation)
				.where(and(eq(categoryTranslation.categoryId, id), eq(categoryTranslation.lang, l.code)));

			if (existing) {
				await db.update(categoryTranslation).set({ name }).where(eq(categoryTranslation.id, existing.id));
			} else {
				await db.insert(categoryTranslation).values({ categoryId: id, lang: l.code, name });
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
