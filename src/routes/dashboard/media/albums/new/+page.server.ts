import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';

function slugify(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const actions = {
	default: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });

		const slug = data.get('slug')?.toString().trim() || slugify(name);
		const description = data.get('description')?.toString().trim() || null;

		const [{ maxPos }] = await db
			.select({ maxPos: sql<number>`coalesce(max(position), -1)` })
			.from(mediaAlbum);

		await db.insert(mediaAlbum).values({ name, slug, description, position: Number(maxPos) + 1 });
		redirect(302, '/dashboard/media/albums');
	},
};
