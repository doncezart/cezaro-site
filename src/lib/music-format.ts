/** 214 → "3:34". */
export function formatDuration(sec: number | null | undefined): string {
	if (!sec || sec <= 0 || !isFinite(sec)) return '';
	const s = Math.round(sec);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Total length of a list of songs, as "1 hr 4 min" or "38 min". */
export function formatTotal(songs: { fullDuration: number | null }[]): string {
	const total = songs.reduce((t, s) => t + (s.fullDuration ?? 0), 0);
	if (total <= 0) return '';
	const min = Math.round(total / 60);
	return min >= 60 ? `${Math.floor(min / 60)} hr ${min % 60} min` : `${min} min`;
}
