# Media App — Plan 4: Thumbnail & Preview Generation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prerequisite:** Plan 1 (Schema) complete. The `media_item` table has `thumbnail_url`, `blur_data_url`, and `preview_url` columns. `sharp` and `@aws-sdk/client-s3` are already installed.

**Goal:** Create two fire-and-forget async server utilities:
1. `media-upload.ts` — sharp image thumbnail + blur placeholder, invoked after an image/carousel is created
2. `media-preview.ts` — ffmpeg 5s muted H.264 preview MP4, invoked after a video item is created

Both utilities write results back to the `media_item` DB row. They are designed for fire-and-forget invocation from form actions (`generateImageThumbnailAsync(id, url).catch(console.error)`).

**Tech Stack:** `sharp`, `node:child_process`, `node:fs`, `node:os`, `@aws-sdk/client-s3`, Drizzle ORM

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/lib/server/media-upload.ts` | Create | Sharp image thumbnail + blur placeholder |
| `src/lib/server/media-preview.ts` | Create | ffmpeg video preview MP4 generation |

---

### Task 1: Image thumbnail generation

**Files:**
- Create: `src/lib/server/media-upload.ts`

- [ ] **Step 1: Create the file**

```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -20
```

Expected: no output.

---

### Task 2: Video preview generation

**Files:**
- Create: `src/lib/server/media-preview.ts`

- [ ] **Step 1: Create the file**

```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -20
```

Expected: no output.

---

### Task 3: Verify ffmpeg is on PATH

- [ ] **Step 1: Check ffmpeg path and version**

```bash
which ffmpeg && ffmpeg -version 2>&1 | head -3
```

Expected: `/usr/bin/ffmpeg` and a version line. If ffmpeg is not installed, install it:

```bash
sudo apt-get install -y ffmpeg
```

---

### Task 4: Commit

- [ ] **Step 1: Commit generation utilities**

```bash
cd /home/cezar/ceza.ro-site && git add \
  src/lib/server/media-upload.ts \
  src/lib/server/media-preview.ts \
  && git commit -m "feat(media): image thumbnail and video preview generation utilities"
```
