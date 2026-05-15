import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { siteLanguage } from '$lib/server/db/schema';
import { eq, asc } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ locals }) => {
	const languages = await db
		.select()
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(asc(siteLanguage.position));

	return {
		user: locals.user,
		languages
	};
};
