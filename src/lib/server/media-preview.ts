// src/lib/server/media-preview.ts
/**
 * Server-side preview MP4 generation for media video items.
 *
 * Ported from doncezart/src/lib/server/generatePreview.js.
 * Generates a 5-second, 720p (long edge), muted, H.264 MP4 with faststart.
 * Uploads to R2, writes the URL back to the media_item DB row.
 *
 * Designed for fire-and-forget invocation from form actions:
 *   generateVideoPreviewAsync(itemId, videoUrl).catch(console.error);
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

/**
 * Generates a 5s, 720p, muted H.264 preview MP4 from the first 5 seconds
 * of the source video. Uses long-edge=720 so both landscape and portrait
 * videos are handled correctly.
 */
function buildPreviewMp4(videoUrl: string): Buffer {
	const tmpDir = mkdtempSync(join(tmpdir(), 'media-prev-'));
	try {
		const output = join(tmpDir, 'preview.mp4');
		execFileSync(
			'ffmpeg',
			[
				'-y',
				'-t', '5',
				'-i', videoUrl,
				'-vf', "scale='if(gte(iw,ih),720,-2)':'if(gte(iw,ih),-2,720)':flags=lanczos",
				'-an',
				'-c:v', 'libx264',
				'-preset', 'fast',
				'-crf', '23',
				'-movflags', '+faststart',
				'-pix_fmt', 'yuv420p',
				output,
			],
			{ stdio: 'pipe' },
		);
		return readFileSync(output);
	} finally {
		rmSync(tmpDir, { recursive: true, force: true });
	}
}

/**
 * Generate a hover-preview MP4 for a video media item and persist it.
 * Safe to call without awaiting — all errors are surfaced only in logs.
 *
 * @param itemId   - DB id of the media_item row
 * @param videoUrl - Public CDN URL of the video
 */
export async function generateVideoPreviewAsync(itemId: number, videoUrl: string): Promise<void> {
	const buf = buildPreviewMp4(videoUrl);
	const key = `media/previews/${itemId}.mp4`;

	const s3 = makeS3();
	await s3.send(
		new PutObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: key,
			Body: buf,
			ContentType: 'video/mp4',
		}),
	);

	const previewUrl = `${env.R2_PUBLIC_URL}/${key}?v=${Date.now()}`;

	await db
		.update(mediaItem)
		.set({ previewUrl, updatedAt: new Date() })
		.where(eq(mediaItem.id, itemId));
}
