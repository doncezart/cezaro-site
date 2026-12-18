// src/routes/api/media/presign/+server.ts
import { json, error } from '@sveltejs/kit';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';
import { s3 } from '$lib/server/r2';

const ALLOWED_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MiB hard ceiling

function slugifyFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const POST = async ({ request, locals }: RequestEvent) => {
  // Auth guard
  if (!locals.user) {
    error(401, 'Unauthorized');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    error(400, 'Invalid JSON body');
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as Record<string, unknown>).filename !== 'string' ||
    typeof (body as Record<string, unknown>).contentType !== 'string'
  ) {
    error(400, 'Missing filename or contentType');
  }

  const { filename, contentType, contentLength } = body as {
    filename: string;
    contentType: string;
    contentLength?: number;
  };

  if (!ALLOWED_TYPES.has(contentType)) {
    error(400, `Content type "${contentType}" is not allowed`);
  }

  const size = typeof contentLength === 'number' ? contentLength : NaN;
  if (!isFinite(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
    error(400, `Invalid contentLength (must be 1..${MAX_UPLOAD_BYTES})`);
  }

  const ts = Date.now();
  const safe = slugifyFilename(filename);
  const key = `media/${ts}-${safe}`;

  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });

  const presignedUrl = await getSignedUrl(s3(), command, { expiresIn: 900 }); // 15 min

  return json({
    presignedUrl,
    key,
    publicUrl: `${env.R2_PUBLIC_URL}/${key}`,
  });
};
