import { db } from '$lib/server/db';
import {
	mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag,
} from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';

export const load = async ({ params }: { params: { id: string } }) => {
	const id = Number(params.id);
	if (!id) error(404, 'Not found');

	const [[item], albums, tags, images, itemTagRows] = await Promise.all([
		db.select().from(mediaItem).where(eq(mediaItem.id, id)),
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
		db.select().from(mediaTag).orderBy(mediaTag.name),
		db.select().from(mediaItemImage).where(eq(mediaItemImage.itemId, id)).orderBy(asc(mediaItemImage.position)),
		db.select().from(mediaItemTag).where(eq(mediaItemTag.itemId, id)),
	]);

	if (!item) error(404, 'Media item not found');

	return {
		item,
		albums,
		tags,
		images,
		selectedTagIds: itemTagRows.map((r) => r.tagId),
	};
};

export const actions = {
	save: async ({ request, params }: { request: Request; params: { id: string } }) => {
		const id = Number(params.id);
		if (!id) return fail(400, { error: 'Invalid id.' });

		const data = await request.formData();

		const title = data.get('title')?.toString().trim();
		if (!title) return fail(400, { error: 'Title is required.' });

		const description = data.get('description')?.toString().trim() || null;
		const notes = data.get('notes')?.toString().trim() || null;
		const albumId = data.get('album_id') ? Number(data.get('album_id')) : null;
		const creatorName = data.get('creator_name')?.toString().trim() || null;
		const creatorUrl = data.get('creator_url')?.toString().trim() || null;
		const sourceUrl = data.get('source_url')?.toString().trim() || null;
		const visible = data.get('visible') !== 'false';
		const tagIds = data.getAll('tags').map(Number).filter(Boolean);

		await db.update(mediaItem)
			.set({ title, description, notes, albumId, creatorName, creatorUrl, sourceUrl, visible, updatedAt: new Date() })
			.where(eq(mediaItem.id, id));

		await db.delete(mediaItemTag).where(eq(mediaItemTag.itemId, id));
		if (tagIds.length > 0) {
			await db.insert(mediaItemTag).values(tagIds.map((tagId) => ({ itemId: id, tagId })));
		}

		redirect(302, '/dashboard/media');
	},

	regenerateThumbnail: async ({ params }: { params: { id: string } }) => {
		const id = Number(params.id);
		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item || !item.mediaUrl) return fail(400, { error: 'No media URL to process.' });
		generateImageThumbnailAsync(id, item.mediaUrl).catch(console.error);
		return { regenerating: true };
	},

	regeneratePreview: async ({ params }: { params: { id: string } }) => {
		const id = Number(params.id);
		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item || !item.mediaUrl) return fail(400, { error: 'No media URL to process.' });
		generateVideoPreviewAsync(id, item.mediaUrl).catch(console.error);
		return { regenerating: true };
	},
};
