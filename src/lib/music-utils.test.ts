import { describe, it, expect } from 'vitest';
import {
  filterSongs,
  collectMoodsGenres,
  snippetHighlights,
  type SongLike,
  type SnippetLike,
} from './music-utils.js';

const makeSong = (overrides: Partial<SongLike> = {}): SongLike => ({
  title: 'Test Song',
  artist: 'Test Artist',
  moods: [],
  genres: [],
  ...overrides,
});

describe('filterSongs', () => {
  it('returns all songs when filter is empty', () => {
    const songs = [makeSong(), makeSong({ title: 'Other' })];
    expect(filterSongs(songs, { query: '', moods: [], genres: [], artist: '' })).toHaveLength(2);
  });

  it('filters by title substring (case-insensitive)', () => {
    const songs = [makeSong({ title: 'Hello World' }), makeSong({ title: 'Goodbye' })];
    expect(filterSongs(songs, { query: 'hello', moods: [], genres: [], artist: '' })).toHaveLength(1);
  });

  it('filters by artist exact match (case-insensitive)', () => {
    const songs = [makeSong({ artist: 'Radiohead' }), makeSong({ artist: 'Blur' })];
    const result = filterSongs(songs, { query: '', moods: [], genres: [], artist: 'radiohead' });
    expect(result).toHaveLength(1);
    expect(result[0].artist).toBe('Radiohead');
  });

  it('filters by mood — OR within moods', () => {
    const songs = [
      makeSong({ moods: ['chill', 'focus'] }),
      makeSong({ moods: ['energetic'] }),
    ];
    expect(filterSongs(songs, { query: '', moods: ['chill'], genres: [], artist: '' })).toHaveLength(1);
  });

  it('filters by genre — OR within genres', () => {
    const songs = [
      makeSong({ genres: ['electronic', 'ambient'] }),
      makeSong({ genres: ['rock'] }),
    ];
    expect(filterSongs(songs, { query: '', moods: [], genres: ['ambient'], artist: '' })).toHaveLength(1);
  });

  it('AND-combines query + mood + genre + artist filters', () => {
    const songs = [
      makeSong({ title: 'Chill', artist: 'A', moods: ['chill'], genres: ['ambient'] }),
      makeSong({ title: 'Chill', artist: 'B', moods: ['chill'], genres: ['ambient'] }),
    ];
    const result = filterSongs(songs, { query: 'Chill', moods: ['chill'], genres: ['ambient'], artist: 'a' });
    expect(result).toHaveLength(1);
    expect(result[0].artist).toBe('A');
  });

  it('does not mutate the original array', () => {
    const songs = [makeSong(), makeSong({ title: 'Other' })];
    const copy = [...songs];
    filterSongs(songs, { query: 'xyz', moods: [], genres: [], artist: '' });
    expect(songs).toEqual(copy);
  });
});

describe('collectMoodsGenres', () => {
  it('returns empty arrays for an empty song list', () => {
    expect(collectMoodsGenres([])).toEqual({ moods: [], genres: [], artists: [] });
  });

  it('deduplicates and sorts moods/genres/artists alphabetically', () => {
    const songs = [
      makeSong({ artist: 'Blur', moods: ['chill', 'focus'], genres: ['rock', 'ambient'] }),
      makeSong({ artist: 'Blur', moods: ['chill', 'energetic'], genres: ['ambient', 'jazz'] }),
    ];
    const result = collectMoodsGenres(songs);
    expect(result.moods).toEqual(['chill', 'energetic', 'focus']);
    expect(result.genres).toEqual(['ambient', 'jazz', 'rock']);
    expect(result.artists).toEqual(['Blur']);
  });
});

describe('snippetHighlights', () => {
  it('returns empty array if no snippets', () => {
    expect(snippetHighlights([], 240)).toEqual([]);
  });

  it('returns [0,1] for a snippet spanning the whole song', () => {
    const snippets: SnippetLike[] = [{ startSec: 0, endSec: 240 }];
    const result = snippetHighlights(snippets, 240);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ startFrac: 0, endFrac: 1 });
  });

  it('computes fractional positions correctly', () => {
    const snippets: SnippetLike[] = [{ startSec: 60, endSec: 120 }];
    const result = snippetHighlights(snippets, 240);
    expect(result[0]).toEqual({ startFrac: 0.25, endFrac: 0.5 });
  });

  it('clamps fractions to [0, 1]', () => {
    const snippets: SnippetLike[] = [{ startSec: -10, endSec: 300 }];
    const result = snippetHighlights(snippets, 240);
    expect(result[0].startFrac).toBe(0);
    expect(result[0].endFrac).toBe(1);
  });

  it('returns 0 values if fullDuration is 0', () => {
    const snippets: SnippetLike[] = [{ startSec: 10, endSec: 30 }];
    const result = snippetHighlights(snippets, 0);
    expect(result[0]).toEqual({ startFrac: 0, endFrac: 0 });
  });
});
