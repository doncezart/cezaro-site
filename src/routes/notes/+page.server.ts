import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { siteLanguage } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
	const [first] = await db
		.select({ code: siteLanguage.code })
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(siteLanguage.position)
		.limit(1);

	throw redirect(307, `/notes/${first?.code ?? 'en'}`);
};
