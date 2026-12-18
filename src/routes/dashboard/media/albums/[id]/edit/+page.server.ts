import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { eq, ne, and } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';

export const load = async ({ params }: { params: { id: string } }) => {
	const id = Number(params.id);
	const [album] = await db.select().from(mediaAlbum).where(eq(mediaAlbum.id, id));
	if (!album) error(404, 'Album not found');
	return { album };
};

export const actions = {
	save: async ({ request, params }: { request: Request; params: { id: string } }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });
		const slug = data.get('slug')?.toString().trim();
		if (!slug) return fail(400, { error: 'Slug is required.' });
		const description = data.get('description')?.toString().trim() || null;
		const externalUrl = data.get('externalUrl')?.toString().trim() || null;
		const [conflict] = await db
			.select({ id: mediaAlbum.id })
			.from(mediaAlbum)
			.where(and(eq(mediaAlbum.slug, slug), ne(mediaAlbum.id, id)));
		if (conflict) return fail(409, { error: `Slug "${slug}" is already in use by another album.` });
		await db.update(mediaAlbum).set({ name, slug, description, externalUrl }).where(eq(mediaAlbum.id, id));
		redirect(302, '/dashboard/media/albums');
	},

	checkSlug: async ({ request, params }: { request: Request; params: { id: string } }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const slug = data.get('slug')?.toString().trim();
		if (!slug) return { available: true };
		const [existing] = await db
			.select({ id: mediaAlbum.id })
			.from(mediaAlbum)
			.where(and(eq(mediaAlbum.slug, slug), ne(mediaAlbum.id, id)));
		if (existing) return fail(409, { conflict: true });
		return { available: true };
	},
};
