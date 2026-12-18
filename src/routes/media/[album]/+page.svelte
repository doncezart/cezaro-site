<!-- src/routes/media/[album]/+page.svelte -->
<script lang="ts">
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import MediaSidebar from '$lib/components/media/MediaSidebar.svelte';
  import MediaGalleryGrid from '$lib/components/media/MediaGalleryGrid.svelte';
  import MediaItemModal from '$lib/components/media/MediaItemModal.svelte';
  import type { PageData } from './$types';
  import type { MediaItemFull } from '$lib/server/media-queries';

  let { data }: { data: PageData } = $props();

  // Tag filtering
  let activeTags = $state<Set<string>>(new Set());

  let filteredItems = $derived(
    activeTags.size === 0
      ? data.items
      : data.items.filter((item) => item.tags.some((t) => activeTags.has(t.slug))),
  );

  // Infinite scroll
  const BATCH = 24;
  let visibleCount = $state(BATCH);
  let sentinel = $state<HTMLElement | null>(null);

  $effect(() => {
    // Reset when filter changes
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    activeTags;
    visibleCount = BATCH;
  });

  $effect(() => {
    if (!sentinel) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) visibleCount += BATCH;
      },
      { rootMargin: '300px' },
    );
    io.observe(sentinel);
    return () => io.disconnect();
  });

  let displayedItems = $derived(filteredItems.slice(0, visibleCount));
  let hasMore = $derived(visibleCount < filteredItems.length);

  // Column count (localStorage persisted)
  const COL_KEY = 'media-columns';
  let columns = $state(4);
  $effect.root(() => {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(COL_KEY);
    columns = raw ? Math.max(1, Math.min(6, parseInt(raw, 10))) : (window.innerWidth <= 540 ? 2 : 4);
  });
  function setColumns(n: number): void {
    columns = n;
    if (typeof localStorage !== 'undefined') localStorage.setItem(COL_KEY, String(n));
  }

  // Modal via shallow routing
  let modalItem = $derived(
    page.state.mediaItemId != null
      ? (data.items.find((i) => i.id === page.state.mediaItemId) ?? null)
      : null,
  );

  function openModal(item: MediaItemFull): void {
    pushState('', { mediaItemId: item.id });
  }

  function closeModal(): void {
    history.back();
  }

  // Tag toggle
  function toggleTag(slug: string): void {
    const next = new Set(activeTags);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    activeTags = next;
  }

  let totalItems = $derived(data.albums.reduce((s, a) => s + a.itemCount, 0));
  let sidebarOpen = $state(false);
</script>

<svelte:head>
  <title>{data.album.name} — Media — ceza.ro</title>
</svelte:head>

<AppWindow title={data.album.name} icon="/icons/app/media.svg" scrollable={false} onMenuClick={() => (sidebarOpen = !sidebarOpen)}>
  <div class="media-layout">
    <MediaSidebar albums={data.albums} activeSlug={data.album.slug} totalItems={totalItems} isOpen={sidebarOpen} onClose={() => (sidebarOpen = false)} />
    {#if sidebarOpen}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="sidebar-backdrop" onclick={() => (sidebarOpen = false)} onkeydown={(e) => e.key === 'Enter' && (sidebarOpen = false)} role="button" tabindex="-1" aria-label="Close sidebar"></div>
    {/if}

    <main class="media-main">
      <header class="album-head">
        <div>
          <h1 class="page-title">{data.album.name}</h1>
          <p class="count">{filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}</p>
        </div>
        <label class="col-control" title="Thumbnail size">
          <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
            <rect x="3" y="3" width="6" height="6" rx="1.5" fill="currentColor" /><rect x="11" y="3" width="6" height="6" rx="1.5" fill="currentColor" />
            <rect x="3" y="11" width="6" height="6" rx="1.5" fill="currentColor" /><rect x="11" y="11" width="6" height="6" rx="1.5" fill="currentColor" />
          </svg>
          <input
            type="range"
            min="1"
            max="6"
            value={7 - columns}
            oninput={(e) => setColumns(7 - parseInt((e.currentTarget as HTMLInputElement).value, 10))}
            aria-label="Thumbnail size"
          />
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <rect x="3" y="3" width="14" height="14" rx="3" fill="currentColor" />
          </svg>
        </label>
      </header>

      {#if data.tags.length > 0}
        <div class="tag-pills" role="group" aria-label="Filter by tag">
          <button class="chip" aria-pressed={activeTags.size === 0} onclick={() => (activeTags = new Set())}>All</button>
          {#each data.tags as tag (tag.id)}
            <button class="chip" aria-pressed={activeTags.has(tag.slug)} onclick={() => toggleTag(tag.slug)}>{tag.name}</button>
          {/each}
        </div>
      {/if}

      <!-- Gallery -->
      <div class="gallery-wrap">
        {#if data.items.length === 0}
          <p class="empty">No items in this album yet.</p>
        {:else}
          <MediaGalleryGrid
            items={displayedItems}
            {columns}
            onItemClick={openModal}
          />
          {#if hasMore}
            <div class="sentinel" bind:this={sentinel}></div>
          {/if}
        {/if}
      </div>
    </main>
  </div>

  {#if modalItem}
    <MediaItemModal item={modalItem} onClose={closeModal} />
  {/if}
</AppWindow>

<style>
  .media-layout {
    display: grid;
    grid-template-columns: var(--ui-sidebar-width) 1fr;
    height: 100%;
    overflow: hidden;
  }

  .media-main {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 26px 32px 40px;
    background: var(--ui-pane);
  }

  .album-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 16px;
  }

  .page-title {
    font-family: var(--ui-heading);
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--ui-ink);
  }

  .count {
    margin-top: 2px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: var(--ui-faint);
  }

  /* Thumbnail size: small grid on the left, big tile on the right. */
  .col-control {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    margin-bottom: 4px;
    color: var(--ui-faint);
  }

  .col-control input[type='range'] {
    width: 96px;
    accent-color: #6c5ce7;
    cursor: pointer;
  }

  .tag-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 18px;
  }

  .chip {
    height: 30px;
    padding: 0 14px;
    border: 0;
    border-radius: 999px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: var(--ui-muted);
    cursor: pointer;
    transition: background 120ms ease, color 120ms ease;
  }

  .chip:hover {
    background: var(--ui-fill-hover);
    color: var(--ui-ink);
  }

  .chip[aria-pressed='true'] {
    background: var(--ui-ink);
    color: #fff;
  }

  .gallery-wrap {
    flex: 1;
  }

  .sentinel {
    height: 1px;
    margin-top: 40px;
  }

  .empty {
    padding: 40px 0;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    color: var(--ui-faint);
  }

  .sidebar-backdrop {
    display: none;
  }

  @media (max-width: 768px) {
    .media-layout {
      grid-template-columns: 1fr;
    }

    .media-main {
      padding: 18px 14px calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 24px);
      background: none;
    }

    .page-title {
      font-size: 28px;
    }

    .sidebar-backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 199;
      background: rgba(8, 10, 16, 0.3);
    }
  }
</style>
