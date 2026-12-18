import { db } from '$lib/server/db';
import {
	mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag,
} from '$lib/server/db/schema';
import { asc, eq, and, sql } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';
import { FIELD_LIMITS } from '$lib/server/validate';

function cap(value: string | null, max: number): string | null {
	return value && value.length > max ? value.slice(0, max) : value;
}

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
		if (title.length > FIELD_LIMITS.title) return fail(400, { error: `Title too long (max ${FIELD_LIMITS.title}).` });

		const description = cap(data.get('description')?.toString().trim() || null, FIELD_LIMITS.description);
		const notes = cap(data.get('notes')?.toString().trim() || null, FIELD_LIMITS.notes);
		const albumId = data.get('album_id') ? Number(data.get('album_id')) : null;
		const creatorName = cap(data.get('creator_name')?.toString().trim() || null, FIELD_LIMITS.shortLabel);
		const creatorUrl = cap(data.get('creator_url')?.toString().trim() || null, FIELD_LIMITS.url);
		const sourceUrl = cap(data.get('source_url')?.toString().trim() || null, FIELD_LIMITS.url);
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

	removeSlide: async ({ params, request }: { params: { id: string }; request: Request }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const slideId = Number(data.get('slideId'));
		if (!slideId) return fail(400, { error: 'Invalid slide id.' });
		await db
			.delete(mediaItemImage)
			.where(and(eq(mediaItemImage.id, slideId), eq(mediaItemImage.itemId, id)));
		// Re-number remaining slides
		const remaining = await db
			.select()
			.from(mediaItemImage)
			.where(eq(mediaItemImage.itemId, id))
			.orderBy(asc(mediaItemImage.position));
		for (let i = 0; i < remaining.length; i++) {
			await db
				.update(mediaItemImage)
				.set({ position: i })
				.where(eq(mediaItemImage.id, remaining[i].id));
		}
		return { slideRemoved: true };
	},

	addSlide: async ({ params, request }: { params: { id: string }; request: Request }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const mediaUrl = data.get('mediaUrl')?.toString().trim();
		if (!mediaUrl) return fail(400, { error: 'Media URL is required.' });
		if (mediaUrl.length > FIELD_LIMITS.url) return fail(400, { error: 'Media URL too long.' });
		const [{ maxPos }] = await db
			.select({ maxPos: sql<number>`coalesce(max(position), -1)` })
			.from(mediaItemImage)
			.where(eq(mediaItemImage.itemId, id));
		await db.insert(mediaItemImage).values({
			itemId: id,
			mediaUrl,
			position: Number(maxPos) + 1,
		});
		// Ensure item mediaType is carousel
		await db.update(mediaItem).set({ mediaType: 'carousel' }).where(eq(mediaItem.id, id));
		return { slideAdded: true };
	},
};
