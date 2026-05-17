import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';

export const load = async () => {
	const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
	return { albums };
};

export const actions = {
	delete: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.delete(mediaAlbum).where(eq(mediaAlbum.id, id));
		return { deleted: true };
	},

	moveUp: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
		const idx = albums.findIndex((a) => a.id === id);
		if (idx <= 0) return { moved: false };
		await db.update(mediaAlbum).set({ position: albums[idx - 1].position }).where(eq(mediaAlbum.id, id));
		await db.update(mediaAlbum).set({ position: albums[idx].position }).where(eq(mediaAlbum.id, albums[idx - 1].id));
		return { moved: true };
	},

	moveDown: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
		const idx = albums.findIndex((a) => a.id === id);
		if (idx < 0 || idx >= albums.length - 1) return { moved: false };
		await db.update(mediaAlbum).set({ position: albums[idx + 1].position }).where(eq(mediaAlbum.id, id));
		await db.update(mediaAlbum).set({ position: albums[idx].position }).where(eq(mediaAlbum.id, albums[idx + 1].id));
		return { moved: true };
	},
};
