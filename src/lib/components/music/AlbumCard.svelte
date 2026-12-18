<script lang="ts">
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import type { AlbumWithSongs } from '$lib/server/music-queries';

  let { album }: { album: AlbumWithSongs } = $props();

  let allSnippets = $derived<SnippetWithSong[]>(
    album.songs.flatMap((song) =>
      song.snippets.map((s) => ({ ...s, song }))
    )
  );

  let isPlaying = $derived(
    player.playing &&
    allSnippets.some((s) => s.id === player.currentItem?.id)
  );

  function handlePreview(): void {
    if (allSnippets.length === 0) return;
    if (isPlaying) {
      player.pause();
    } else {
      player.playQueue(allSnippets, true);
    }
  }

</script>

<div class="album-card" class:playing={isPlaying}>
  <a class="cover" href="/music/albums/{album.id}" aria-label="Open {album.title}">
    {#if album.thumbnailUrl}
      <img
        src={album.thumbnailUrl}
        alt=""
        loading="lazy"
        style={album.blurDataUrl ? `background-image:url('${album.blurDataUrl}');background-size:cover` : ''}
      />
    {:else}
      <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.4" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    {/if}
  </a>

  {#if allSnippets.length > 0}
    <button class="play" onclick={handlePreview} aria-label="{isPlaying ? 'Pause' : 'Play'} {album.title} preview">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        {#if isPlaying}
          <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
          <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
        {:else}
          <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
        {/if}
      </svg>
    </button>
  {/if}

  <a class="title" href="/music/albums/{album.id}">{album.title}</a>
  <span class="meta">
    {[album.artist, album.year].filter(Boolean).join(', ') || `${album.songs.length} track${album.songs.length === 1 ? '' : 's'}`}
  </span>
</div>

<style>
  /* Cover first, like an album in a music app, with a play button that
     appears over it on hover. */
  .album-card {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-family: 'Lexend', sans-serif;
  }

  .cover {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    margin-bottom: 9px;
    overflow: hidden;
    border-radius: 14px;
    background: linear-gradient(160deg, #ffe3e7, #ffc4cd);
    color: #e5203e;
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 6px 18px rgba(18, 21, 28, 0.08);
    transition: transform 220ms var(--ease-out), box-shadow 220ms ease;
  }

  .album-card:hover .cover {
    transform: translateY(-2px);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.08), 0 14px 30px rgba(18, 21, 28, 0.14);
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .play {
    position: absolute;
    right: 10px;
    top: 0;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    margin-top: calc(100% - 50px);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #e5203e;
    color: #fff;
    box-shadow: 0 6px 16px rgba(229, 32, 62, 0.45);
    cursor: pointer;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 180ms ease, transform 180ms var(--ease-out);
  }

  .album-card:hover .play,
  .album-card.playing .play,
  .play:focus-visible {
    opacity: 1;
    transform: none;
  }

  @media (hover: none) {
    .play {
      opacity: 1;
      transform: none;
    }
  }

  .title {
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
    text-decoration: none;
  }

  .title:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .meta {
    margin-top: 1px;
    overflow: hidden;
    font-size: 12.5px;
    color: var(--ui-muted);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

</style>
