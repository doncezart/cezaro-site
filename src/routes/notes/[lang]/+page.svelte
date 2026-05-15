<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import NoteCard from '$lib/components/notes/NoteCard.svelte';
  import FolderTree from '$lib/components/notes/FolderTree.svelte';
  import LanguageToggle from '$lib/components/notes/LanguageToggle.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let tagFilter = $derived(page.url.searchParams.get('tag') ?? null);

  let filteredGroups = $derived(
    tagFilter
      ? data.groups
          .map((g) => ({
            ...g,
            notes: g.notes.filter((n) => n.tags.some((t) => t.slug === tagFilter)),
          }))
          .filter((g) => g.notes.length > 0)
      : data.groups,
  );

  let tagFilterName = $derived(
    tagFilter
      ? (data.groups
          .flatMap((g) => g.notes)
          .flatMap((n) => n.tags)
          .find((t) => t.slug === tagFilter)?.name ?? tagFilter)
      : null,
  );

  let sidebarOpen = $state(false);

  onMount(() => {
    const catSlug = page.url.searchParams.get('category');
    if (!catSlug) return;
    const el = document.getElementById(`cat-${catSlug}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function clearTagFilter() {
    const url = new URL(page.url);
    url.searchParams.delete('tag');
    window.location.href = url.toString();
  }
</script>

<svelte:head>
  <title>Notes — ceza.ro</title>
  <meta name="description" content="Notes, essays, and thoughts by Cezar Gabriel." />
</svelte:head>

<AppWindow title="Notes" icon="/icons/notes.svg" scrollable={false}>
  <div class="notes-layout">
    <aside class="sidebar" class:sidebar--open={sidebarOpen}>
      <button class="sidebar-close" onclick={() => (sidebarOpen = false)} aria-label="Close sidebar">
        ✕
      </button>

      <div class="sidebar-section">
        <LanguageToggle languages={data.languages} currentLang={data.lang} />
      </div>

      <div class="sidebar-section sidebar-section--tree">
        <FolderTree
          groups={data.navGroups}
          lang={data.lang}
          activeCategorySlug={page.url.searchParams.get('category') ?? undefined}
        />
      </div>
    </aside>

    {#if sidebarOpen}
      <div
        class="sidebar-backdrop"
        role="button"
        tabindex="-1"
        aria-label="Close sidebar"
        onclick={() => (sidebarOpen = false)}
        onkeydown={(e) => e.key === 'Enter' && (sidebarOpen = false)}
      ></div>
    {/if}

    <main class="main-panel">
      <button class="menu-btn" onclick={() => (sidebarOpen = true)} aria-label="Open sidebar">
        ☰
      </button>

      <div class="sort-bar">
        <span class="sort-bar__label">Sort</span>
        <a class="sort-btn" class:sort-btn--active={data.sort === 'date'} href="?sort=date">Date</a>
        <a class="sort-btn" class:sort-btn--active={data.sort === 'alpha'} href="?sort=alpha">A–Z</a>
        <a class="sort-btn" class:sort-btn--active={data.sort === 'time'} href="?sort=time">Time</a>
      </div>

      {#if tagFilter && tagFilterName}
        <div class="tag-chip">
          Filtered by tag: <strong>{tagFilterName}</strong>
          <button class="tag-chip__clear" onclick={clearTagFilter} aria-label="Clear tag filter">×</button>
        </div>
      {/if}

      {#if data.highlighted.length > 0}
        <section class="section">
          <h2 class="section-heading">Highlighted</h2>
          <div class="card-grid">
            {#each data.highlighted as note (note.noteId)}
              <NoteCard {note} lang={data.lang} />
            {/each}
          </div>
        </section>
      {/if}

      {#each filteredGroups as group (group.categoryId)}
        <section class="section" id="cat-{group.categorySlug ?? 'uncategorized'}">
          <h2 class="section-heading">{group.categoryName} <span class="section-count">({group.notes.length})</span></h2>
          <div class="card-grid">
            {#each group.notes as note (note.noteId)}
              <NoteCard {note} lang={data.lang} />
            {/each}
          </div>
        </section>
      {/each}

      {#if filteredGroups.length === 0 && data.highlighted.length === 0}
        <p class="empty">No notes yet.</p>
      {/if}
    </main>
  </div>
</AppWindow>

<style>
  .notes-layout {
    display: grid;
    grid-template-columns: 280px 1fr;
    grid-template-areas: 'sidebar main';
    height: 100%;
    overflow: hidden;
  }
  .sidebar {
    grid-area: sidebar;
    background: rgba(0, 0, 0, 0.03);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
    padding: 16px 8px;
    padding-bottom: calc(var(--taskbar-height, 60px) + var(--taskbar-margin, 16px) * 2 + 16px);
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 280px;
  }
  .sidebar-close { display: none; }
  .sidebar-section { padding: 0 4px; }
  .sidebar-section--tree { flex: 1; }
  .sidebar-label {
    font-family: Lexend, sans-serif;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(0, 0, 0, 0.35);
    margin-bottom: 4px;
  }
  .sort-bar {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 20px;
  }
  .sort-bar__label {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: rgba(0, 0, 0, 0.35);
    margin-right: 4px;
  }
  .sort-btn {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 3px 8px;
    border-radius: 6px;
    text-decoration: none;
    color: rgba(0, 0, 0, 0.55);
    background: rgba(0, 0, 0, 0.05);
    transition: background 0.1s;
  }
  .sort-btn:hover { background: rgba(0, 0, 0, 0.1); color: #000; }
  .sort-btn--active { background: #000; color: #fff; }
  .main-panel {
    grid-area: main;
    overflow-y: auto;
    padding: 24px 28px;
    padding-bottom: calc(var(--taskbar-height, 60px) + var(--taskbar-margin, 16px) * 2 + 32px);
  }
  .menu-btn {
    display: none;
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    margin-bottom: 16px;
    color: rgba(0, 0, 0, 0.6);
  }
  .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(0, 0, 0, 0.07);
    border-radius: 20px;
    padding: 5px 12px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: #111;
    margin-bottom: 20px;
  }
  .tag-chip__clear {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: rgba(0, 0, 0, 0.45);
    line-height: 1;
    padding: 0;
  }
  .section { margin-bottom: 40px; }
  .section-heading {
    font-family: Lexend, sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: rgba(0, 0, 0, 0.55);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 14px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    padding-bottom: 6px;
  }
  .section-count { font-weight: 400; color: rgba(0, 0, 0, 0.35); }
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .empty {
    font-family: Lexend, sans-serif;
    color: rgba(0, 0, 0, 0.4);
    font-size: 14px;
    margin-top: 48px;
    text-align: center;
  }
  @media (max-width: 768px) {
    .notes-layout {
      grid-template-columns: 1fr;
      grid-template-areas: 'main';
    }
    .sidebar {
      position: fixed;
      top: 0; left: 0; bottom: 0;
      width: 280px;
      z-index: 200;
      transform: translateX(-100%);
      transition: transform 0.22s ease;
      background: rgba(255, 255, 255, 0.97);
      box-shadow: 4px 0 24px rgba(0, 0, 0, 0.12);
    }
    .sidebar--open { transform: translateX(0); }
    .sidebar-close {
      display: block;
      background: none; border: none;
      font-size: 18px; cursor: pointer;
      align-self: flex-end;
      color: rgba(0, 0, 0, 0.5);
      margin-bottom: 8px;
    }
    .sidebar-backdrop {
      position: fixed; inset: 0; z-index: 199;
      background: rgba(0, 0, 0, 0.3);
    }
    .menu-btn { display: block; }
    .main-panel { padding: 16px 16px 48px; }
    .card-grid { grid-template-columns: 1fr; }
  }
</style>

