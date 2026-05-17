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
</script>

<svelte:head>
  <title>{data.album.name} — Media — ceza.ro</title>
</svelte:head>

<AppWindow title={data.album.name} icon="/icons/media.svg" scrollable={false}>
  <div class="media-layout">
    <MediaSidebar albums={data.albums} activeSlug={data.album.slug} totalItems={totalItems} />

    <main class="media-main">
      <!-- Controls row -->
      <div class="controls">
        <div class="tag-pills">
          <button
            class="tag-pill"
            class:tag-pill--active={activeTags.size === 0}
            onclick={() => (activeTags = new Set())}
          >All</button>
          {#each data.tags as tag (tag.id)}
            <button
              class="tag-pill"
              class:tag-pill--active={activeTags.has(tag.slug)}
              onclick={() => toggleTag(tag.slug)}
            >{tag.name}</button>
          {/each}
        </div>
        <div class="col-control">
          <span class="col-label">⊞</span>
          <input
            type="range"
            min="1"
            max="6"
            value={columns}
            oninput={(e) => setColumns(parseInt((e.currentTarget as HTMLInputElement).value, 10))}
            aria-label="Grid columns"
          />
        </div>
      </div>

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
    grid-template-columns: 240px 1fr;
    height: 100%;
    overflow: hidden;
  }
  .media-main {
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.65);
    display: flex;
    flex-direction: column;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 20px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.07);
    flex-wrap: wrap;
    flex-shrink: 0;
  }
  .tag-pills { display: flex; flex-wrap: wrap; gap: 6px; flex: 1; }
  .tag-pill {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 4px 12px;
    border-radius: 14px;
    border: 1px solid rgba(0, 0, 0, 0.15);
    background: transparent;
    color: rgba(0, 0, 0, 0.6);
    cursor: pointer;
    transition: background 0.1s, color 0.1s;
  }
  .tag-pill:hover { background: rgba(0, 0, 0, 0.06); }
  .tag-pill--active { background: #1a1a1a; color: #fff; border-color: #1a1a1a; }
  .col-control { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .col-label { font-size: 14px; color: rgba(0, 0, 0, 0.4); }
  .col-control input[type=range] { width: 80px; cursor: pointer; }
  .gallery-wrap { flex: 1; padding: 16px 20px; overflow-y: auto; }
  .sentinel { height: 1px; margin-top: 40px; }
  .empty {
    font-family: Lexend, sans-serif;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.4);
    padding: 40px 20px;
  }

  @media (max-width: 640px) {
    .media-layout { grid-template-columns: 1fr; }
  }
</style>
