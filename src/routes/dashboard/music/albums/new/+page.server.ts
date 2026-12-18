import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { musicAlbum } from '$lib/server/db/schema';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, '/login');
	return {};
};

export const actions: Actions = {
	default: async ({ locals }) => {
		if (!locals.user) return fail(401);
		const [created] = await db
			.insert(musicAlbum)
			.values({ title: 'Untitled Album' })
			.returning({ id: musicAlbum.id });
		redirect(303, `/dashboard/music/albums/${created.id}`);
	},
};
