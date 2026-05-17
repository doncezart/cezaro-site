# Media App — Plan 2: Public Pages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prerequisite:** Plan 1 (Schema) must be complete. The `media_album`, `media_item`, `media_item_image`, `media_tag`, `media_item_tag` tables must exist in the database and in `schema.ts`.

**Goal:** Build the public `/media` file-explorer page and `/media/[album]` masonry gallery page, including all sub-components.

**Architecture:** Two routes share a sidebar+content shell inside `<AppWindow>`. `/media` shows a folder grid of albums. `/media/[album]` shows a masonry gallery with tag filtering, column slider, infinite scroll, and an item modal using shallow routing (`pushState`). DB queries live in a dedicated `media-queries.ts` server utility. All components are in `src/lib/components/media/`.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, Drizzle ORM, PostgreSQL, `$app/navigation` pushState for modal routing

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/lib/server/media-queries.ts` | Create | DB query helpers for albums + items |
| `src/lib/components/media/MediaSidebar.svelte` | Create | Left nav listing albums with active highlight |
| `src/lib/components/media/MediaFolderGrid.svelte` | Create | macOS folder tile grid for `/media` |
| `src/lib/components/media/MediaGalleryGrid.svelte` | Create | Masonry grid for `/media/[album]` |
| `src/lib/components/media/MediaItemModal.svelte` | Create | Full-screen item overlay with media + info |
| `src/routes/media/+page.server.ts` | Create | Load all albums with item counts |
| `src/routes/media/+page.svelte` | Modify (replace stub) | File-explorer layout |
| `src/routes/media/[album]/+page.server.ts` | Create | Load album + items + tags |
| `src/routes/media/[album]/+page.svelte` | Create | Masonry gallery layout |

---

### Task 1: DB query helpers

**Files:**
- Create: `src/lib/server/media-queries.ts`

- [ ] **Step 1: Create the file**

```typescript
// src/lib/server/media-queries.ts
import { db } from '$lib/server/db';
import {
	mediaAlbum,
	mediaItem,
	mediaItemImage,
	mediaTag,
	mediaItemTag,
	type MediaAlbum,
	type MediaItem,
	type MediaTag,
} from '$lib/server/db/schema';
import { eq, asc, desc, inArray, and, count } from 'drizzle-orm';
import { error } from '@sveltejs/kit';

export type AlbumWithCount = MediaAlbum & { itemCount: number };

export type MediaItemFull = MediaItem & {
	images: string[];           // carousel slide URLs (ordered)
	tags: MediaTag[];
};

/** All albums ordered by position, with item counts. */
export async function loadAlbums(): Promise<AlbumWithCount[]> {
	const albums = await db
		.select()
		.from(mediaAlbum)
		.orderBy(asc(mediaAlbum.position));

	if (albums.length === 0) return [];

	const albumIds = albums.map((a) => a.id);
	const counts = await db
		.select({ albumId: mediaItem.albumId, n: count() })
		.from(mediaItem)
		.where(and(inArray(mediaItem.albumId, albumIds), eq(mediaItem.visible, true)))
		.groupBy(mediaItem.albumId);

	const countMap = new Map(counts.map((c) => [c.albumId, Number(c.n)]));

	return albums.map((a) => ({ ...a, itemCount: countMap.get(a.id) ?? 0 }));
}

/** Single album by slug. Throws 404 if not found. */
export async function loadAlbum(slug: string): Promise<MediaAlbum> {
	const [album] = await db
		.select()
		.from(mediaAlbum)
		.where(eq(mediaAlbum.slug, slug));

	if (!album) error(404, `Album "${slug}" not found`);
	return album;
}

