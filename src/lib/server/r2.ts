import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { env } from '$env/dynamic/private';

let _client: S3Client | null = null;

export function s3(): S3Client {
	if (_client) return _client;
	_client = new S3Client({
		endpoint: env.R2_ENDPOINT,
		region: 'auto',
		credentials: {
			accessKeyId: env.R2_ACCESS_KEY_ID,
			secretAccessKey: env.R2_SECRET_ACCESS_KEY,
		},
		requestChecksumCalculation: 'WHEN_REQUIRED',
		responseChecksumValidation: 'WHEN_REQUIRED',
	});
	return _client;
}

export async function uploadToR2(key: string, body: Buffer, contentType: string): Promise<void> {
	await s3().send(
		new PutObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: key,
			Body: body,
			ContentType: contentType,
		}),
	);
}

export async function deleteFromR2(key: string): Promise<void> {
	await s3().send(
		new DeleteObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: key,
		}),
	);
}

export function r2PublicUrl(key: string): string {
	return `${env.R2_PUBLIC_URL}/${key}`;
}

/**
 * Pure helper — throws if `url` is not within `basePublicUrl` over https.
 * Exported for unit-testability; production code should call `assertTrustedMediaUrl`.
 */
export function checkTrustedMediaUrl(url: string, basePublicUrl: string): void {
	if (!basePublicUrl) throw new Error('R2_PUBLIC_URL is not configured');
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		throw new Error(`Invalid media URL: ${url}`);
	}
	if (parsed.protocol !== 'https:') {
		throw new Error(`Refusing non-https media URL: ${url}`);
	}
	const baseParsed = new URL(basePublicUrl);
	if (parsed.host !== baseParsed.host) {
		throw new Error(`Refusing media URL outside R2 public host: ${parsed.host}`);
	}
	const basePath = baseParsed.pathname.replace(/\/$/, '');
	if (basePath && !parsed.pathname.startsWith(basePath + '/')) {
		throw new Error(`Refusing media URL outside R2 public path: ${parsed.pathname}`);
	}
}

/**
 * Validate that `url` points at our own R2 public bucket over https.
 * Use this BEFORE handing a URL to ffmpeg/ffprobe/fetch to defeat SSRF.
 */
export function assertTrustedMediaUrl(url: string): void {
	checkTrustedMediaUrl(url, env.R2_PUBLIC_URL);
}
