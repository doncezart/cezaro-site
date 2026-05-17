import { db } from '$lib/server/db';
import { mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag } from '$lib/server/db/schema';
import { asc } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';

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
	default: async ({ request }: { request: Request }) => {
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

		const youtubeInput = data.get('youtube_input')?.toString().trim() || null;
		const mediaTypeField = data.get('media_type')?.toString() || 'image';
		const mediaUrl = data.get('media_url')?.toString().trim() || null;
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
};
