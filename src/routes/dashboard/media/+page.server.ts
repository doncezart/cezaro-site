import { db } from '$lib/server/db';
import { mediaItem, mediaAlbum } from '$lib/server/db/schema';
import { asc, desc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { deleteFromR2 } from '$lib/server/r2';

function urlToKey(url: string | null | undefined): string | null {
	if (!url) return null;
	try { return new URL(url).pathname.slice(1); } catch { return null; }
}

export const load = async () => {
	const [items, albums] = await Promise.all([
		db.select().from(mediaItem).orderBy(desc(mediaItem.createdAt)),
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
	]);
	return { items, albums };
};

export const actions = {
	delete: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });

		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item) return fail(404, { error: 'Not found.' });

		await db.delete(mediaItem).where(eq(mediaItem.id, id));

		const keysToDelete = [
			urlToKey(item.mediaUrl),
			urlToKey(item.thumbnailUrl),
			urlToKey(item.previewUrl),
		].filter((k): k is string => k !== null);
		await Promise.allSettled(keysToDelete.map((key) => deleteFromR2(key)));

		return { deleted: true };
	},

	toggleVisible: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const visible = data.get('visible') === 'true';
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.update(mediaItem).set({ visible: !visible }).where(eq(mediaItem.id, id));
		return { toggled: true };
	},
};
