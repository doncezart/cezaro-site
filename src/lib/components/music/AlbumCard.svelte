<script lang="ts">
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import StreamingPopup from '$lib/components/music/StreamingPopup.svelte';
  import type { AlbumWithSongs } from '$lib/server/music-queries';

  let { album }: { album: AlbumWithSongs } = $props();

  let streamingOpen = $state(false);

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

  let hasAnyStreamingLink = $derived(
    !!(album.spotifyUrl || album.appleMusicUrl || album.youtubeUrl ||
       album.tidalUrl || album.soundcloudUrl || album.bandcampUrl)
  );
</script>

<div class="album-card" class:album-card--playing={isPlaying}>
  <div class="album-thumb">
    {#if album.thumbnailUrl}
      <img
        src={album.thumbnailUrl}
        alt="{album.title} cover"
        class="thumb-img"
        style={album.blurDataUrl ? `background-image:url('${album.blurDataUrl}');background-size:cover` : ''}
      />
    {:else}
      <div class="thumb-ph" aria-hidden="true">💿</div>
    {/if}
  </div>

  <div class="album-info">
    <div class="album-title">{album.title}</div>
    {#if album.artist}<div class="album-artist">{album.artist}</div>{/if}
    {#if album.year}<div class="album-year">{album.year}</div>{/if}
    <div class="album-track-count">{album.songs.length} track{album.songs.length !== 1 ? 's' : ''}</div>
  </div>

  <div class="album-actions">
    {#if allSnippets.length > 0}
      <button
        class="btn-preview"
        class:btn-preview--playing={isPlaying}
        onclick={handlePreview}
        aria-label="{isPlaying ? 'Pause' : 'Play'} album preview"
      >
        {isPlaying ? '⏸' : '▶'} Preview
      </button>
    {/if}

    <a href="/music/albums/{album.id}" class="btn-enter">Browse album →</a>

    <button
      class="btn-stream"
      onclick={() => (streamingOpen = true)}
      aria-label="Open streaming options"
    >
      {hasAnyStreamingLink ? 'Listen on…' : 'Streaming links'}
    </button>
  </div>
</div>

<StreamingPopup {album} bind:open={streamingOpen} />

<style>
  .album-card {
    display: flex; flex-direction: column;
    background: rgba(255,255,255,0.7);
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 12px; overflow: hidden;
    transition: transform 120ms ease, box-shadow 120ms ease;
  }
  .album-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
  .album-card--playing { border-color: rgba(0,0,0,0.2); }

  .album-thumb { position:relative; aspect-ratio:1; background:rgba(0,0,0,0.06); overflow:hidden; }
  .thumb-img { width:100%; height:100%; object-fit:cover; display:block; }
  .thumb-ph { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:40px; }

  .album-info { padding:10px 12px 6px; display:flex; flex-direction:column; gap:2px; }
  .album-title { font-family:'Lexend',sans-serif; font-size:13px; font-weight:500; color:#1a1a1a; }
  .album-artist { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5); }
  .album-year { font-family:'Lexend',sans-serif; font-size:11px; color:rgba(0,0,0,0.35); }
  .album-track-count { font-family:'Lexend',sans-serif; font-size:11px; color:rgba(0,0,0,0.3); margin-top:2px; }

  .album-actions { padding:6px 10px 10px; display:flex; flex-direction:column; gap:5px; }
  .btn-preview, .btn-stream {
    padding:5px 10px; border-radius:7px; font-family:'Lexend',sans-serif; font-size:11px;
    cursor:pointer; border:1px solid rgba(0,0,0,0.1); background:rgba(0,0,0,0.04);
    color:rgba(0,0,0,0.65); transition:background 100ms;
  }
  .btn-preview:hover, .btn-stream:hover { background:rgba(0,0,0,0.08); }
  .btn-preview--playing { background:#1a1a1a; color:white; border-color:#1a1a1a; }
  .btn-enter {
    padding:5px 10px; border-radius:7px; font-family:'Lexend',sans-serif; font-size:11px;
    text-decoration:none; background:rgba(0,0,0,0.04); border:1px solid rgba(0,0,0,0.1);
    color:rgba(0,0,0,0.65); text-align:center; transition:background 100ms;
  }
  .btn-enter:hover { background:rgba(0,0,0,0.08); }
</style>
