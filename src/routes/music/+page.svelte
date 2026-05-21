<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import SongCard from '$lib/components/music/SongCard.svelte';
  import AlbumCard from '$lib/components/music/AlbumCard.svelte';
  import MiniPlayer from '$lib/components/music/MiniPlayer.svelte';
  import { filterSongs, collectMoodsGenres } from '$lib/music-utils';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let query = $state('');
  let selectedArtist = $state('');
  let selectedMoods = $state<string[]>([]);
  let selectedGenres = $state<string[]>([]);

  let meta = $derived(collectMoodsGenres(data.songs));
  let filteredSongs = $derived(
    filterSongs(data.songs, { query, artist: selectedArtist, moods: selectedMoods, genres: selectedGenres }),
  );

  function toggleMood(m: string) {
    selectedMoods = selectedMoods.includes(m) ? selectedMoods.filter((x) => x !== m) : [...selectedMoods, m];
  }
  function toggleGenre(g: string) {
    selectedGenres = selectedGenres.includes(g) ? selectedGenres.filter((x) => x !== g) : [...selectedGenres, g];
  }
</script>

<svelte:head>
  <title>Music — ceza.ro</title>
  <meta name="description" content="Cezar Gabriel's personal music library." />
</svelte:head>

<AppWindow title="Music" icon="/icons/music.svg" scrollable={false}>
  <div class="layout">
    <!-- Filter sidebar -->
    <aside class="sidebar">
      <input class="search" type="search" placeholder="Search songs…" bind:value={query} aria-label="Search songs" />

      {#if meta.artists.length > 1}
        <div class="filter-group">
          <span class="filter-label">Artist</span>
          <select class="select-input" bind:value={selectedArtist} aria-label="Filter by artist">
            <option value="">All artists</option>
            {#each meta.artists as artist (artist)}
              <option value={artist}>{artist}</option>
            {/each}
          </select>
        </div>
      {/if}

      {#if meta.moods.length > 0}
        <div class="filter-group">
          <span class="filter-label">Mood</span>
          <div class="chips">
            {#each meta.moods as mood (mood)}
              <button class="chip" class:chip--on={selectedMoods.includes(mood)} onclick={() => toggleMood(mood)}>{mood}</button>
            {/each}
          </div>
        </div>
      {/if}

      {#if meta.genres.length > 0}
        <div class="filter-group">
          <span class="filter-label">Genre</span>
          <div class="chips">
            {#each meta.genres as genre (genre)}
              <button class="chip" class:chip--on={selectedGenres.includes(genre)} onclick={() => toggleGenre(genre)}>{genre}</button>
            {/each}
          </div>
        </div>
      {/if}
    </aside>

    <!-- Main column -->
    <div class="main-col">
      <main class="scroll-area">
        {#if data.albums.length > 0}
          <section class="section">
            <h2 class="section-title">Albums</h2>
            <div class="album-grid">
              {#each data.albums as album (album.id)}
                <AlbumCard {album} />
              {/each}
            </div>
          </section>
        {/if}

        <section class="section">
          <h2 class="section-title">Songs</h2>
          {#if filteredSongs.length === 0}
            <p class="empty">{data.songs.length === 0 ? 'No songs yet.' : 'No songs match the current filters.'}</p>
          {:else}
            <div class="song-grid">
              {#each filteredSongs as song (song.id)}
                <SongCard {song} />
              {/each}
            </div>
          {/if}
        </section>
      </main>
      <MiniPlayer />
    </div>
  </div>
</AppWindow>

<style>
  .layout { display:grid; grid-template-columns:220px 1fr; height:100%; overflow:hidden; background:rgba(255,255,255,0.65); }

  .sidebar { padding:16px 12px; overflow-y:auto; border-right:1px solid rgba(0,0,0,0.08); display:flex; flex-direction:column; gap:18px; }
  .search { width:100%; padding:7px 10px; border:1px solid rgba(0,0,0,0.12); border-radius:8px; font-family:'Lexend',sans-serif; font-size:13px; background:rgba(255,255,255,0.8); outline:none; box-sizing:border-box; }
  .search:focus { border-color:rgba(0,0,0,0.3); }

  .filter-group { display:flex; flex-direction:column; gap:7px; }
  .filter-label { font-family:'Lexend',sans-serif; font-size:11px; font-weight:500; text-transform:uppercase; letter-spacing:.05em; color:rgba(0,0,0,0.4); }
  .select-input { padding:5px 8px; border:1px solid rgba(0,0,0,0.12); border-radius:7px; font-family:'Lexend',sans-serif; font-size:12px; background:white; }
  .chips { display:flex; flex-wrap:wrap; gap:5px; }
  .chip { font-family:'Lexend',sans-serif; font-size:11px; padding:3px 9px; border-radius:100px; border:1px solid rgba(0,0,0,0.12); background:rgba(255,255,255,0.7); cursor:pointer; color:rgba(0,0,0,0.6); transition:background 100ms; }
  .chip:hover { background:rgba(0,0,0,0.06); }
  .chip--on { background:#1a1a1a; color:white; border-color:#1a1a1a; }

  .main-col { display:flex; flex-direction:column; overflow:hidden; }
  .scroll-area { flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:28px; }

  .section-title { font-family:'Lexend',sans-serif; font-size:13px; font-weight:500; color:rgba(0,0,0,0.5); text-transform:uppercase; letter-spacing:.06em; margin:0 0 12px; }
  .album-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .song-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .empty { font-family:'Lexend',sans-serif; font-size:13px; color:rgba(0,0,0,0.4); }

  @media (max-width:900px) {
    .layout { grid-template-columns:1fr; }
    .sidebar { border-right:none; border-bottom:1px solid rgba(0,0,0,0.08); flex-direction:row; flex-wrap:wrap; overflow-y:visible; gap:12px; }
    .album-grid, .song-grid { grid-template-columns:repeat(2,1fr); }
  }
  @media (max-width:540px) {
    .album-grid, .song-grid { grid-template-columns:1fr; }
  }
</style>
