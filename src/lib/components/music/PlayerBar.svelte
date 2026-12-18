<script lang="ts">
  /**
   * The Music app's player, across the bottom of the window: what's playing,
   * the transport controls with the song's progress, and a link to the full
   * song. It stays on screen with nothing playing, like a music app's does.
   */
  import { player } from '$lib/stores/player.svelte';
  import SnippetProgressBar from '$lib/components/music/SnippetProgressBar.svelte';
  import { formatDuration } from '$lib/music-format';

  let item = $derived(player.currentItem);
  let song = $derived(item?.song ?? null);
  let fullDuration = $derived(song?.fullDuration ?? 0);
  let elapsed = $derived(player.fullSongTimeSec);
</script>

{#snippet transportIcon(kind: 'play' | 'pause' | 'prev' | 'next')}
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    {#if kind === 'play'}
      <path d="M6 3.6v12.8a1.1 1.1 0 0 0 1.68.94l10.2-6.4a1.1 1.1 0 0 0 0-1.88L7.68 2.66A1.1 1.1 0 0 0 6 3.6Z" fill="currentColor" />
    {:else if kind === 'pause'}
      <rect x="4.5" y="3" width="4" height="14" rx="1.3" fill="currentColor" />
      <rect x="11.5" y="3" width="4" height="14" rx="1.3" fill="currentColor" />
    {:else if kind === 'prev'}
      <path d="M16.5 4.6v10.8a.9.9 0 0 1-1.4.75L8.4 11.2v4.3a1 1 0 0 1-2 0v-11a1 1 0 0 1 2 0v4.3l6.7-4.95a.9.9 0 0 1 1.4.75Z" fill="currentColor" />
    {:else}
      <path d="M3.5 4.6v10.8a.9.9 0 0 0 1.4.75l6.7-4.95v4.3a1 1 0 0 0 2 0v-11a1 1 0 0 0-2 0v4.3L4.9 3.85a.9.9 0 0 0-1.4.75Z" fill="currentColor" />
    {/if}
  </svg>
{/snippet}

<div class="player" class:idle={!song}>
  <!-- Now playing -->
  <div class="now">
    <span class="cover">
      {#if song?.thumbnailUrl}
        <img src={song.thumbnailUrl} alt="" />
      {:else}
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M8 14.5V5.2l7-1.7v9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
          <circle cx="6.2" cy="14.6" r="1.9" fill="currentColor" /><circle cx="13.2" cy="12.9" r="1.9" fill="currentColor" />
        </svg>
      {/if}
    </span>
    <span class="text">
      {#if song}
        <span class="title">{song.title}</span>
        <span class="artist">{song.artist}{item?.label ? ` · ${item.label}` : ''}</span>
      {:else}
        <span class="title muted">Not playing</span>
        <span class="artist">Pick a song to hear a preview</span>
      {/if}
    </span>
  </div>

  <!-- Controls and progress -->
  <div class="center">
    <div class="controls">
      <button class="ctl" onclick={() => player.prevInQueue()} disabled={!song} aria-label="Previous">
        {@render transportIcon('prev')}
      </button>
      <button class="ctl play" onclick={() => player.toggle()} disabled={!song} aria-label={player.playing ? 'Pause' : 'Play'}>
        {@render transportIcon(player.playing ? 'pause' : 'play')}
      </button>
      <button class="ctl" onclick={() => player.nextInQueue()} disabled={!player.hasNext} aria-label="Next">
        {@render transportIcon('next')}
      </button>
    </div>
    <div class="progress">
      <span class="time">{song ? formatDuration(elapsed) || '0:00' : ''}</span>
      <span class="bar">
        {#if item && song}
          <SnippetProgressBar snippets={[item]} {fullDuration} />
        {:else}
          <span class="bar-idle"></span>
        {/if}
      </span>
      <span class="time">{formatDuration(fullDuration)}</span>
    </div>
  </div>

  <!-- Full song -->
  <div class="extra">
    {#if song?.externalUrl}
      <a class="full" href={song.externalUrl} target="_blank" rel="noopener noreferrer">
        Full song
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </a>
    {/if}
  </div>
</div>

<style>
  .player {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1fr);
    align-items: center;
    gap: 20px;
    height: 76px;
    padding: 0 18px 0 14px;
    border-top: 1px solid var(--ui-line);
    background: rgba(252, 252, 253, 0.82);
    font-family: 'Lexend', sans-serif;
  }

  .now {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 48px;
    height: 48px;
    overflow: hidden;
    border-radius: 9px;
    background: linear-gradient(160deg, #ffe3e7, #ffc9d1);
    color: #e5203e;
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 4px 12px rgba(18, 21, 28, 0.12);
  }

  .idle .cover {
    background: var(--ui-fill);
    color: var(--ui-faint);
    box-shadow: none;
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .title,
  .artist {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--ui-ink);
  }

  .title.muted {
    color: var(--ui-muted);
  }

  .artist {
    margin-top: 1px;
    font-size: 12.5px;
    color: var(--ui-muted);
  }

  .center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .ctl {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--ui-ink);
    cursor: pointer;
    transition: background 120ms ease, transform 120ms ease, opacity 120ms ease;
  }

  .ctl:hover:not(:disabled) {
    background: var(--ui-fill);
  }

  .ctl:active:not(:disabled) {
    transform: scale(0.92);
  }

  .ctl:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .ctl.play {
    width: 38px;
    height: 38px;
    background: var(--ui-ink);
    color: #fff;
  }

  .ctl.play:hover:not(:disabled) {
    background: #e5203e;
  }

  .ctl.play :global(svg) {
    width: 17px;
    height: 17px;
  }

  .ctl:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }

  .progress {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    max-width: 520px;
  }

  .time {
    flex: none;
    width: 34px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--ui-faint);
  }

  .time:first-child {
    text-align: right;
  }

  .bar {
    flex: 1;
    min-width: 0;
  }

  .bar-idle {
    display: block;
    height: 4px;
    border-radius: 2px;
    background: rgba(18, 21, 28, 0.08);
  }

  .extra {
    display: flex;
    justify-content: flex-end;
  }

  .full {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--ui-fill);
    font-size: 12.5px;
    color: var(--ui-ink);
    text-decoration: none;
  }

  .full:hover {
    background: var(--ui-fill-hover);
  }

  /* Phones: one compact row, progress as a thin line along the top. */
  @media (max-width: 768px) {
    .player {
      position: relative;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 10px;
      height: 64px;
      margin: 0 10px 8px;
      padding: 0 8px 0 8px;
      border: 0;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.86);
      backdrop-filter: blur(24px) saturate(160%);
      -webkit-backdrop-filter: blur(24px) saturate(160%);
      box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 10px 28px rgba(18, 21, 28, 0.14);
    }

    .cover {
      width: 44px;
      height: 44px;
    }

    .center {
      flex-direction: row;
    }

    .controls {
      gap: 4px;
    }

    .controls .ctl:first-child {
      display: none;
    }

    .progress {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: -2px;
      max-width: none;
    }

    .time,
    .extra {
      display: none;
    }
  }
</style>
