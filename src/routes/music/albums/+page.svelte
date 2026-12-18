<script lang="ts">
  /** Every album, as a grid of covers. */
  import AlbumCard from '$lib/components/music/AlbumCard.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Albums — Music — ceza.ro</title>
</svelte:head>

<div class="albums">
  <header>
    <h1>Albums</h1>
    <p>{data.albums.length} album{data.albums.length === 1 ? '' : 's'}</p>
  </header>

  {#if data.albums.length}
    <div class="grid">
      {#each data.albums as album (album.id)}
        <AlbumCard {album} />
      {/each}
    </div>
  {:else}
    <p class="empty">No albums yet. Songs are under <a href="/music/songs">Songs</a>.</p>
  {/if}
</div>

<style>
  .albums {
    padding: 26px 28px 36px;
    font-family: 'Lexend', sans-serif;
  }

  header {
    margin-bottom: 20px;
  }

  h1 {
    font-family: var(--ui-heading);
    font-size: 30px;
    font-weight: 650;
    letter-spacing: -0.025em;
    color: var(--ui-ink);
  }

  header p,
  .empty {
    margin-top: 2px;
    font-size: 13.5px;
    color: var(--ui-faint);
  }

  .empty a {
    color: #d01a36;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
    gap: 26px 20px;
  }

  @media (max-width: 768px) {
    .albums {
      padding: 14px 16px 24px;
    }

    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px 14px;
    }
  }
</style>
