import { db } from '$lib/server/db';
import {
	song,
	songSnippet,
	musicAlbum,
	musicAlbumSong,
	type Song,
	type SongSnippet,
	type MusicAlbum,
	type MusicAlbumSong,
} from '$lib/server/db/schema';
import { eq, asc, inArray } from 'drizzle-orm';

export type SongWithSnippets = Song & { snippets: SongSnippet[] };
export type AlbumWithSongs = MusicAlbum & { songs: (SongWithSnippets & { trackNumber: number })[] };

/** Load all songs with their snippets, ordered by createdAt descending. */
export async function loadAllSongsWithSnippets(): Promise<SongWithSnippets[]> {
	const songs = await db.select().from(song).orderBy(asc(song.createdAt));
	if (songs.length === 0) return [];

	const songIds = songs.map((s) => s.id);
	const snippets = await db
		.select()
		.from(songSnippet)
		.where(inArray(songSnippet.songId, songIds))
		.orderBy(asc(songSnippet.displayOrder));

	const snippetMap = new Map<number, SongSnippet[]>();
	for (const snippet of snippets) {
		const arr = snippetMap.get(snippet.songId) ?? [];
		arr.push(snippet);
		snippetMap.set(snippet.songId, arr);
	}

	return songs.map((s) => ({ ...s, snippets: snippetMap.get(s.id) ?? [] }));
}

/** Load a single song with its snippets. Returns null if not found. */
export async function loadSongWithSnippets(id: number): Promise<SongWithSnippets | null> {
	const [s] = await db.select().from(song).where(eq(song.id, id));
	if (!s) return null;

	const snippets = await db
		.select()
		.from(songSnippet)
		.where(eq(songSnippet.songId, id))
		.orderBy(asc(songSnippet.displayOrder));

	return { ...s, snippets };
}

/** Load all albums with their songs (including snippets), ordered by createdAt ascending. */
export async function loadAllAlbumsWithSongs(): Promise<AlbumWithSongs[]> {
	const albums = await db.select().from(musicAlbum).orderBy(asc(musicAlbum.createdAt));
	if (albums.length === 0) return [];

	const albumIds = albums.map((a) => a.id);
	const albumSongRows = await db
		.select()
		.from(musicAlbumSong)
		.where(inArray(musicAlbumSong.albumId, albumIds))
		.orderBy(asc(musicAlbumSong.trackNumber));

	const songIds = [...new Set(albumSongRows.map((r) => r.songId))];
	if (songIds.length === 0) {
		return albums.map((a) => ({ ...a, songs: [] }));
	}

	const songsWithSnippets = await loadAllSongsWithSnippets().then((ss) =>
		ss.filter((s) => songIds.includes(s.id)),
	);
	const songMap = new Map(songsWithSnippets.map((s) => [s.id, s]));

	return albums.map((album) => {
		const rows = albumSongRows.filter((r) => r.albumId === album.id);
		const songs = rows
			.map((r) => {
				const s = songMap.get(r.songId);
				if (!s) return null;
				return { ...s, trackNumber: r.trackNumber };
			})
			.filter((s): s is SongWithSnippets & { trackNumber: number } => s !== null);
		return { ...album, songs };
	});
}

/** Load a single album with its songs and snippets. Returns null if not found. */
export async function loadAlbumWithSongs(id: number): Promise<AlbumWithSongs | null> {
	const [album] = await db.select().from(musicAlbum).where(eq(musicAlbum.id, id));
	if (!album) return null;

	const albumSongRows = await db
		.select()
		.from(musicAlbumSong)
		.where(eq(musicAlbumSong.albumId, id))
		.orderBy(asc(musicAlbumSong.trackNumber));

	if (albumSongRows.length === 0) return { ...album, songs: [] };

	const songIds = albumSongRows.map((r) => r.songId);
	const songs = await Promise.all(songIds.map((sid) => loadSongWithSnippets(sid)));

	const orderedSongs = albumSongRows
		.map((r) => {
			const s = songs.find((s) => s?.id === r.songId);
			if (!s) return null;
			return { ...s, trackNumber: r.trackNumber };
		})
		.filter((s): s is SongWithSnippets & { trackNumber: number } => s !== null);

	return { ...album, songs: orderedSongs };
}
