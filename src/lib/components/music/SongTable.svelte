<script lang="ts">
  /**
   * A list of songs as a music app shows them: a play button where the
   * number or cover is, title and artist, genre, year, length.
   *
   * Playing a row queues the whole table from that song (each song's first
   * preview), so next and previous in the player walk the list. Songs with
   * more than one preview show them as small buttons to play a specific one.
   */
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import type { SongWithSnippets } from '$lib/server/music-queries';
  import { formatDuration } from '$lib/music-format';

  let {
    songs,
    numbered = false,
    showHeader = true
  }: { songs: SongWithSnippets[]; numbered?: boolean; showHeader?: boolean } = $props();

  let playable = $derived(songs.filter((s) => s.snippets.length > 0));
  let queue = $derived<SnippetWithSong[]>(playable.map((s) => ({ ...s.snippets[0], song: s })));

  function isCurrent(song: SongWithSnippets) {
    return player.currentItem?.songId === song.id;
  }

  function playRow(song: SongWithSnippets) {
    if (isCurrent(song)) {
      player.toggle();
      return;
    }
    const i = playable.findIndex((s) => s.id === song.id);
    if (i >= 0) player.playQueue(queue, false, i);
  }

  function playSnippet(song: SongWithSnippets, i: number) {
    const snip = song.snippets[i];
    if (player.currentItem?.id === snip.id) player.toggle();
    else player.play({ ...snip, song });
  }
</script>

