<script lang="ts">
  /** Music home: the newest release up top, then albums and songs. */
  import AlbumCard from '$lib/components/music/AlbumCard.svelte';
  import SongTable from '$lib/components/music/SongTable.svelte';
  import FeaturedRelease from '$lib/components/music/FeaturedRelease.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const SHOW_SONGS = 8;
</script>

<svelte:head>
  <title>Music — ceza.ro</title>
  <meta name="description" content="Cezar Gabriel's music: albums, songs and previews." />
</svelte:head>

<div class="home">
  {#if data.albums.length > 0 || data.songs.length > 0}
    <FeaturedRelease album={data.albums[0] ?? null} song={data.albums.length ? null : data.songs[0]} />
  {/if}

  {#if data.albums.length > 0}
    <section>
      <header class="sec-head">
        <h2>Albums</h2>
        {#if data.albums.length > 4}<a href="/music/albums">See all</a>{/if}
      </header>
      <div class="shelf">
        {#each data.albums as album (album.id)}
          <div class="shelf-item"><AlbumCard {album} /></div>
        {/each}
      </div>
    </section>
  {/if}

  <section>
    <header class="sec-head">
      <h2>Songs</h2>
      {#if data.songs.length > SHOW_SONGS}<a href="/music/songs">See all {data.songs.length}</a>{/if}
    </header>
    {#if data.songs.length}
      <SongTable songs={data.songs.slice(0, SHOW_SONGS)} />
    {:else}
      <p class="empty">No songs yet.</p>
    {/if}
  </section>
</div>

<style>
  .home {
    display: flex;
    flex-direction: column;
    gap: 34px;
    padding: 24px 28px 36px;
    font-family: 'Lexend', sans-serif;
  }

  .sec-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 12px;
    padding: 0 2px;
  }

  h2 {
    font-family: var(--ui-heading);
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--ui-ink);
  }

  .sec-head a {
    font-size: 13.5px;
    color: #d01a36;
    text-decoration: none;
  }

  .sec-head a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  /* One row of albums that scrolls sideways and snaps to each cover. */
  .shelf {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 176px;
    gap: 18px;
    overflow-x: auto;
    margin: 0 -28px;
    padding: 4px 28px 10px;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 28px;
    scrollbar-width: none;
  }

  .shelf-item {
    scroll-snap-align: start;
  }

  .empty {
    font-size: 14px;
    color: var(--ui-faint);
  }

  @media (max-width: 768px) {
    .home {
      gap: 28px;
      padding: 14px 16px 24px;
    }

    .shelf {
      grid-auto-columns: 150px;
      margin: 0 -16px;
      padding: 4px 16px 10px;
      scroll-padding: 0 16px;
    }
  }
</style>
