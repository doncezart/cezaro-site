import type { Song, SongSnippet } from '$lib/server/db/schema';

export type SnippetWithSong = SongSnippet & { song: Song };

// ── Module-level reactive state ───────────────────────────────────────────────
let currentItem = $state<SnippetWithSong | null>(null);
let playing = $state(false);
/** Seconds elapsed within the current clip file (0 → clip duration). */
let clipTimeSec = $state(0);
/** Full clip duration in seconds (read from the audio element). */
let clipDurationSec = $state(0);

// Queue state (for album preview playback)
let queue = $state<SnippetWithSong[]>([]);
let queueIndex = $state(0);
/** When true, each queue item plays only albumPreviewOffset* range. */
let queuePreviewMode = $state(false);

let audioEl: HTMLAudioElement | null = null;

// ── Derived ───────────────────────────────────────────────────────────────────
/** Current position mapped back to the original song's timeline (seconds). */
const fullSongTimeSec = $derived(
  currentItem ? currentItem.startSec + clipTimeSec : 0,
);

// ── Internal helpers ──────────────────────────────────────────────────────────
function resolvePreviewStart(item: SnippetWithSong): number {
  return item.albumPreviewOffsetStart ?? 0;
}

function resolvePreviewEnd(item: SnippetWithSong): number {
  return item.albumPreviewOffsetEnd ?? (item.endSec - item.startSec);
}

function loadItem(item: SnippetWithSong, offsetStart = 0): void {
  if (!audioEl) return;
  currentItem = item;
  clipTimeSec = 0;
  clipDurationSec = 0;
  audioEl.src = item.cdnUrl;
  audioEl.load();
  audioEl.addEventListener(
    'canplay',
    () => {
      if (offsetStart > 0) audioEl!.currentTime = offsetStart;
      audioEl!.play().then(() => { playing = true; }).catch(() => { playing = false; });
    },
    { once: true },
  );
}

// ── Public store object ───────────────────────────────────────────────────────
export const player = {
  get currentItem() { return currentItem; },
  get playing() { return playing; },
  get clipTimeSec() { return clipTimeSec; },
  get clipDurationSec() { return clipDurationSec; },
  get fullSongTimeSec() { return fullSongTimeSec; },
  get queuePreviewMode() { return queuePreviewMode; },
  get queue() { return queue; },
  get queueIndex() { return queueIndex; },

  register(el: HTMLAudioElement): void {
    audioEl = el;

    el.addEventListener('timeupdate', () => {
      clipTimeSec = el.currentTime;

      // Album preview: stop clip at albumPreviewOffsetEnd and advance queue
      if (queuePreviewMode && currentItem) {
        const previewEnd = resolvePreviewEnd(currentItem);
        if (el.currentTime >= previewEnd) {
          player.nextInQueue();
        }
      }
    });

    el.addEventListener('durationchange', () => {
      clipDurationSec = isFinite(el.duration) ? el.duration : 0;
    });

    el.addEventListener('ended', () => {
      if (queue.length > 0 && queueIndex < queue.length - 1) {
        player.nextInQueue();
      } else {
        playing = false;
        clipTimeSec = 0;
        queue = [];
        queuePreviewMode = false;
      }
    });
  },

  /** Play a single snippet (not queued). */
  play(item: SnippetWithSong): void {
    queue = [];
    queuePreviewMode = false;
    queueIndex = 0;
    loadItem(item);
  },

  /** Play an ordered list of snippets (album preview mode). */
  playQueue(items: SnippetWithSong[], previewMode: boolean): void {
    if (items.length === 0) return;
    queue = items;
    queueIndex = 0;
    queuePreviewMode = previewMode;
    const first = items[0];
    loadItem(first, previewMode ? resolvePreviewStart(first) : 0);
  },

  nextInQueue(): void {
    if (queueIndex >= queue.length - 1) {
      playing = false;
      return;
    }
    queueIndex += 1;
    const next = queue[queueIndex];
    loadItem(next, queuePreviewMode ? resolvePreviewStart(next) : 0);
  },

  pause(): void {
    audioEl?.pause();
    playing = false;
  },

  toggle(): void {
    if (!currentItem || !audioEl) return;
    if (playing) {
      audioEl.pause();
      playing = false;
    } else {
      audioEl.play().then(() => { playing = true; }).catch(() => {});
    }
  },

  /** Seek within the current clip (fraction 0–1 of the clip, not the full song). */
  seekClip(fraction: number): void {
    if (!audioEl || !clipDurationSec) return;
    audioEl.currentTime = fraction * clipDurationSec;
    clipTimeSec = audioEl.currentTime;
  },
};
