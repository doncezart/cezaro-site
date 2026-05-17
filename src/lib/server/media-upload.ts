// src/lib/server/media-upload.ts
/**
 * Server-side image thumbnail generation for media items.
 *
 * Fetches the original image from R2, resizes it to 400px wide WebP,
 * generates a 16px base64 blur placeholder, uploads both to R2,
 * and writes the URLs back to the media_item DB row.
 *
 * Designed for fire-and-forget invocation from form actions:
 *   generateImageThumbnailAsync(itemId, mediaUrl).catch(console.error);
 */
import sharp from 'sharp';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { mediaItem } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

function makeS3(): S3Client {
	return new S3Client({
		region: 'auto',
		endpoint: env.R2_ENDPOINT,
		credentials: {
			accessKeyId: env.R2_ACCESS_KEY_ID,
			secretAccessKey: env.R2_SECRET_ACCESS_KEY,
		},
	});
}

async function fetchBuffer(url: string): Promise<Buffer> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Failed to fetch image: ${res.status} ${url}`);
	return Buffer.from(await res.arrayBuffer());
}

/**
 * Generate a 400px-wide WebP thumbnail for an image media item.
 * Also generates a 16px base64 blur placeholder for progressive loading.
 * Uploads both to R2, writes back to DB.
 *
 * @param itemId  - DB id of the media_item row
 * @param mediaUrl - Public CDN URL of the original image
 */
export async function generateImageThumbnailAsync(itemId: number, mediaUrl: string): Promise<void> {
	const original = await fetchBuffer(mediaUrl);

	// Thumbnail: 400px wide, WebP, quality 80
	const thumbnailBuf = await sharp(original)
		.resize({ width: 400, withoutEnlargement: true })
		.webp({ quality: 80 })
		.toBuffer();

	// Blur placeholder: 16px wide, WebP, very low quality, base64 inline
	const blurBuf = await sharp(original)
		.resize({ width: 16, withoutEnlargement: true })
		.webp({ quality: 20 })
		.toBuffer();

	const blurDataUrl = `data:image/webp;base64,${blurBuf.toString('base64')}`;

	const s3 = makeS3();
	const thumbKey = `media/thumbs/${itemId}.webp`;

	await s3.send(
		new PutObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: thumbKey,
			Body: thumbnailBuf,
			ContentType: 'image/webp',
		}),
	);

	const thumbnailUrl = `${env.R2_PUBLIC_URL}/${thumbKey}`;

	await db
		.update(mediaItem)
		.set({ thumbnailUrl, blurDataUrl, updatedAt: new Date() })
		.where(eq(mediaItem.id, itemId));
}
