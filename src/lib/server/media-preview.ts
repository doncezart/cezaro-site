// src/lib/server/media-preview.ts
/**
 * Server-side preview MP4 generation for media video items.
 * Generates a 5-second, 720p (long edge), muted, H.264 MP4 with faststart.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { mediaItem } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { s3, assertTrustedMediaUrl } from '$lib/server/r2';

const execFileAsync = promisify(execFile);
const FFMPEG_TIMEOUT_MS = 120_000;

async function buildPreviewMp4(videoUrl: string): Promise<Buffer> {
	assertTrustedMediaUrl(videoUrl);
	const tmpDir = await mkdtemp(join(tmpdir(), 'media-prev-'));
	try {
		const output = join(tmpDir, 'preview.mp4');
		await execFileAsync(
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
			{ timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 },
		);
		return await readFile(output);
	} finally {
		await rm(tmpDir, { recursive: true, force: true });
	}
}

export async function generateVideoPreviewAsync(itemId: number, videoUrl: string): Promise<void> {
	const buf = await buildPreviewMp4(videoUrl);
	const key = `media/previews/${itemId}.mp4`;

	await s3().send(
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
