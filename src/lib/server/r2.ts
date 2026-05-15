import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { env } from '$env/dynamic/private';

function makeS3(): S3Client {
	return new S3Client({
		endpoint: env.R2_ENDPOINT,
		region: 'auto',
		credentials: {
			accessKeyId: env.R2_ACCESS_KEY_ID,
			secretAccessKey: env.R2_SECRET_ACCESS_KEY
		}
	});
}

export async function uploadToR2(key: string, body: Buffer, contentType: string): Promise<void> {
	const s3 = makeS3();
	await s3.send(
		new PutObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: key,
			Body: body,
			ContentType: contentType
		})
	);
}

export async function deleteFromR2(key: string): Promise<void> {
	const s3 = makeS3();
	await s3.send(
		new DeleteObjectCommand({
			Bucket: env.R2_BUCKET_NAME,
			Key: key
		})
	);
}

export function r2PublicUrl(key: string): string {
	return `${env.R2_PUBLIC_URL}/${key}`;
}
