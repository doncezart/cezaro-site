<script lang="ts">
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import type { SongWithSnippets } from '$lib/server/music-queries';

  /** One song as a row in a track list. `index` shows a track number instead of the cover. */
  let { song, index = undefined }: { song: SongWithSnippets; index?: number } = $props();

  let isCurrentSong = $derived(player.currentItem?.songId === song.id);
  let isPlaying = $derived(isCurrentSong && player.playing);

  function snippetItem(snippetIndex: number): SnippetWithSong {
    return { ...song.snippets[snippetIndex], song };
  }

  function handleSnippetPlay(i: number): void {
    const item = snippetItem(i);
    if (player.currentItem?.id === song.snippets[i].id) {
      player.toggle();
    } else {
      player.play(item);
    }
  }

  function isSnippetPlaying(i: number): boolean {
    return player.currentItem?.id === song.snippets[i]?.id && player.playing;
  }
</script>

{#snippet playGlyph(playing: boolean)}
  <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
    {#if playing}
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
    {:else}
      <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
    {/if}
  </svg>
{/snippet}

<div class="song-row" class:active={isCurrentSong}>
  {#if index !== undefined}
    <span class="num">
      {#if isPlaying}
        <span class="bars" aria-label="Playing"><i></i><i></i><i></i></span>
      {:else}
        {index}
      {/if}
    </span>
  {:else}
    <span class="cover">
      {#if song.thumbnailUrl}
        <img
          src={song.thumbnailUrl}
          alt=""
          loading="lazy"
          style={song.blurDataUrl ? `background-image:url('${song.blurDataUrl}');background-size:cover` : ''}
        />
      {:else}
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M8 14.5V5.2l7-1.7v9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
          <circle cx="6.2" cy="14.6" r="1.9" fill="currentColor" /><circle cx="13.2" cy="12.9" r="1.9" fill="currentColor" />
        </svg>
      {/if}
    </span>
  {/if}

  <span class="text">
    <span class="title">{song.title}</span>
    <span class="artist">{song.artist}{song.year ? `, ${song.year}` : ''}</span>
  </span>

  {#if song.moods.length > 0 || song.genres.length > 0}
    <span class="tags">
      {#each song.genres.slice(0, 2) as genre (genre)}
        <span class="tag">{genre}</span>
      {/each}
      {#each song.moods.slice(0, 2) as mood (mood)}
        <span class="tag mood">{mood}</span>
      {/each}
    </span>
  {/if}

  {#if song.snippets.length > 0}
    <span class="snippets">
      {#each song.snippets as snippet, i (snippet.id)}
        <button
          class="snippet"
          class:playing={isSnippetPlaying(i)}
          onclick={() => handleSnippetPlay(i)}
          aria-label="{isSnippetPlaying(i) ? 'Pause' : 'Play'} preview{song.snippets.length > 1 ? ` ${i + 1}` : ''}{snippet.label ? ': ' + snippet.label : ''}"
        >
          {@render playGlyph(isSnippetPlaying(i))}
          <span>{snippet.label || (song.snippets.length > 1 ? `Part ${i + 1}` : 'Preview')}</span>
        </button>
      {/each}
    </span>
  {/if}

  {#if song.externalUrl}
    <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" class="listen" aria-label="Listen to {song.title}" title="Listen">
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </a>
  {/if}
</div>

<style>
  /* A row in a track list, like a music app: cover, title and artist, tags,
     preview buttons, and a link out. */
  .song-row {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    padding: 10px 14px;
    font-family: 'Lexend', sans-serif;
    transition: background 120ms ease;
  }

  .song-row:hover {
    background: rgba(18, 21, 28, 0.03);
  }

  .song-row.active .title {
    color: #e5203e;
  }

  .cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    overflow: hidden;
    border-radius: 8px;
    background: linear-gradient(160deg, #ffe3e7, #ffc9d1);
    color: #e5203e;
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06);
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .num {
    display: grid;
    place-items: center;
    flex: none;
    width: 24px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--ui-faint);
  }

  /* Three bouncing bars where the number was, on the song that's playing. */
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
    animation: bar 900ms ease-in-out infinite alternate;
  }

  .bars i:nth-child(2) { animation-delay: -300ms; }
  .bars i:nth-child(3) { animation-delay: -600ms; }

  @keyframes bar {
    from { transform: scaleY(0.3); }
  }

  .bars i { transform-origin: bottom; }

  .text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .title,
  .artist {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-size: 14px;
    font-weight: 500;
    color: var(--ui-ink);
  }

  .artist {
    margin-top: 1px;
    font-size: 12.5px;
    color: var(--ui-muted);
  }

  .tags {
    display: flex;
    gap: 4px;
    flex: none;
  }

  .tag {
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--ui-fill);
    font-size: 11.5px;
    color: var(--ui-muted);
  }

  .tag.mood {
    background: rgba(229, 32, 62, 0.08);
    color: #c81b36;
  }

  .snippets {
    display: flex;
    gap: 6px;
    flex: none;
  }

  .snippet {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px 0 10px;
    border: 0;
    border-radius: 999px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 12.5px;
    color: var(--ui-ink);
    cursor: pointer;
    transition: background 120ms ease, color 120ms ease;
  }

  .snippet:hover {
    background: var(--ui-fill-hover);
  }

  .snippet.playing {
    background: #e5203e;
    color: #fff;
  }

  .snippet:focus-visible,
  .listen:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }

  .listen {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--ui-muted);
    transition: background 120ms ease, color 120ms ease;
  }

  .listen:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  @media (max-width: 900px) {
    .tags {
      display: none;
    }
  }

  @media (max-width: 540px) {
    .song-row {
      flex-wrap: wrap;
      gap: 10px 12px;
      padding: 10px 12px;
    }

    .snippets {
      order: 3;
      width: 100%;
      padding-left: 56px;
      flex-wrap: wrap;
    }
  }
</style>
