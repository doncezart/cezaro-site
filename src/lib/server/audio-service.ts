import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, unlink, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { uploadToR2, r2PublicUrl, assertTrustedMediaUrl } from '$lib/server/r2';

const execFileAsync = promisify(execFile);
const FFMPEG_TIMEOUT_MS = 120_000;

/**
 * Get the duration of an audio file in seconds using ffprobe.
 * @param sourceUrl - Public URL of the audio file on R2 (or any reachable URL)
 */
export async function getAudioDuration(sourceUrl: string): Promise<number> {
	assertTrustedMediaUrl(sourceUrl);
	const { stdout } = await execFileAsync(
		'ffprobe',
		[
			'-v', 'quiet',
			'-print_format', 'json',
			'-show_streams',
			'-select_streams', 'a:0',
			sourceUrl,
		],
		{ timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
	);
	const data = JSON.parse(stdout) as { streams?: Array<{ duration?: string }> };
	const dur = parseFloat(data.streams?.[0]?.duration ?? '0');
	if (!isFinite(dur)) throw new Error(`ffprobe returned non-finite duration for ${sourceUrl}`);
	return dur;
}

/**
 * Cut a segment from a source audio file using ffmpeg.
 * Returns the path to a temporary MP3 file.
 * Caller must delete the temp file when done.
 *
 * @param sourceUrl - HTTP URL of the source audio (R2 or other CDN)
 * @param startSec  - Start time in seconds
 * @param endSec    - End time in seconds
 */
export async function cutAudioSegment(
	sourceUrl: string,
	startSec: number,
	endSec: number,
): Promise<string> {
	assertTrustedMediaUrl(sourceUrl);
	const duration = endSec - startSec;
	if (duration <= 0) throw new Error(`Invalid segment: startSec=${startSec}, endSec=${endSec}`);

	const tmpPath = join(tmpdir(), `aurora-snippet-${randomBytes(8).toString('hex')}.mp3`);

	await execFileAsync(
		'ffmpeg',
		[
			'-ss', String(startSec),
			'-i', sourceUrl,
			'-t', String(duration),
			'-acodec', 'libmp3lame',
			'-q:a', '4',
			'-y',
			tmpPath,
		],
		{ timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
	);

	return tmpPath;
}

/**
 * Cut a song snippet from its full-length CDN file and upload the clip to R2.
 * Returns the public CDN URL of the uploaded snippet.
 *
 * @param songId    - DB song id (used for the R2 key namespace)
 * @param sourceUrl - R2 URL of the full-length song file
 * @param startSec  - Start of the snippet in the original song (seconds)
 * @param endSec    - End of the snippet in the original song (seconds)
 */
export async function cutAndUploadSnippet(
	songId: number,
	sourceUrl: string,
	startSec: number,
	endSec: number,
): Promise<string> {
	const tmpPath = await cutAudioSegment(sourceUrl, startSec, endSec);
	try {
		const buf = await readFile(tmpPath);
		const key = `music/snippets/${songId}-${startSec}-${endSec}-${randomBytes(4).toString('hex')}.mp3`;
		await uploadToR2(key, buf, 'audio/mpeg');
		return r2PublicUrl(key);
	} finally {
		await unlink(tmpPath).catch(() => {});
	}
}