/** All visible items in an album, with carousel images and tags attached. */
export async function loadAlbumItems(albumId: number): Promise<MediaItemFull[]> {
	const items = await db
		.select()
		.from(mediaItem)
		.where(and(eq(mediaItem.albumId, albumId), eq(mediaItem.visible, true)))
		.orderBy(desc(mediaItem.createdAt));

	if (items.length === 0) return [];

	const ids = items.map((i) => i.id);

	const [imageRows, tagRows] = await Promise.all([
		db
			.select()
			.from(mediaItemImage)
			.where(inArray(mediaItemImage.itemId, ids))
			.orderBy(asc(mediaItemImage.position)),
		db
			.select({ itemId: mediaItemTag.itemId, tagId: mediaItemTag.tagId })
			.from(mediaItemTag)
			.where(inArray(mediaItemTag.itemId, ids)),
	]);

	const tagIds = [...new Set(tagRows.map((r) => r.tagId))];
	const allTags =
		tagIds.length > 0
			? await db
					.select()
					.from(mediaTag)
					.where(inArray(mediaTag.id, tagIds))
			: [];

	const tagById = new Map(allTags.map((t) => [t.id, t]));

	const imagesByItem = new Map<number, string[]>();
	for (const row of imageRows) {
		const arr = imagesByItem.get(row.itemId) ?? [];
		arr.push(row.mediaUrl);
		imagesByItem.set(row.itemId, arr);
	}

	const tagsByItem = new Map<number, MediaTag[]>();
	for (const row of tagRows) {
		const tag = tagById.get(row.tagId);
		if (!tag) continue;
		const arr = tagsByItem.get(row.itemId) ?? [];
		arr.push(tag);
		tagsByItem.set(row.itemId, arr);
	}

	return items.map((item) => ({
		...item,
		images: imagesByItem.get(item.id) ?? [],
		tags: tagsByItem.get(item.id) ?? [],
	}));
}

