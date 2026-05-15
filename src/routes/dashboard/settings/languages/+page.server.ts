import { db } from '$lib/server/db';
import { siteLanguage, noteTranslation } from '$lib/server/db/schema';
import { eq, asc, count, max } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	const languages = await db
		.select()
		.from(siteLanguage)
		.orderBy(asc(siteLanguage.position));
	return { languages };
};

export const actions: Actions = {
	add: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '').trim().toLowerCase();
		const name = String(data.get('name') ?? '').trim();

		if (!code || !name) {
			return fail(400, { error: 'Language code and name are required.' });
		}
		if (!/^[a-z]{2,5}$/.test(code)) {
			return fail(400, { error: 'Code must be 2–5 lowercase ASCII letters (e.g. "en", "ro", "fr").' });
		}

		const [{ maxPos }] = await db
			.select({ maxPos: max(siteLanguage.position) })
			.from(siteLanguage);

		await db
			.insert(siteLanguage)
			.values({ code, name, enabled: true, position: (maxPos ?? -1) + 1 })
			.onConflictDoNothing();

		return { success: true };
	},

	toggle: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '');
		const enabled = data.get('enabled') === 'true';

		await db.update(siteLanguage).set({ enabled }).where(eq(siteLanguage.code, code));
		return { success: true };
	},

	delete: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '');

		const [{ translationCount }] = await db
			.select({ translationCount: count() })
			.from(noteTranslation)
			.where(eq(noteTranslation.lang, code));

		if (translationCount > 0) {
			return fail(409, {
				error: `Cannot delete "${code}": ${translationCount} note translation(s) exist in this language. Remove them first.`
			});
		}

		await db.delete(siteLanguage).where(eq(siteLanguage.code, code));
		return { success: true };
	}
};