{#snippet glyph(kind: 'play' | 'pause')}
  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    {#if kind === 'pause'}
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
    {:else}
      <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
    {/if}
  </svg>
{/snippet}

<div class="table" class:numbered role="table" aria-label="Songs">
  {#if showHeader}
    <div class="head" role="row">
      <span role="columnheader" class="c-lead">{numbered ? '#' : ''}</span>
      <span role="columnheader" class="c-title">Title</span>
      <span role="columnheader" class="c-genre">Genre</span>
      <span role="columnheader" class="c-year">Year</span>
      <span role="columnheader" class="c-previews"></span>
      <span role="columnheader" class="c-time" aria-label="Length">
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.4" />
          <path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </span>
      <span role="columnheader" class="c-link"></span>
    </div>
  {/if}

  {#each songs as song, i (song.id)}
    {@const current = isCurrent(song)}
    {@const playing = current && player.playing}
    <div class="row" class:current role="row">
      <span class="c-lead" role="cell">
        {#if numbered}
          <span class="num">
            {#if playing}
              <span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>
            {:else}
              {i + 1}
            {/if}
          </span>
        {:else}
          <span class="cover">
            {#if song.thumbnailUrl}
              <img src={song.thumbnailUrl} alt="" loading="lazy" />
            {:else}
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <path d="M8 14.5V5.2l7-1.7v9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
                <circle cx="6.2" cy="14.6" r="1.9" fill="currentColor" /><circle cx="13.2" cy="12.9" r="1.9" fill="currentColor" />
              </svg>
            {/if}
          </span>
        {/if}
        {#if song.snippets.length > 0}
          <button class="play" onclick={() => playRow(song)} aria-label="{playing ? 'Pause' : 'Play'} {song.title}">
            {@render glyph(playing ? 'pause' : 'play')}
          </button>
        {/if}
      </span>

      <span class="c-title" role="cell">
        <span class="title">{song.title}</span>
        <span class="artist">{song.artist}</span>
      </span>

      <span class="c-genre" role="cell">{song.genres[0] ?? ''}</span>
      <span class="c-year" role="cell">{song.year ?? ''}</span>

      <span class="c-previews" role="cell">
        {#if song.snippets.length > 1}
          {#each song.snippets as snip, si (snip.id)}
            {@const on = player.currentItem?.id === snip.id && player.playing}
            <button class="pill" class:on onclick={() => playSnippet(song, si)} aria-label="{on ? 'Pause' : 'Play'} {snip.label || `part ${si + 1}`} of {song.title}">
              {@render glyph(on ? 'pause' : 'play')}
              {snip.label || `Part ${si + 1}`}
            </button>
          {/each}
        {/if}
      </span>

      <span class="c-time" role="cell">{formatDuration(song.fullDuration)}</span>

      <span class="c-link" role="cell">
        {#if song.externalUrl}
          <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" aria-label="Listen to the full {song.title}" title="Full song">
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </a>
        {/if}
      </span>
    </div>
  {/each}
</div>

<style>
  /* One grid for the whole table; each row borrows its columns (subgrid),
     so a row with preview buttons lines up with the rows without. */
  .table {
    --cols: 44px minmax(0, 2.4fr) minmax(0, 1fr) 56px auto 52px 32px;
    display: grid;
    grid-template-columns: var(--cols);
    column-gap: 14px;
    font-family: 'Lexend', sans-serif;
  }

  .head,
  .row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    padding: 0 10px;
  }

  .head {
    height: 32px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--ui-line);
    font-size: 12px;
    color: var(--ui-faint);
  }

  .head .c-time {
    display: flex;
    justify-content: flex-end;
  }

  .row {
    min-height: 56px;
    border-radius: 10px;
    font-size: 13px;
    color: var(--ui-muted);
    transition: background 100ms ease;
  }

  /* Alternate rows a touch darker, like a desktop music library. */
  .row:nth-child(even of .row) {
    background: rgba(18, 21, 28, 0.022);
  }

  .row:hover {
    background: rgba(18, 21, 28, 0.055);
  }

  .row.current {
    background: rgba(229, 32, 62, 0.08);
  }

  /* ── Lead column: number or cover, with the play button over it ── */
  .c-lead {
    position: relative;
    display: grid;
    place-items: center;
    height: 40px;
  }

  .num {
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--ui-faint);
  }

  .cover {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    overflow: hidden;
    border-radius: 7px;
    background: linear-gradient(160deg, #ffe3e7, #ffc9d1);
    color: #e5203e;
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06);
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .play {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--ui-ink);
    cursor: pointer;
    opacity: 0;
    transition: opacity 100ms ease;
  }

  .table:not(.numbered) .play {
    background: rgba(12, 14, 20, 0.45);
    color: #fff;
  }

  .row:hover .play,
  .row.current .play,
  .play:focus-visible {
    opacity: 1;
  }

  .numbered .row:hover .num,
  .numbered .row.current .num {
    visibility: hidden;
  }

  .numbered .row.current .play {
    color: #e5203e;
  }

  .play:focus-visible {
    outline: 2px solid #2563eb;
  }

  .bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 12px;
  }

  .bars i {
    width: 3px;
    height: 100%;
    border-radius: 1px;
    background: #e5203e;
    transform-origin: bottom;
    animation: bar 800ms ease-in-out infinite alternate;
  }

  .bars i:nth-child(2) { animation-delay: -270ms; }
  .bars i:nth-child(3) { animation-delay: -540ms; }

  @keyframes bar {
    from { transform: scaleY(0.25); }
  }

  /* ── Text columns ── */
  .c-title {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .title,
  .artist,
  .c-genre {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-size: 14px;
    font-weight: 500;
    color: var(--ui-ink);
  }

  .current .title {
    color: #e5203e;
  }

  .artist {
    margin-top: 1px;
    font-size: 12.5px;
  }

  .c-year,
  .c-time {
    font-variant-numeric: tabular-nums;
  }

  .c-time {
    text-align: right;
  }

  .c-previews {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 10px 0 8px;
    border: 0;
    border-radius: 999px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: var(--ui-ink);
    white-space: nowrap;
    cursor: pointer;
  }

  .pill:hover {
    background: var(--ui-fill-hover);
  }

  .pill.on {
    background: #e5203e;
    color: #fff;
  }

  .c-link a {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--ui-faint);
    opacity: 0;
    transition: opacity 100ms ease, background 100ms ease;
  }

  .row:hover .c-link a,
  .c-link a:focus-visible {
    opacity: 1;
  }

  .c-link a:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  /* Touch: covers always show their play button; numbered lists keep the
     numbers, and tapping one plays it. */
  @media (hover: none) {
    .table:not(.numbered) .play,
    .c-link a {
      opacity: 1;
    }
  }

  /* Medium: drop genre and year. Narrow: title and length only. */
  @media (max-width: 1100px) {
    .table {
      --cols: 44px minmax(0, 1fr) auto 52px 32px;
    }

    .c-genre,
    .c-year {
      display: none;
    }
  }

  @media (max-width: 640px) {
    .table {
      --cols: 44px minmax(0, 1fr) 44px;
    }

    .head {
      display: none;
    }

    .table {
      column-gap: 12px;
    }

    .row {
      padding: 0 6px;
    }

    .c-previews,
    .c-link {
      display: none;
    }
  }
</style>
