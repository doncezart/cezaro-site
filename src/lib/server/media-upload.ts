// src/lib/server/media-upload.ts
/**
 * Server-side image thumbnail generation for media items.
 */
import sharp from 'sharp';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { mediaItem } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { s3, assertTrustedMediaUrl } from '$lib/server/r2';

const FETCH_TIMEOUT_MS = 30_000;
const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MiB

async function fetchBuffer(url: string): Promise<Buffer> {
	assertTrustedMediaUrl(url);
	const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
	if (!res.ok) throw new Error(`Failed to fetch image: ${res.status} ${url}`);
	const len = Number(res.headers.get('content-length') ?? '0');
	if (len && len > MAX_IMAGE_BYTES) throw new Error(`Image too large: ${len} bytes`);
	const buf = Buffer.from(await res.arrayBuffer());
	if (buf.byteLength > MAX_IMAGE_BYTES) throw new Error(`Image too large: ${buf.byteLength} bytes`);
	return buf;
}

export async function generateImageThumbnailAsync(itemId: number, mediaUrl: string): Promise<void> {
	const original = await fetchBuffer(mediaUrl);

	const thumbnailBuf = await sharp(original)
		.resize({ width: 400, withoutEnlargement: true })
		.webp({ quality: 80 })
		.toBuffer();

	const blurBuf = await sharp(original)
		.resize({ width: 16, withoutEnlargement: true })
		.webp({ quality: 20 })
		.toBuffer();

	const blurDataUrl = `data:image/webp;base64,${blurBuf.toString('base64')}`;

	const thumbKey = `media/thumbs/${itemId}.webp`;

	await s3().send(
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
