import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { song } from '$lib/server/db/schema';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, '/login');
	return {};
};

export const actions: Actions = {
	default: async ({ locals }) => {
		if (!locals.user) return fail(401);
		const [created] = await db
			.insert(song)
			.values({ title: 'Untitled', artist: '', moods: [], genres: [] })
			.returning({ id: song.id });
		redirect(303, `/dashboard/music/${created.id}`);
	},
};
