// src/lib/server/media-queries.ts
import { db } from '$lib/server/db';
import {
	mediaAlbum,
	mediaItem,
	mediaItemImage,
	mediaTag,
	mediaItemTag,
	type MediaAlbum,
	type MediaItem,
	type MediaTag,
} from '$lib/server/db/schema';
import { eq, asc, desc, inArray, and, count } from 'drizzle-orm';
import { error } from '@sveltejs/kit';

export type AlbumWithCount = MediaAlbum & { itemCount: number; coverUrl: string | null };

export type MediaItemFull = MediaItem & {
	images: string[];           // carousel slide URLs (ordered)
	tags: MediaTag[];
};

/** All albums ordered by position, with item counts. */
export async function loadAlbums(): Promise<AlbumWithCount[]> {
	const albums = await db
		.select()
		.from(mediaAlbum)
		.orderBy(asc(mediaAlbum.position));

	if (albums.length === 0) return [];

	const albumIds = albums.map((a) => a.id);
	const counts = await db
		.select({ albumId: mediaItem.albumId, n: count() })
		.from(mediaItem)
		.where(and(inArray(mediaItem.albumId, albumIds), eq(mediaItem.visible, true)))
		.groupBy(mediaItem.albumId);

	const countMap = new Map(counts.map((c) => [c.albumId, Number(c.n)]));

	// Grab the first visible item's thumbnail per album for the folder cover
	const covers = await db
		.select({ albumId: mediaItem.albumId, thumbnailUrl: mediaItem.thumbnailUrl, mediaUrl: mediaItem.mediaUrl })
		.from(mediaItem)
		.where(and(inArray(mediaItem.albumId, albumIds), eq(mediaItem.visible, true)))
		.orderBy(asc(mediaItem.albumId), desc(mediaItem.createdAt));

	const coverMap = new Map<number, string | null>();
	for (const row of covers) {
		if (row.albumId !== null && !coverMap.has(row.albumId)) {
			coverMap.set(row.albumId, row.thumbnailUrl ?? row.mediaUrl ?? null);
		}
	}

	return albums.map((a) => ({ ...a, itemCount: countMap.get(a.id) ?? 0, coverUrl: coverMap.get(a.id) ?? null }));
}

/** Single album by slug. Throws 404 if not found. */
export async function loadAlbum(slug: string): Promise<MediaAlbum> {
	const [album] = await db
		.select()
		.from(mediaAlbum)
		.where(eq(mediaAlbum.slug, slug));

	if (!album) error(404, `Album "${slug}" not found`);
	return album;
}

/** All visible items in an album, with carousel images and tags attached. */
export async function loadAlbumItems(albumId: number): Promise<MediaItemFull[]> {
	const items = await db
		.select()
		.from(mediaItem)
		.where(and(eq(mediaItem.albumId, albumId), eq(mediaItem.visible, true)))
		.orderBy(desc(mediaItem.createdAt));

	if (items.length === 0) return [];

	const ids = items.map((i) => i.id);

	const [imageRows, tagRows] = await Promise.all([
		db
			.select()
			.from(mediaItemImage)
			.where(inArray(mediaItemImage.itemId, ids))
			.orderBy(asc(mediaItemImage.position)),
		db
			.select({ itemId: mediaItemTag.itemId, tagId: mediaItemTag.tagId })
			.from(mediaItemTag)
			.where(inArray(mediaItemTag.itemId, ids)),
	]);

	const tagIds = [...new Set(tagRows.map((r) => r.tagId))];
	const allTags =
		tagIds.length > 0
			? await db
					.select()
					.from(mediaTag)
					.where(inArray(mediaTag.id, tagIds))
			: [];

	const tagById = new Map(allTags.map((t) => [t.id, t]));

	const imagesByItem = new Map<number, string[]>();
	for (const row of imageRows) {
		const arr = imagesByItem.get(row.itemId) ?? [];
		arr.push(row.mediaUrl);
		imagesByItem.set(row.itemId, arr);
	}

	const tagsByItem = new Map<number, MediaTag[]>();
	for (const row of tagRows) {
		const tag = tagById.get(row.tagId);
		if (!tag) continue;
		const arr = tagsByItem.get(row.itemId) ?? [];
		arr.push(tag);
		tagsByItem.set(row.itemId, arr);
	}

	return items.map((item) => ({
		...item,
		images: imagesByItem.get(item.id) ?? [],
		tags: tagsByItem.get(item.id) ?? [],
	}));
}

/** All tags that appear on at least one visible item in a given album. */
export async function loadAlbumTags(albumId: number): Promise<MediaTag[]> {
	const itemIds = (
		await db
			.select({ id: mediaItem.id })
			.from(mediaItem)
			.where(and(eq(mediaItem.albumId, albumId), eq(mediaItem.visible, true)))
	).map((r) => r.id);

	if (itemIds.length === 0) return [];

	const tagIds = [
		...new Set(
			(
				await db
					.select({ tagId: mediaItemTag.tagId })
					.from(mediaItemTag)
					.where(inArray(mediaItemTag.itemId, itemIds))
			).map((r) => r.tagId),
		),
	];

	if (tagIds.length === 0) return [];

	return db.select().from(mediaTag).where(inArray(mediaTag.id, tagIds)).orderBy(asc(mediaTag.name));
}
