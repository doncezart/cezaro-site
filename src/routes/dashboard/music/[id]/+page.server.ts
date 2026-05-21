import { error, fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { song, songSnippet } from '$lib/server/db/schema';
import { cutAndUploadSnippet, getAudioDuration } from '$lib/server/audio-service';
import { uploadToR2, r2PublicUrl } from '$lib/server/r2';
import { loadSongWithSnippets } from '$lib/server/music-queries';

export const load: PageServerLoad = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw error(404, 'Song not found');
  const s = await loadSongWithSnippets(id);
  if (!s) throw error(404, 'Song not found');
  return { song: s };
};

export const actions: Actions = {
  save: async ({ request, params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });

    const data = await request.formData();
    const title = data.get('title')?.toString().trim();
    if (!title) return fail(400, { error: 'Title is required.' });

    const artist = data.get('artist')?.toString().trim() ?? '';
    const albumVal = data.get('album')?.toString().trim() || null;
    const yearRaw = data.get('year')?.toString().trim();
    const year = yearRaw ? Number(yearRaw) : null;
    const externalUrl = data.get('external_url')?.toString().trim() || null;
    const thumbnailUrl = data.get('thumbnail_url')?.toString().trim() || null;
    const blurDataUrl = data.get('blur_data_url')?.toString().trim() || null;
    const moods = (data.get('moods')?.toString() ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const genres = (data.get('genres')?.toString() ?? '').split(',').map((s) => s.trim()).filter(Boolean);

    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2100)) {
      return fail(400, { error: 'Year must be 1900–2100.' });
    }

    await db.update(song).set({ title, artist, album: albumVal, year, externalUrl, thumbnailUrl, blurDataUrl, moods, genres }).where(eq(song.id, id));
    return { saved: true };
  },

  uploadAudio: async ({ request, params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });

    const data = await request.formData();
    const file = data.get('audio') as File | null;
    if (!file || file.size === 0) return fail(400, { error: 'No file provided.' });

    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/flac', 'audio/aac', 'audio/x-m4a'];
    if (!allowedTypes.includes(file.type)) {
      return fail(400, { error: `Unsupported audio type: ${file.type}` });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `music/full/${id}/${Date.now()}-${safeName}`;
    const buf = Buffer.from(await file.arrayBuffer());
    await uploadToR2(key, buf, file.type);
    const fileUrl = r2PublicUrl(key);

    const fullDuration = await getAudioDuration(fileUrl);
    await db.update(song).set({ fileUrl, fullDuration: Math.round(fullDuration) }).where(eq(song.id, id));
    return { uploaded: true };
  },

  addSnippet: async ({ request, params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });

    const data = await request.formData();
    const startSec = Number(data.get('start_sec'));
    const endSec = Number(data.get('end_sec'));
    const label = data.get('label')?.toString().trim() || null;
    const albumPreviewOffsetStart = data.get('preview_start') ? Number(data.get('preview_start')) : null;
    const albumPreviewOffsetEnd = data.get('preview_end') ? Number(data.get('preview_end')) : null;

    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) {
      return fail(400, { error: 'Invalid start/end seconds.' });
    }

    const [row] = await db.select({ fileUrl: song.fileUrl }).from(song).where(eq(song.id, id));
    if (!row?.fileUrl) return fail(400, { error: 'Upload full audio first.' });

    const cdnUrl = await cutAndUploadSnippet(id, row.fileUrl, startSec, endSec);

    const existing = await db.select().from(songSnippet).where(eq(songSnippet.songId, id));
    await db.insert(songSnippet).values({
      songId: id,
      startSec,
      endSec,
      cdnUrl,
      label,
      albumPreviewOffsetStart,
      albumPreviewOffsetEnd,
      displayOrder: existing.length,
    });

    return { snippetAdded: true };
  },

  deleteSnippet: async ({ request }) => {
    const data = await request.formData();
    const snippetId = Number(data.get('snippet_id'));
    if (!Number.isInteger(snippetId) || snippetId <= 0) return fail(400, { error: 'Invalid snippet id.' });
    await db.delete(songSnippet).where(eq(songSnippet.id, snippetId));
    return {};
  },

  delete: async ({ params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });
    await db.delete(song).where(eq(song.id, id));
    throw redirect(302, '/dashboard/music');
  },
};
