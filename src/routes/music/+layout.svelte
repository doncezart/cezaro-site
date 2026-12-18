<script lang="ts">
  /**
   * The Music app: library sidebar | page | player bar across the bottom.
   *
   * The window, sidebar and player live here so music keeps playing, and the
   * player stays put, while you move between Home, Albums, Songs and albums.
   * The audio element itself is the site-wide one in the root layout.
   */
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import PlayerBar from '$lib/components/music/PlayerBar.svelte';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  let path = $derived(page.url.pathname);
  let section = $derived(
    path.startsWith('/music/albums') ? 'albums' : path.startsWith('/music/songs') ? 'songs' : 'home'
  );

  let genres = $derived([...new Set(data.songs.flatMap((s) => s.genres))].sort());
  let activeGenre = $derived(page.url.searchParams.get('genre'));

  // Search lives in the sidebar and shows its results on the Songs page.
  let query = $state(page.url.searchParams.get('q') ?? '');
  function search() {
    const q = query.trim();
    goto(q ? `/music/songs?q=${encodeURIComponent(q)}` : '/music/songs', {
      replaceState: section === 'songs',
      keepFocus: true,
      noScroll: true
    });
  }
</script>

{#snippet navIcon(kind: string)}
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    {#if kind === 'home'}
      <path d="M3.5 9.2 10 3.8l6.5 5.4V16a1 1 0 0 1-1 1h-3.3v-4.4H7.8V17H4.5a1 1 0 0 1-1-1Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
    {:else if kind === 'albums'}
      <rect x="3" y="3" width="14" height="14" rx="3" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.5" />
      <circle cx="10" cy="10" r="3.2" fill="none" stroke="currentColor" stroke-width="1.5" />
    {:else}
      <path d="M8 14.5V5.2l7-1.7v9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
      <circle cx="6.2" cy="14.6" r="1.9" fill="currentColor" /><circle cx="13.2" cy="12.9" r="1.9" fill="currentColor" />
    {/if}
  </svg>
{/snippet}

<AppWindow title="Music" icon="/icons/app/music.svg" scrollable={false}>
  <div class="music">
    <aside class="sidebar" aria-label="Library">
      <label class="search">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
          <circle cx="8.8" cy="8.8" r="5.3" fill="none" stroke="currentColor" stroke-width="1.6" />
          <path d="m12.8 12.8 3.7 3.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <input type="search" placeholder="Search" bind:value={query} oninput={search} aria-label="Search songs" />
      </label>

      <nav class="nav">
        <a class="side-row" class:is-active={section === 'home'} href="/music">{@render navIcon('home')}<span>Home</span></a>
        <div class="side-heading">Library</div>
        <a class="side-row" class:is-active={section === 'albums'} href="/music/albums">
          {@render navIcon('albums')}<span>Albums</span><span class="side-count">{data.albums.length}</span>
        </a>
        <a class="side-row" class:is-active={section === 'songs' && !activeGenre} href="/music/songs">
          {@render navIcon('songs')}<span>Songs</span><span class="side-count">{data.songs.length}</span>
        </a>

        {#if genres.length}
          <div class="side-heading">Genres</div>
          {#each genres as g (g)}
            <a class="side-row genre" class:is-active={activeGenre === g} href="/music/songs?genre={encodeURIComponent(g)}">
              <span class="dot" aria-hidden="true"></span><span>{g}</span>
            </a>
          {/each}
        {/if}
      </nav>
    </aside>

    <div class="main">
      <!-- Phones: the library sections as tabs. -->
      <nav class="tabs" aria-label="Library">
        <div class="segmented">
          <a class="segment" class:is-active={section === 'home'} href="/music">Home</a>
          <a class="segment" class:is-active={section === 'albums'} href="/music/albums">Albums</a>
          <a class="segment" class:is-active={section === 'songs'} href="/music/songs">Songs</a>
        </div>
      </nav>

      <div class="page vt-content">
        {@render children()}
      </div>
    </div>

    <PlayerBar />
  </div>
</AppWindow>

<style>
  .music {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    height: 100%;
    overflow: hidden;
    font-family: 'Lexend', sans-serif;
  }

  /* ── Sidebar ─────────────────────────────────────────── */
  .sidebar {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    overflow-y: auto;
    padding: 12px 10px 16px;
    border-right: 1px solid var(--ui-line);
  }

  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 11px;
    border-radius: 10px;
    background: var(--ui-fill);
    color: var(--ui-faint);
    transition: background 120ms ease, box-shadow 120ms ease;
  }

  .search:focus-within {
    background: #fff;
    box-shadow: 0 0 0 2px rgba(229, 32, 62, 0.4);
  }

  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-family: 'Lexend', sans-serif;
    font-size: 13.5px;
    color: var(--ui-ink);
  }

  .nav {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .nav .side-row :global(svg) {
    flex: none;
    color: #e5203e;
  }

  .nav .side-row span:not(.side-count):not(.dot) {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .nav .side-row.is-active {
    background: rgba(229, 32, 62, 0.1);
  }

  .genre .dot {
    flex: none;
    width: 7px;
    height: 7px;
    margin: 0 5.5px;
    border-radius: 50%;
    background: rgba(229, 32, 62, 0.55);
  }

  /* ── Page ────────────────────────────────────────────── */
  .main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: rgba(255, 255, 255, 0.6);
  }

  .tabs {
    display: none;
  }

  .page {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  @media (max-width: 768px) {
    .music {
      grid-template-columns: minmax(0, 1fr);
      padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2);
    }

    .sidebar {
      display: none;
    }

    .main {
      background: none;
    }

    .tabs {
      display: block;
      padding: 10px 16px 4px;
    }

    .tabs .segmented {
      display: flex;
    }

    .tabs .segment {
      flex: 1;
    }
  }
</style>
