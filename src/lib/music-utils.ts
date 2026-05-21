/** Minimal shape required for filtering. */
export type SongLike = {
  title: string;
  artist: string;
  moods: string[];
  genres: string[];
};

/** Minimal shape required for snippet highlight computation. */
export type SnippetLike = {
  startSec: number;
  endSec: number;
};

export type SongFilter = {
  query: string;   // case-insensitive substring on title
  artist: string;  // case-insensitive exact match on artist (empty = all)
  moods: string[]; // OR within moods; AND with other filters
  genres: string[];
};

export type SnippetHighlight = {
  startFrac: number; // 0–1 fraction of fullDuration
  endFrac: number;
};

export function filterSongs<T extends SongLike>(songs: T[], filter: SongFilter): T[] {
  const q = filter.query.trim().toLowerCase();
  const a = filter.artist.trim().toLowerCase();
  return songs.filter((s) => {
    if (q && !s.title.toLowerCase().includes(q)) return false;
    if (a && s.artist.toLowerCase() !== a) return false;
    if (filter.moods.length > 0 && !filter.moods.some((m) => s.moods.includes(m))) return false;
    if (filter.genres.length > 0 && !filter.genres.some((g) => s.genres.includes(g))) return false;
    return true;
  });
}

export function collectMoodsGenres<T extends SongLike>(
  songs: T[],
): { moods: string[]; genres: string[]; artists: string[] } {
  return {
    moods: [...new Set(songs.flatMap((s) => s.moods))].sort(),
    genres: [...new Set(songs.flatMap((s) => s.genres))].sort(),
    artists: [...new Set(songs.map((s) => s.artist))].sort(),
  };
}

/**
 * Convert an array of snippet time ranges to [0,1] fractions of the full song duration.
 * Used to render highlighted zones on the custom progress bar.
 */
export function snippetHighlights(snippets: SnippetLike[], fullDuration: number): SnippetHighlight[] {
  if (fullDuration <= 0) return snippets.map(() => ({ startFrac: 0, endFrac: 0 }));
  return snippets.map((s) => ({
    startFrac: Math.max(0, Math.min(1, s.startSec / fullDuration)),
    endFrac: Math.max(0, Math.min(1, s.endSec / fullDuration)),
  }));
}
