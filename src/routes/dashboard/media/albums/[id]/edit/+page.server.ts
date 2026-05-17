import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';

export const load = async ({ params }: { params: { id: string } }) => {
	const id = Number(params.id);
	const [album] = await db.select().from(mediaAlbum).where(eq(mediaAlbum.id, id));
	if (!album) error(404, 'Album not found');
	return { album };
};

export const actions = {
	default: async ({ request, params }: { request: Request; params: { id: string } }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });
		const slug = data.get('slug')?.toString().trim();
		if (!slug) return fail(400, { error: 'Slug is required.' });
		const description = data.get('description')?.toString().trim() || null;
		await db.update(mediaAlbum).set({ name, slug, description }).where(eq(mediaAlbum.id, id));
		redirect(302, '/dashboard/media/albums');
	},
};
