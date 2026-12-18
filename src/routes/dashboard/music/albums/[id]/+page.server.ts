import { error, fail, redirect } from '@sveltejs/kit';
import { eq, and, asc } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { musicAlbum, musicAlbumSong, song } from '$lib/server/db/schema';
import { FIELD_LIMITS } from '$lib/server/validate';

export const load: PageServerLoad = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw error(404, 'Album not found');

  const [album] = await db.select().from(musicAlbum).where(eq(musicAlbum.id, id));
  if (!album) throw error(404, 'Album not found');

  const joins = await db.select().from(musicAlbumSong)
    .where(eq(musicAlbumSong.albumId, id))
    .orderBy(asc(musicAlbumSong.trackNumber));

  const albumSongIds = joins.map((j) => j.songId);
  const allSongs = await db.select().from(song).orderBy(asc(song.title));

  return { album, joins, albumSongIds, allSongs };
};

export const actions: Actions = {
  save: async ({ request, params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });

    const data = await request.formData();
    const title = data.get('title')?.toString().trim();
    if (!title) return fail(400, { error: 'Title is required.' });
    if (title.length > FIELD_LIMITS.title) return fail(400, { error: 'Title too long.' });

    const artist = (data.get('artist')?.toString().trim() || null);
    const yearRaw = data.get('year')?.toString().trim();
    const year = yearRaw ? Number(yearRaw) : null;

    await db.update(musicAlbum).set({
      title,
      artist: artist ? artist.slice(0, FIELD_LIMITS.shortLabel) : null,
      year,
      thumbnailUrl: data.get('thumbnail_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      blurDataUrl: data.get('blur_data_url')?.toString().trim().slice(0, FIELD_LIMITS.url * 4) || null,
      spotifyUrl: data.get('spotify_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      appleMusicUrl: data.get('apple_music_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      youtubeUrl: data.get('youtube_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      tidalUrl: data.get('tidal_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      soundcloudUrl: data.get('soundcloud_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
      bandcampUrl: data.get('bandcamp_url')?.toString().trim().slice(0, FIELD_LIMITS.url) || null,
    }).where(eq(musicAlbum.id, id));

    return { saved: true };
  },

  addSong: async ({ request, params }) => {
    const albumId = Number(params.id);
    if (!Number.isInteger(albumId) || albumId <= 0) return fail(400, { error: 'Invalid id.' });

    const data = await request.formData();
    const songId = Number(data.get('song_id'));
    const trackNumber = Number(data.get('track_number') ?? 0);
    if (!Number.isInteger(songId) || songId <= 0) return fail(400, { error: 'Invalid song id.' });

    const existing = await db.select().from(musicAlbumSong)
      .where(and(eq(musicAlbumSong.albumId, albumId), eq(musicAlbumSong.songId, songId)));
    if (existing.length === 0) {
      await db.insert(musicAlbumSong).values({ albumId, songId, trackNumber });
    }
    return {};
  },

  removeSong: async ({ request, params }) => {
    const albumId = Number(params.id);
    const data = await request.formData();
    const songId = Number(data.get('song_id'));
    if (!Number.isInteger(songId) || songId <= 0) return fail(400, { error: 'Invalid song id.' });
    await db.delete(musicAlbumSong)
      .where(and(eq(musicAlbumSong.albumId, albumId), eq(musicAlbumSong.songId, songId)));
    return {};
  },

  delete: async ({ params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(400, { error: 'Invalid id.' });
    await db.delete(musicAlbum).where(eq(musicAlbum.id, id));
    throw redirect(302, '/dashboard/music');
  },
};