/** All tags that appear on at least one visible item in a given album. */
export async function loadAlbumTags(albumId: number): Promise<MediaTag[]> {
	const itemIds = (
		await db
			.select({ id: mediaItem.id })
			.from(mediaItem)
			.where(and(eq(mediaItem.albumId, albumId), eq(mediaItem.visible, true)))
	).map((r) => r.id);

	if (itemIds.length === 0) return [];

	const tagIds = [
		...new Set(
			(
				await db
					.select({ tagId: mediaItemTag.tagId })
					.from(mediaItemTag)
					.where(inArray(mediaItemTag.itemId, itemIds))
			).map((r) => r.tagId),
		),
	];

	if (tagIds.length === 0) return [];

	return db.select().from(mediaTag).where(inArray(mediaTag.id, tagIds)).orderBy(asc(mediaTag.name));
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -20
```

Expected: no output.

---

### Task 2: `<MediaSidebar>` component

**Files:**
- Create: `src/lib/components/media/MediaSidebar.svelte`

- [ ] **Step 1: Create the directory and file**

```bash
mkdir -p /home/cezar/ceza.ro-site/src/lib/components/media
```

```svelte
<!-- src/lib/components/media/MediaSidebar.svelte -->
<script lang="ts">
  import type { AlbumWithCount } from '$lib/server/media-queries';

  let {
    albums,
    activeSlug = undefined,
    totalItems = 0,
  }: {
    albums: AlbumWithCount[];
    activeSlug?: string;
    totalItems?: number;
  } = $props();
</script>

<aside class="media-sidebar">
  <div class="sidebar-header">
    <span class="sidebar-title">Media</span>
  </div>

  <nav class="sidebar-nav" aria-label="Media albums">
    <a
      href="/media"
      class="sidebar-row"
      class:sidebar-row--active={activeSlug === undefined}
    >
      <span class="sidebar-icon">🗂</span>
      <span class="sidebar-name">All Albums</span>
    </a>

    {#each albums as album (album.id)}
      <a
        href="/media/{album.slug}"
        class="sidebar-row"
        class:sidebar-row--active={activeSlug === album.slug}
      >
        <span class="sidebar-icon">📁</span>
        <span class="sidebar-name">{album.name}</span>
        {#if album.itemCount > 0}
          <span class="sidebar-count">{album.itemCount}</span>
        {/if}
      </a>
    {/each}
  </nav>

  <div class="sidebar-footer">
    {totalItems} item{totalItems === 1 ? '' : 's'}
  </div>
</aside>

<style>
  .media-sidebar {
    display: flex;
    flex-direction: column;
    width: 240px;
    min-width: 240px;
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    background: rgba(0, 0, 0, 0.03);
    overflow-y: auto;
  }
  .sidebar-header {
    padding: 16px 16px 8px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  }
  .sidebar-title {
    font-family: Lexend, sans-serif;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(0, 0, 0, 0.35);
  }
  .sidebar-nav {
    flex: 1;
    padding: 8px 6px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .sidebar-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 6px;
    text-decoration: none;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.7);
    transition: background 0.1s;
  }
  .sidebar-row:hover { background: rgba(0, 0, 0, 0.06); }
  .sidebar-row--active {
    background: rgba(0, 0, 0, 0.1);
    color: #000;
    font-weight: 500;
  }
  .sidebar-icon { font-size: 14px; flex-shrink: 0; }
  .sidebar-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sidebar-count {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.4);
    background: rgba(0, 0, 0, 0.07);
    border-radius: 10px;
    padding: 1px 6px;
    flex-shrink: 0;
  }
  .sidebar-footer {
    padding: 10px 16px;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
    font-family: Lexend, sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
  }
</style>
```

---

### Task 3: `<MediaFolderGrid>` component

**Files:**
- Create: `src/lib/components/media/MediaFolderGrid.svelte`

- [ ] **Step 1: Create the file**

```svelte
<!-- src/lib/components/media/MediaFolderGrid.svelte -->
<script lang="ts">
  import type { AlbumWithCount } from '$lib/server/media-queries';

  let { albums }: { albums: AlbumWithCount[] } = $props();
</script>

<div class="folder-grid">
  {#if albums.length === 0}
    <p class="empty">No albums yet.</p>
  {:else}
    {#each albums as album (album.id)}
      <a href="/media/{album.slug}" class="folder-tile">
        <div class="folder-icon">
          {#if album.coverUrl}
            <img src={album.coverUrl} alt="" class="folder-cover" />
          {:else}
            <span class="folder-emoji">📁</span>
          {/if}
          {#if album.itemCount > 0}
            <span class="folder-badge">{album.itemCount}</span>
          {/if}
        </div>
        <span class="folder-name">{album.name}</span>
        {#if album.description}
          <span class="folder-desc">{album.description}</span>
        {/if}
      </a>
    {/each}
  {/if}
</div>

<style>
  .folder-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 16px;
    padding: 24px;
  }
  .folder-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 16px 12px 12px;
    border-radius: 12px;
    text-decoration: none;
    background: rgba(255, 255, 255, 0.6);
    border: 1px solid rgba(0, 0, 0, 0.07);
    transition: background 0.15s, transform 0.15s, box-shadow 0.15s;
    cursor: pointer;
  }
  .folder-tile:hover {
    background: rgba(255, 255, 255, 0.85);
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
  }
  .folder-icon {
    position: relative;
    width: 72px;
    height: 72px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .folder-emoji { font-size: 56px; line-height: 1; }
  .folder-cover {
    width: 72px;
    height: 72px;
    object-fit: cover;
    border-radius: 8px;
  }
  .folder-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #e53e3e;
    color: #fff;
    font-family: Lexend, sans-serif;
    font-size: 10px;
    font-weight: 600;
    padding: 1px 5px;
    border-radius: 8px;
    min-width: 18px;
    text-align: center;
  }
  .folder-name {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    font-weight: 500;
    color: #1a1a1a;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }
  .folder-desc {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.45);
    text-align: center;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    max-width: 100%;
  }
  .empty {
    font-family: Lexend, sans-serif;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.4);
    padding: 24px;
  }
</style>
```

---

### Task 4: `<MediaGalleryGrid>` component

Ported from doncezart's `GalleryGrid.svelte` — same absolute-positioning masonry logic, adapted for `MediaItemFull` items and ceza.ro's styling.

**Files:**
- Create: `src/lib/components/media/MediaGalleryGrid.svelte`

- [ ] **Step 1: Create the file**

```svelte
<!-- src/lib/components/media/MediaGalleryGrid.svelte -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { MediaItemFull } from '$lib/server/media-queries';

  const YOUTUBE_THUMB = (id: string) => `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
  const GAP = 12;

  let {
    items,
    columns = 4,
    onItemClick,
  }: {
    items: MediaItemFull[];
    columns?: number;
    onItemClick: (item: MediaItemFull) => void;
  } = $props();

  let gridEl = $state<HTMLElement | null>(null);
  let masonryDone = $state(false);

  function colCount(): number {
    if (typeof window === 'undefined') return columns;
    if (window.innerWidth <= 540) return 1;
    if (window.innerWidth <= 900) return Math.min(columns, 3);
    if (window.innerWidth <= 1200) return Math.min(columns, 4);
    return columns;
  }

  function runMasonry(): void {
    if (!gridEl) return;
    const cols = colCount();
    const totalW = gridEl.offsetWidth;
    const colW = Math.floor((totalW - (cols - 1) * GAP) / cols);
    const heights = Array<number>(cols).fill(0);
    const children = [...gridEl.querySelectorAll<HTMLElement>(':scope > .gallery-item')];
    children.forEach((item) => {
      const shortest = heights.indexOf(Math.min(...heights));
      item.style.position = 'absolute';
      item.style.width = `${colW}px`;
      item.style.left = `${shortest * (colW + GAP)}px`;
      item.style.top = `${heights[shortest]}px`;
      heights[shortest] += item.offsetHeight + GAP;
    });
    const totalH = Math.max(...heights) - GAP;
    gridEl.style.height = `${totalH}px`;
    if (totalH > 0) masonryDone = true;
  }

  $effect(() => {
    const grid = gridEl;
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    items; columns;
    if (!grid) return;
    grid.style.position = 'relative';

    async function init() {
      await tick();
      runMasonry();
      grid.querySelectorAll('img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', runMasonry, { once: true });
          img.addEventListener('error', runMasonry, { once: true });
        }
      });
      grid.querySelectorAll<HTMLVideoElement>('video.thumb-video').forEach((video) => {
        if (video.readyState < 1) {
          video.addEventListener('loadedmetadata', runMasonry, { once: true });
        }
      });
    }

    init();
    const ro = new ResizeObserver(runMasonry);
    ro.observe(grid);
    return () => ro.disconnect();
  });

  function hoverStart(e: MouseEvent): void {
    const video = (e.currentTarget as HTMLElement).querySelector<HTMLVideoElement>('.hover-preview');
    if (!video) return;
    video.src = video.dataset.src ?? '';
    video.play().catch(() => {});
  }

  function hoverEnd(e: MouseEvent): void {
    const video = (e.currentTarget as HTMLElement).querySelector<HTMLVideoElement>('.hover-preview');
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function thumbSrc(item: MediaItemFull): string {
    if (item.thumbnailUrl) return item.thumbnailUrl;
    if (item.youtubeId) return YOUTUBE_THUMB(item.youtubeId);
    if (item.mediaUrl) return item.mediaUrl;
    return '';
  }

  const TYPE_BADGE: Record<string, string> = {
    video: '🎬',
    carousel: '▦',
    youtube: '▶',
    image: '',
  };
</script>

<div class="gallery-wrap">
  <div
    class="gallery-grid"
    class:gallery-grid--ready={masonryDone}
    bind:this={gridEl}
  >
    {#each items as item (item.id)}
      {@const badge = TYPE_BADGE[item.mediaType] ?? ''}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="gallery-item"
        onclick={() => onItemClick(item)}
        onkeydown={(e) => e.key === 'Enter' && onItemClick(item)}
        onmouseenter={item.previewUrl ? hoverStart : undefined}
        onmouseleave={item.previewUrl ? hoverEnd : undefined}
        role="button"
        tabindex="0"
        aria-label="Open {item.title}"
      >
        {#if item.mediaType === 'video' && item.mediaUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            src={item.mediaUrl}
            muted
            playsinline
            preload="metadata"
            class="thumb-video"
            onloadeddata={(e) => { (e.currentTarget as HTMLVideoElement).currentTime = 0.001; }}
          ></video>
        {:else}
          <img src={thumbSrc(item)} alt={item.title ?? ''} loading="lazy" />
        {/if}

        {#if item.previewUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            class="hover-preview"
            data-src={item.previewUrl}
            muted
            playsinline
            loop
            tabindex="-1"
          ></video>
        {/if}

        {#if badge}
          <span class="type-badge">{badge}</span>
        {/if}
        {#if item.mediaType === 'carousel' && item.images.length > 1}
          <span class="carousel-count">{item.images.length}</span>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .gallery-wrap { width: 100%; }
  .gallery-grid { opacity: 0; transition: opacity 0.2s; }
  .gallery-grid--ready { opacity: 1; }
  .gallery-item {
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
    position: relative;
    background: rgba(0, 0, 0, 0.05);
  }
  .gallery-item:hover { box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15); }
  .gallery-item img,
  .gallery-item video.thumb-video {
    width: 100%;
    display: block;
    border-radius: 8px;
  }
  .hover-preview {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 8px;
    pointer-events: none;
  }
  .type-badge {
    position: absolute;
    top: 6px;
    left: 6px;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-size: 12px;
    padding: 2px 6px;
    border-radius: 6px;
    pointer-events: none;
  }
  .carousel-count {
    position: absolute;
    top: 6px;
    right: 6px;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-family: Lexend, sans-serif;
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 6px;
    pointer-events: none;
  }
</style>
```

---

### Task 5: `<MediaItemModal>` component

**Files:**
- Create: `src/lib/components/media/MediaItemModal.svelte`

- [ ] **Step 1: Create the file**

```svelte
<!-- src/lib/components/media/MediaItemModal.svelte -->
<script lang="ts">
  import type { MediaItemFull } from '$lib/server/media-queries';

  let {
    item,
    onClose,
  }: {
    item: MediaItemFull;
    onClose: () => void;
  } = $props();

  let carouselIndex = $state(0);

  $effect(() => {
    // Reset carousel when item changes
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    item;
    carouselIndex = 0;
  });

  // Lock body scroll
  $effect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  });

  function prev(): void { if (carouselIndex > 0) carouselIndex--; }
  function next(): void {
    const max = item.mediaType === 'carousel' ? item.images.length - 1 : 0;
    if (carouselIndex < max) carouselIndex++;
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  }

  const formattedDate = item.createdAt
    ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(item.createdAt),
      )
    : '';
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="modal-backdrop" onclick={onClose} onkeydown={(e) => e.key === 'Enter' && onClose()} role="button" tabindex="-1" aria-label="Close">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal" onclick={(e) => e.stopPropagation()}>
    <!-- Header -->
    <div class="modal-header">
      <span class="modal-title">{item.title}</span>
      <button class="modal-close" onclick={onClose} aria-label="Close">✕</button>
    </div>

    <!-- Body: media left, info right -->
    <div class="modal-body">
      <!-- Media area -->
      <div class="modal-media">
        {#if item.mediaType === 'youtube' && item.youtubeId}
          <!-- svelte-ignore a11y_media_has_caption -->
          <iframe
            src="https://www.youtube.com/embed/{item.youtubeId}"
            title={item.title ?? 'YouTube video'}
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
            class="youtube-embed"
          ></iframe>
        {:else if item.mediaType === 'video' && item.mediaUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            src={item.mediaUrl}
            controls
            playsinline
            class="media-video"
          ></video>
        {:else if item.mediaType === 'carousel' && item.images.length > 0}
          <div class="carousel">
            <img src={item.images[carouselIndex]} alt="{item.title} ({carouselIndex + 1}/{item.images.length})" class="carousel-img" />
            {#if item.images.length > 1}
              <button class="carousel-btn carousel-btn--prev" onclick={prev} disabled={carouselIndex === 0} aria-label="Previous">‹</button>
              <button class="carousel-btn carousel-btn--next" onclick={next} disabled={carouselIndex === item.images.length - 1} aria-label="Next">›</button>
              <div class="carousel-dots">
                {#each item.images as _, i}
                  <button
                    class="dot"
                    class:dot--active={i === carouselIndex}
                    onclick={() => (carouselIndex = i)}
                    aria-label="Slide {i + 1}"
                  ></button>
                {/each}
              </div>
            {/if}
          </div>
        {:else if item.mediaUrl}
          <img src={item.mediaUrl} alt={item.title ?? ''} class="media-image" />
        {:else if item.thumbnailUrl}
          <img src={item.thumbnailUrl} alt={item.title ?? ''} class="media-image" />
        {/if}
      </div>

      <!-- Info area -->
      <div class="modal-info">
        {#if item.description}
          <p class="info-description">{item.description}</p>
        {/if}
        {#if item.notes}
          <p class="info-notes">{item.notes}</p>
        {/if}
        {#if item.creatorName}
          <div class="info-row">
            <span class="info-label">By</span>
            {#if item.creatorUrl}
              <a href={item.creatorUrl} target="_blank" rel="noopener noreferrer" class="info-link">{item.creatorName}</a>
            {:else}
              <span class="info-value">{item.creatorName}</span>
            {/if}
          </div>
        {/if}
        {#if item.sourceUrl}
          <div class="info-row">
            <span class="info-label">Source</span>
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" class="info-link">↗ Original</a>
          </div>
        {/if}
        {#if item.tags.length > 0}
          <div class="info-tags">
            {#each item.tags as tag (tag.id)}
              <span class="tag">{tag.name}</span>
            {/each}
          </div>
        {/if}
        {#if formattedDate}
          <span class="info-date">{formattedDate}</span>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .modal {
    background: rgba(255, 255, 255, 0.97);
    border-radius: 16px;
    width: min(900px, 100%);
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 32px 80px rgba(0, 0, 0, 0.4);
  }
  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    flex-shrink: 0;
  }
  .modal-title {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    font-weight: 500;
    color: #1a1a1a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .modal-close {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: none;
    background: rgba(0, 0, 0, 0.06);
    cursor: pointer;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .modal-close:hover { background: rgba(0, 0, 0, 0.12); }
  .modal-body {
    display: grid;
    grid-template-columns: 3fr 2fr;
    overflow: hidden;
    flex: 1;
  }
  .modal-media {
    overflow: auto;
    padding: 16px;
    background: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .media-image, .media-video { max-width: 100%; max-height: 100%; border-radius: 6px; }
  .youtube-embed { width: 100%; aspect-ratio: 16/9; border-radius: 6px; }
  .carousel { position: relative; width: 100%; }
  .carousel-img { width: 100%; border-radius: 6px; display: block; }
  .carousel-btn {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    border: none;
    cursor: pointer;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .carousel-btn:disabled { opacity: 0.3; cursor: default; }
  .carousel-btn--prev { left: 8px; }
  .carousel-btn--next { right: 8px; }
  .carousel-dots {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 6px;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.5);
    cursor: pointer;
    padding: 0;
  }
  .dot--active { background: #fff; }
  .modal-info {
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .info-description, .info-notes {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: #2a2a2a;
    line-height: 1.6;
    margin: 0;
  }
  .info-notes { color: rgba(0, 0, 0, 0.55); font-style: italic; }
  .info-row {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-family: Lexend, sans-serif;
    font-size: 13px;
  }
  .info-label { color: rgba(0, 0, 0, 0.4); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
  .info-value { color: #1a1a1a; }
  .info-link { color: #1a1a1a; text-decoration: underline; }
  .info-link:hover { color: #000; }
  .info-tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.07);
    color: rgba(0, 0, 0, 0.6);
  }
  .info-date {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
    margin-top: auto;
  }

  @media (max-width: 640px) {
    .modal-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .modal-media { max-height: 50vh; }
  }
</style>
```

---

### Task 6: `/media` server load + page

**Files:**
- Create: `src/routes/media/+page.server.ts`
- Modify: `src/routes/media/+page.svelte`

- [ ] **Step 1: Create `+page.server.ts`**

```typescript
// src/routes/media/+page.server.ts
import { loadAlbums, loadAlbumItems } from '$lib/server/media-queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const albums = await loadAlbums();
	return { albums };
};
```

- [ ] **Step 2: Replace `+page.svelte`**

```svelte
<!-- src/routes/media/+page.svelte -->
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import MediaSidebar from '$lib/components/media/MediaSidebar.svelte';
  import MediaFolderGrid from '$lib/components/media/MediaFolderGrid.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let totalItems = $derived(data.albums.reduce((s, a) => s + a.itemCount, 0));
</script>

<svelte:head>
  <title>Media — ceza.ro</title>
  <meta name="description" content="Photos, videos, and curated media." />
</svelte:head>

<AppWindow title="Media" icon="/icons/media.svg" scrollable={false}>
  <div class="media-layout">
    <MediaSidebar albums={data.albums} totalItems={totalItems} />
    <main class="media-main">
      <MediaFolderGrid albums={data.albums} />
    </main>
  </div>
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
  }
</style>
```

---

### Task 7: `/media/[album]` server load + page

**Files:**
- Create: `src/routes/media/[album]/+page.server.ts`
- Create: `src/routes/media/[album]/+page.svelte`

- [ ] **Step 1: Create `+page.server.ts`**

```typescript
// src/routes/media/[album]/+page.server.ts
import { loadAlbums, loadAlbum, loadAlbumItems, loadAlbumTags } from '$lib/server/media-queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [albums, album] = await Promise.all([
		loadAlbums(),
		loadAlbum(params.album),
	]);

	const [items, tags] = await Promise.all([
		loadAlbumItems(album.id),
		loadAlbumTags(album.id),
	]);

	return { albums, album, items, tags };
};
```

- [ ] **Step 2: Create `+page.svelte`**

```svelte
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
```

- [ ] **Step 3: Verify TypeScript compiles cleanly**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -30
```

Expected: no output.

- [ ] **Step 4: Verify the dev server starts without errors**

```bash
cd /home/cezar/ceza.ro-site && pnpm dev 2>&1 | head -20
```

Expected: `VITE ready` with no red errors. Visit `http://localhost:5173/media` — should show the file-explorer layout. If no albums exist yet, the folder grid is empty (correct).

---

### Task 8: Commit

- [ ] **Step 1: Commit all public page work**

```bash
cd /home/cezar/ceza.ro-site && git add \
  src/lib/server/media-queries.ts \
  src/lib/components/media/ \
  src/routes/media/ \
  && git commit -m "feat(media): public file-explorer and album gallery pages"
```
