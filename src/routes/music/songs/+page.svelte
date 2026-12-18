<script lang="ts">
  /** Every song: search (from the sidebar), a genre filter, and sorting. */
  import { page } from '$app/state';
  import SongTable from '$lib/components/music/SongTable.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  type Sort = 'recent' | 'title' | 'year';
  let sort = $state<Sort>('recent');

  let genre = $derived(page.url.searchParams.get('genre'));
  let q = $derived((page.url.searchParams.get('q') ?? '').trim().toLowerCase());

  let genres = $derived([...new Set(data.songs.flatMap((s) => s.genres))].sort());

  let songs = $derived.by(() => {
    const list = data.songs.filter(
      (s) =>
        (!genre || s.genres.includes(genre)) &&
        (!q ||
          [s.title, s.artist, s.album ?? '', ...s.genres, ...s.moods].some((f) => f.toLowerCase().includes(q)))
    );
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'year') return [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    return list;
  });

  let heading = $derived(q ? `Results for “${page.url.searchParams.get('q')?.trim()}”` : (genre ?? 'Songs'));
</script>

<svelte:head>
  <title>{genre ?? 'Songs'} — Music — ceza.ro</title>
</svelte:head>

<div class="songs">
  <header>
    <div>
      <h1>{heading}</h1>
      <p>{songs.length} song{songs.length === 1 ? '' : 's'}</p>
    </div>
    <label class="sort">
      <select bind:value={sort} aria-label="Sort songs">
        <option value="recent">Recently added</option>
        <option value="title">Title</option>
        <option value="year">Year</option>
      </select>
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path d="M4.5 6.5 8 10l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </label>
  </header>

  {#if genres.length > 1}
    <div class="chips" role="group" aria-label="Genre">
      <a class="chip" aria-current={!genre ? 'true' : undefined} href="/music/songs">All</a>
      {#each genres as g (g)}
        <a class="chip" aria-current={genre === g ? 'true' : undefined} href="/music/songs?genre={encodeURIComponent(g)}">{g}</a>
      {/each}
    </div>
  {/if}

  {#if songs.length}
    <SongTable {songs} />
  {:else}
    <p class="empty">{q ? 'Nothing matches that search.' : 'No songs here yet.'}</p>
  {/if}
</div>

<style>
  .songs {
    padding: 26px 28px 36px;
    font-family: 'Lexend', sans-serif;
  }

  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 18px;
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

  .sort {
    position: relative;
    display: flex;
    align-items: center;
    flex: none;
    margin-top: 4px;
    color: var(--ui-muted);
  }

  .sort select {
    height: 32px;
    padding: 0 28px 0 12px;
    border: 0;
    border-radius: 9px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: var(--ui-ink);
    appearance: none;
    cursor: pointer;
  }

  .sort svg {
    position: absolute;
    right: 10px;
    pointer-events: none;
  }

  .chips {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    margin: 0 -28px 14px;
    padding: 0 28px 2px;
    scrollbar-width: none;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    flex: none;
    height: 30px;
    padding: 0 13px;
    border-radius: 999px;
    background: var(--ui-fill);
    font-size: 13px;
    color: var(--ui-muted);
    text-decoration: none;
  }

  .chip:hover {
    color: var(--ui-ink);
  }

  .chip[aria-current='true'] {
    background: var(--ui-ink);
    color: #fff;
  }

  @media (max-width: 768px) {
    .songs {
      padding: 14px 16px 24px;
    }

    .chips {
      margin: 0 -16px 12px;
      padding: 0 16px 2px;
    }

    h1 {
      font-size: 26px;
    }
  }
</style>
