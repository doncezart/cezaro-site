<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import SongCard from '$lib/components/music/SongCard.svelte';
  import MiniPlayer from '$lib/components/music/MiniPlayer.svelte';
  import StreamingPopup from '$lib/components/music/StreamingPopup.svelte';
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let streamingOpen = $state(false);

  let allSnippets = $derived<SnippetWithSong[]>(
    data.album.songs.flatMap((song) => song.snippets.map((s) => ({ ...s, song })))
  );

  let isPlayingAlbum = $derived(
    player.playing && allSnippets.some((s) => s.id === player.currentItem?.id)
  );

  function handlePlayAlbum(): void {
    if (allSnippets.length === 0) return;
    if (isPlayingAlbum) { player.pause(); } else { player.playQueue(allSnippets, true); }
  }
</script>

<svelte:head>
  <title>{data.album.title} — Music — ceza.ro</title>
</svelte:head>

<AppWindow title={data.album.title} scrollable={false}>
  <div class="album-layout">
    <!-- Album header -->
    <header class="album-header">
      {#if data.album.thumbnailUrl}
        <img src={data.album.thumbnailUrl} alt="{data.album.title} cover" class="album-cover" />
      {:else}
        <div class="album-cover-ph" aria-hidden="true">💿</div>
      {/if}
      <div class="album-meta">
        <h1 class="album-name">{data.album.title}</h1>
        {#if data.album.artist}<p class="album-artist">{data.album.artist}</p>{/if}
        {#if data.album.year}<p class="album-year">{data.album.year}</p>{/if}
        <p class="album-track-count">{data.album.songs.length} track{data.album.songs.length !== 1 ? 's' : ''}</p>
        <div class="album-btns">
          {#if allSnippets.length > 0}
            <button class="btn" class:btn--active={isPlayingAlbum} onclick={handlePlayAlbum}>
              {isPlayingAlbum ? '⏸ Pause preview' : '▶ Play preview'}
            </button>
          {/if}
          <button class="btn" onclick={() => (streamingOpen = true)}>Listen on…</button>
          <a href="/music" class="btn btn--link">← Back</a>
        </div>
      </div>
    </header>

    <!-- Track list -->
    <main class="track-list-wrap">
      <div class="track-list">
        {#each data.album.songs as song, i (song.id)}
          <div class="track-row">
            <span class="track-num">{i + 1}</span>
            <SongCard {song} />
          </div>
        {/each}
      </div>
    </main>

    <MiniPlayer />
  </div>
</AppWindow>

<StreamingPopup album={data.album} bind:open={streamingOpen} />

<style>
  .album-layout { display:flex; flex-direction:column; height:100%; overflow:hidden; }
  .album-header {
    display: flex; gap: 20px; padding: 20px;
    border-bottom: 1px solid rgba(0,0,0,0.08);
    background: rgba(255,255,255,0.65);
    flex-shrink: 0;
  }
  .album-cover { width:140px; height:140px; border-radius:10px; object-fit:cover; flex-shrink:0; }
  .album-cover-ph { width:140px; height:140px; border-radius:10px; background:rgba(0,0,0,0.06); display:flex; align-items:center; justify-content:center; font-size:48px; flex-shrink:0; }
  .album-meta { display:flex; flex-direction:column; gap:4px; justify-content:center; }
  .album-name { font-family:'Lexend',sans-serif; font-size:22px; font-weight:600; color:#1a1a1a; margin:0; }
  .album-artist, .album-year, .album-track-count { font-family:'Lexend',sans-serif; font-size:13px; color:rgba(0,0,0,0.5); margin:0; }
  .album-btns { display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; }
  .btn { padding:7px 14px; border-radius:8px; font-family:'Lexend',sans-serif; font-size:12px; border:1px solid rgba(0,0,0,0.12); background:rgba(0,0,0,0.04); color:rgba(0,0,0,0.65); cursor:pointer; text-decoration:none; }
  .btn:hover { background:rgba(0,0,0,0.09); }
  .btn--active { background:#1a1a1a; color:white; border-color:#1a1a1a; }

  .track-list-wrap { flex:1; overflow-y:auto; padding:16px; }
  .track-list { display:flex; flex-direction:column; gap:12px; }
  .track-row { display:flex; align-items:flex-start; gap:10px; }
  .track-num { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.35); width:20px; padding-top:12px; flex-shrink:0; text-align:right; }
  .track-row :global(.song-card) { flex:1; }
</style>
