import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { fail, redirect } from '@sveltejs/kit';
import { sql, eq } from 'drizzle-orm';

function slugify(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const actions = {
	create: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });

		const slug = data.get('slug')?.toString().trim() || slugify(name);
		const description = data.get('description')?.toString().trim() || null;
		const externalUrl = data.get('externalUrl')?.toString().trim() || null;

		const [existing] = await db.select({ id: mediaAlbum.id }).from(mediaAlbum).where(eq(mediaAlbum.slug, slug));
		if (existing) return fail(409, { error: `Slug "${slug}" is already in use by another album.` });

		const [{ maxPos }] = await db
			.select({ maxPos: sql<number>`coalesce(max(position), -1)` })
			.from(mediaAlbum);

		await db.insert(mediaAlbum).values({ name, slug, description, externalUrl, position: Number(maxPos) + 1 });
		redirect(302, '/dashboard/media/albums');
	},

	checkSlug: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const slug = data.get('slug')?.toString().trim();
		if (!slug) return { available: true };
		const [existing] = await db.select({ id: mediaAlbum.id }).from(mediaAlbum).where(eq(mediaAlbum.slug, slug));
		if (existing) return fail(409, { conflict: true });
		return { available: true };
	},
};
