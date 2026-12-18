import { db } from '$lib/server/db';
import { mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag } from '$lib/server/db/schema';
import { asc, sql } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';
import { FIELD_LIMITS } from '$lib/server/validate';

function cap(value: string | null, max: number): string | null {
	return value && value.length > max ? value.slice(0, max) : value;
}

export const load = async () => {
	const [albums, tags] = await Promise.all([
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
		db.select().from(mediaTag).orderBy(mediaTag.name),
	]);
	return { albums, tags };
};

function extractYoutubeId(input: string): string | null {
	const trimmed = input.trim();
	if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
	try {
		const url = new URL(trimmed);
		if (url.hostname.includes('youtube.com')) return url.searchParams.get('v');
		if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('?')[0];
	} catch { /* invalid URL */ }
	return null;
}

export const actions = {
	create: async ({ request }: { request: Request }) => {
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
		const visible = data.get('visible') === 'true';
		const tagIds = data.getAll('tags').map(Number).filter(Boolean);

		const youtubeInput = data.get('youtube_input')?.toString().trim() || null;
		const mediaTypeField = data.get('media_type')?.toString() || 'image';
		const mediaUrl = cap(data.get('media_url')?.toString().trim() || null, FIELD_LIMITS.url);
		const slideUrlsRaw = data.getAll('slide_urls');
		const slideUrls = slideUrlsRaw.map((s) => s.toString()).filter(Boolean);

		let mediaType: string;
		let finalMediaUrl: string | null = null;
		let youtubeId: string | null = null;

		if (youtubeInput) {
			const id = extractYoutubeId(youtubeInput);
			if (!id) return fail(400, { error: 'Invalid YouTube URL or ID.' });
			mediaType = 'youtube';
			youtubeId = id;
		} else if (slideUrls.length > 1) {
			mediaType = 'carousel';
		} else if (mediaTypeField === 'video') {
			mediaType = 'video';
			finalMediaUrl = mediaUrl;
			if (!finalMediaUrl) return fail(400, { error: 'Video URL is required.' });
		} else {
			mediaType = 'image';
			finalMediaUrl = mediaUrl;
			if (!finalMediaUrl) return fail(400, { error: 'Image URL is required.' });
		}

		const [newItem] = await db
			.insert(mediaItem)
			.values({
				title,
				description,
				notes,
				albumId,
				mediaType,
				mediaUrl: finalMediaUrl,
				youtubeId,
				sourceUrl,
				creatorName,
				creatorUrl,
				visible,
			})
			.returning({ id: mediaItem.id });

		if (mediaType === 'carousel' && slideUrls.length > 0) {
			await db.insert(mediaItemImage).values(
				slideUrls.map((url, i) => ({
					itemId: newItem.id,
					mediaUrl: url,
					position: i,
				})),
			);
		}

		if (tagIds.length > 0) {
			await db.insert(mediaItemTag).values(
				tagIds.map((tagId) => ({ itemId: newItem.id, tagId })),
			);
		}

		if (mediaType === 'image' && finalMediaUrl) {
			generateImageThumbnailAsync(newItem.id, finalMediaUrl).catch(console.error);
		}
		if (mediaType === 'video' && finalMediaUrl) {
			generateVideoPreviewAsync(newItem.id, finalMediaUrl).catch(console.error);
		}

		redirect(302, '/dashboard/media');
	},

	createAlbum: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const name = data.get('album_name')?.toString().trim();
		if (!name) return fail(400, { albumError: 'Name required.' });
		if (name.length > FIELD_LIMITS.shortLabel) return fail(400, { albumError: 'Name too long.' });
		const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
		const [{ maxPos }] = await db
			.select({ maxPos: sql<number>`coalesce(max(position), -1)` })
			.from(mediaAlbum);
		const [newAlbum] = await db
			.insert(mediaAlbum)
			.values({ name, slug, position: Number(maxPos) + 1 })
			.returning();
		return { newAlbum };
	},

	createTag: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const name = data.get('tag_name')?.toString().trim();
		if (!name) return fail(400, { tagError: 'Name required.' });
		if (name.length > FIELD_LIMITS.tagName) return fail(400, { tagError: 'Name too long.' });
		const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
		const rows = await db.insert(mediaTag).values({ name, slug }).onConflictDoNothing().returning();
		const newTag = rows[0] ?? null;
		return { newTag };
	},
};
