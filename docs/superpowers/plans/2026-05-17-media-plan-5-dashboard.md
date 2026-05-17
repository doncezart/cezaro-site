# Media App — Plan 5: Dashboard

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prerequisite:** Plans 1–4 complete. Schema, public pages, presign endpoint, `MediaUploader`, `generateImageThumbnailAsync`, and `generateVideoPreviewAsync` all exist and compile cleanly.

**Goal:** Full dashboard CRUD for the media app:
- `/dashboard/media` — item list with album filter, visibility toggle, delete
- `/dashboard/media/new` — create a new media item (upload + metadata)
- `/dashboard/media/[id]/edit` — edit an existing item
- `/dashboard/media/albums` — album list with inline reorder/delete
- `/dashboard/media/albums/new` — create album
- `/dashboard/media/albums/[id]/edit` — edit album
- `/dashboard/media/tags` — tag list with inline rename/delete

All routes are inside `src/routes/dashboard/` which already has auth protection via the `+layout.server.ts`.

**Tech Stack:** SvelteKit actions, Drizzle ORM, `<MediaUploader>` from Plan 3, `generateImageThumbnailAsync` + `generateVideoPreviewAsync` from Plan 4, `enhance` from `$app/forms`.

---

## File Map

| File | Action |
|---|---|
| `src/routes/dashboard/media/+page.server.ts` | Replace stub |
| `src/routes/dashboard/media/+page.svelte` | Replace stub |
| `src/routes/dashboard/media/new/+page.server.ts` | Create |
| `src/routes/dashboard/media/new/+page.svelte` | Create |
| `src/routes/dashboard/media/[id]/edit/+page.server.ts` | Create |
| `src/routes/dashboard/media/[id]/edit/+page.svelte` | Create |
| `src/routes/dashboard/media/albums/+page.server.ts` | Create |
| `src/routes/dashboard/media/albums/+page.svelte` | Create |
| `src/routes/dashboard/media/albums/new/+page.server.ts` | Create |
| `src/routes/dashboard/media/albums/new/+page.svelte` | Create |
| `src/routes/dashboard/media/albums/[id]/edit/+page.server.ts` | Create |
| `src/routes/dashboard/media/albums/[id]/edit/+page.svelte` | Create |
| `src/routes/dashboard/media/tags/+page.server.ts` | Create |
| `src/routes/dashboard/media/tags/+page.svelte` | Create |

---

### Task 1: Media item list — `/dashboard/media`

**Files:**
- Modify: `src/routes/dashboard/media/+page.server.ts`
- Modify: `src/routes/dashboard/media/+page.svelte`

- [ ] **Step 1: Create/replace `+page.server.ts`**

```typescript
// src/routes/dashboard/media/+page.server.ts
import { db } from '$lib/server/db';
import { mediaItem, mediaAlbum } from '$lib/server/db/schema';
import { asc, desc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { deleteFromR2 } from '$lib/server/r2';
import type { PageServerLoad, Actions } from './$types';

function urlToKey(url: string | null | undefined): string | null {
	if (!url) return null;
	try { return new URL(url).pathname.slice(1); } catch { return null; }
}

export const load: PageServerLoad = async () => {
	const [items, albums] = await Promise.all([
		db.select().from(mediaItem).orderBy(desc(mediaItem.createdAt)),
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
	]);
	return { items, albums };
};

export const actions: Actions = {
	delete: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });

		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item) return fail(404, { error: 'Not found.' });

		await db.delete(mediaItem).where(eq(mediaItem.id, id));

		// Best-effort R2 cleanup
		const keysToDelete = [
			urlToKey(item.mediaUrl),
			urlToKey(item.thumbnailUrl),
			urlToKey(item.previewUrl),
		].filter((k): k is string => k !== null);
		await Promise.allSettled(keysToDelete.map((key) => deleteFromR2(key)));

		return { deleted: true };
	},

	toggleVisible: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const visible = data.get('visible') === 'true';
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.update(mediaItem).set({ visible: !visible }).where(eq(mediaItem.id, id));
		return { toggled: true };
	},
};
```

- [ ] **Step 2: Create/replace `+page.svelte`**

```svelte
<!-- src/routes/dashboard/media/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let albumFilter = $state('all');
  let typeFilter = $state('all');
  let searchQuery = $state('');
  let deletingId = $state<number | null>(null);

  let filteredItems = $derived(
    data.items.filter((item) => {
      if (albumFilter !== 'all' && String(item.albumId) !== albumFilter) return false;
      if (typeFilter !== 'all' && item.mediaType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!item.title.toLowerCase().includes(q)) return false;
      }
      return true;
    }),
  );

  const YOUTUBE_THUMB = (id: string) => `https://img.youtube.com/vi/${id}/mqdefault.jpg`;

  function thumbSrc(item: typeof data.items[0]): string | null {
    if (item.thumbnailUrl) return item.thumbnailUrl;
    if (item.youtubeId) return YOUTUBE_THUMB(item.youtubeId);
    if (item.mediaType === 'image' && item.mediaUrl) return item.mediaUrl;
    return null;
  }

  const TYPE_ICON: Record<string, string> = { video: '🎬', carousel: '▦', youtube: '▶', image: '🖼' };
</script>

<svelte:head><title>Media — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Media" actionLabel="New item" actionHref="/dashboard/media/new" />

<div class="toolbar">
  <input class="filter-search" type="search" placeholder="Search items…" bind:value={searchQuery} aria-label="Search" />
  <select class="filter-select" bind:value={albumFilter} aria-label="Filter by album">
    <option value="all">All albums</option>
    {#each data.albums as album (album.id)}
      <option value={String(album.id)}>{album.name}</option>
    {/each}
  </select>
  <select class="filter-select" bind:value={typeFilter} aria-label="Filter by type">
    <option value="all">All types</option>
    <option value="image">Image</option>
    <option value="video">Video</option>
    <option value="carousel">Carousel</option>
    <option value="youtube">YouTube</option>
  </select>
  <a href="/dashboard/media/albums" class="albums-link">Manage albums</a>
  <a href="/dashboard/media/tags" class="albums-link">Manage tags</a>
</div>

{#if filteredItems.length === 0}
  <p class="empty">No items match the current filter.</p>
{:else}
  <div class="item-list">
    {#each filteredItems as item (item.id)}
      {@const thumb = thumbSrc(item)}
      <div class="item-row" class:item-row--hidden={!item.visible}>
        <div class="item-thumb">
          {#if thumb}
            <img src={thumb} alt="" class="thumb-img" />
          {:else}
            <span class="thumb-placeholder">{TYPE_ICON[item.mediaType] ?? '?'}</span>
          {/if}
        </div>
        <div class="item-info">
          <span class="item-title">{item.title}</span>
          <span class="item-meta">
            {TYPE_ICON[item.mediaType] ?? item.mediaType}
            {item.mediaType}
            {#if !item.visible}<span class="hidden-badge">hidden</span>{/if}
          </span>
        </div>
        <div class="item-actions">
          <a href="/dashboard/media/{item.id}/edit" class="action-edit">Edit</a>
          <form method="POST" action="?/toggleVisible" use:enhance>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="visible" value={String(item.visible)} />
            <button type="submit" class="action-toggle">
              {item.visible ? 'Hide' : 'Show'}
            </button>
          </form>
          {#if deletingId === item.id}
            <form method="POST" action="?/delete" use:enhance={() => {
              return ({ update }) => { deletingId = null; update(); };
            }}>
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" class="action-delete action-delete--confirm">Confirm delete</button>
            </form>
            <button class="action-cancel" onclick={() => (deletingId = null)}>Cancel</button>
          {:else}
            <button class="action-delete" onclick={() => (deletingId = item.id)}>Delete</button>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .toolbar { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
  .filter-search { flex: 1; min-width: 160px; padding: 7px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .filter-select { padding: 7px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .albums-link { padding: 7px 14px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.6); text-decoration: none; white-space: nowrap; }
  .albums-link:hover { background: rgba(0,0,0,0.04); }
  .empty { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); padding: 24px 0; }
  .item-list { display: flex; flex-direction: column; gap: 2px; }
  .item-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    border-radius: 8px;
    background: rgba(255,255,255,0.6);
    border: 1px solid rgba(0,0,0,0.06);
  }
  .item-row--hidden { opacity: 0.5; }
  .item-thumb { width: 48px; height: 36px; flex-shrink: 0; border-radius: 4px; overflow: hidden; background: rgba(0,0,0,0.06); display: flex; align-items: center; justify-content: center; }
  .thumb-img { width: 100%; height: 100%; object-fit: cover; }
  .thumb-placeholder { font-size: 18px; }
  .item-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .item-title { font-family: Lexend, sans-serif; font-size: 13px; color: #1a1a1a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item-meta { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.4); display: flex; gap: 6px; align-items: center; }
  .hidden-badge { background: rgba(0,0,0,0.1); border-radius: 4px; padding: 1px 5px; font-size: 10px; }
  .item-actions { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
  .action-edit { font-family: Lexend, sans-serif; font-size: 12px; color: #1a1a1a; text-decoration: none; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; }
  .action-edit:hover { background: rgba(0,0,0,0.04); }
  .action-toggle { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; background: transparent; }
  .action-delete { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(200,50,50,0.3); border-radius: 5px; background: transparent; color: #c53030; }
  .action-delete--confirm { background: #c53030; color: #fff; border-color: #c53030; }
  .action-cancel { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; }
</style>
```

---

### Task 2: New media item — `/dashboard/media/new`

**Files:**
- Create: `src/routes/dashboard/media/new/+page.server.ts`
- Create: `src/routes/dashboard/media/new/+page.svelte`

- [ ] **Step 1: Create `+page.server.ts`**

```typescript
// src/routes/dashboard/media/new/+page.server.ts
import { db } from '$lib/server/db';
import { mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	const [albums, tags] = await Promise.all([
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
		db.select().from(mediaTag).orderBy(mediaTag.name),
	]);
	return { albums, tags };
};

function extractYoutubeId(input: string): string | null {
	const trimmed = input.trim();
	if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
	try {
		const url = new URL(trimmed);
		if (url.hostname.includes('youtube.com')) return url.searchParams.get('v');
		if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('?')[0];
	} catch { /* invalid URL */ }
	return null;
}

export const actions: Actions = {
	default: async ({ request }) => {
		const data = await request.formData();

		const title = data.get('title')?.toString().trim();
		if (!title) return fail(400, { error: 'Title is required.' });

		const description = data.get('description')?.toString().trim() || null;
		const notes = data.get('notes')?.toString().trim() || null;
		const albumId = data.get('album_id') ? Number(data.get('album_id')) : null;
		const creatorName = data.get('creator_name')?.toString().trim() || null;
		const creatorUrl = data.get('creator_url')?.toString().trim() || null;
		const sourceUrl = data.get('source_url')?.toString().trim() || null;
		const visible = data.get('visible') !== 'false';
		const tagIds = data.getAll('tags').map(Number).filter(Boolean);

		// Media type is determined by what was uploaded:
		// - youtube_input present → youtube
		// - slide_urls[] present (multiple) → carousel
		// - media_type == 'video' → video
		// - else → image

		const youtubeInput = data.get('youtube_input')?.toString().trim() || null;
		const mediaTypeField = data.get('media_type')?.toString() || 'image';
		const mediaUrl = data.get('media_url')?.toString().trim() || null;
		const slideUrlsRaw = data.getAll('slide_urls');
		const slideUrls = slideUrlsRaw.map((s) => s.toString()).filter(Boolean);

		let mediaType: string;
		let finalMediaUrl: string | null = null;
		let youtubeId: string | null = null;

		if (youtubeInput) {
			const id = extractYoutubeId(youtubeInput);
			if (!id) return fail(400, { error: 'Invalid YouTube URL or ID.' });
			mediaType = 'youtube';
			youtubeId = id;
		} else if (slideUrls.length > 1) {
			mediaType = 'carousel';
		} else if (mediaTypeField === 'video') {
			mediaType = 'video';
			finalMediaUrl = mediaUrl;
			if (!finalMediaUrl) return fail(400, { error: 'Video URL is required.' });
		} else {
			mediaType = 'image';
			finalMediaUrl = mediaUrl;
			if (!finalMediaUrl) return fail(400, { error: 'Image URL is required.' });
		}

		const [newItem] = await db
			.insert(mediaItem)
			.values({
				title,
				description,
				notes,
				albumId,
				mediaType,
				mediaUrl: finalMediaUrl,
				youtubeId,
				sourceUrl,
				creatorName,
				creatorUrl,
				visible,
			})
			.returning({ id: mediaItem.id });

		// Insert carousel slides
		if (mediaType === 'carousel' && slideUrls.length > 0) {
			await db.insert(mediaItemImage).values(
				slideUrls.map((url, i) => ({
					itemId: newItem.id,
					mediaUrl: url,
					position: i,
				})),
			);
		}

		// Insert tags
		if (tagIds.length > 0) {
			await db.insert(mediaItemTag).values(
				tagIds.map((tagId) => ({ itemId: newItem.id, tagId })),
			);
		}

		// Fire-and-forget generation
		if (mediaType === 'image' && finalMediaUrl) {
			generateImageThumbnailAsync(newItem.id, finalMediaUrl).catch(console.error);
		}
		if (mediaType === 'video' && finalMediaUrl) {
			generateVideoPreviewAsync(newItem.id, finalMediaUrl).catch(console.error);
		}

		redirect(302, '/dashboard/media');
	},
};
```

- [ ] **Step 2: Create `+page.svelte`**

```svelte
<!-- src/routes/dashboard/media/new/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import MediaUploader from '$lib/components/media/MediaUploader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  // Results from MediaUploader
  type UploadResult = { key: string; publicUrl: string; contentType: string; filename: string };
  let uploadResults = $state<UploadResult[]>([]);
  let youtubeInput = $state('');
  let mediaType = $state<'image' | 'video' | 'carousel' | 'youtube' | null>(null);

  function handleUploaded(results: UploadResult[]): void {
    uploadResults = results;
    if (results.length === 1 && results[0].contentType.startsWith('video/')) {
      mediaType = 'video';
    } else if (results.length > 1) {
      mediaType = 'carousel';
    } else {
      mediaType = 'image';
    }
  }

  function handleYoutube(input: string): void {
    youtubeInput = input;
    mediaType = 'youtube';
    uploadResults = [];
  }

  let uploadDone = $derived(mediaType !== null);
</script>

<svelte:head><title>New media item — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="New media item" />

{#if form?.error}
  <p class="form-error">{form.error}</p>
{/if}

<div class="layout">
  <!-- Upload area (right on wide screens, top on mobile) -->
  <section class="upload-section">
    <h2 class="section-label">Upload / YouTube</h2>
    <MediaUploader onUploaded={handleUploaded} onYoutube={handleYoutube} />
    {#if uploadDone}
      <p class="upload-done-msg">
        ✓ Ready — {mediaType === 'youtube' ? 'YouTube video' : `${uploadResults.length} file${uploadResults.length > 1 ? 's' : ''} uploaded`}. Fill in the metadata and save.
      </p>
    {/if}
  </section>

  <!-- Metadata form -->
  <section class="form-section">
    <h2 class="section-label">Metadata</h2>
    <form method="POST" use:enhance class="meta-form">
      <!-- Hidden fields for upload results -->
      {#if mediaType === 'youtube'}
        <input type="hidden" name="youtube_input" value={youtubeInput} />
      {:else if mediaType === 'carousel'}
        {#each uploadResults as r}
          <input type="hidden" name="slide_urls" value={r.publicUrl} />
        {/each}
      {:else if uploadResults.length === 1}
        <input type="hidden" name="media_url" value={uploadResults[0].publicUrl} />
        <input type="hidden" name="media_type" value={mediaType ?? 'image'} />
      {/if}

      <label class="field">
        <span class="field-label">Title <span class="required">*</span></span>
        <input type="text" name="title" class="text-input" required placeholder="e.g. Sunset at the lake" />
      </label>

      <label class="field">
        <span class="field-label">Description</span>
        <textarea name="description" class="text-area" rows="3" placeholder="Short visible description"></textarea>
      </label>

      <label class="field">
        <span class="field-label">Internal notes</span>
        <textarea name="notes" class="text-area" rows="2" placeholder="Private notes (not shown publicly)"></textarea>
      </label>

      <label class="field">
        <span class="field-label">Album</span>
        <select name="album_id" class="select-input">
          <option value="">— No album —</option>
          {#each data.albums as album (album.id)}
            <option value={album.id}>{album.name}</option>
          {/each}
        </select>
      </label>

      <label class="field">
        <span class="field-label">Creator name</span>
        <input type="text" name="creator_name" class="text-input" placeholder="Artist or creator" />
      </label>

      <label class="field">
        <span class="field-label">Creator URL</span>
        <input type="url" name="creator_url" class="text-input" placeholder="https://…" />
      </label>

      <label class="field">
        <span class="field-label">Source URL</span>
        <input type="url" name="source_url" class="text-input" placeholder="https://…" />
      </label>

      <fieldset class="tags-fieldset">
        <legend class="field-label">Tags</legend>
        <div class="tags-grid">
          {#each data.tags as tag (tag.id)}
            <label class="tag-checkbox">
              <input type="checkbox" name="tags" value={tag.id} />
              {tag.name}
            </label>
          {/each}
        </div>
      </fieldset>

      <label class="field field--inline">
        <input type="checkbox" name="visible" value="true" checked />
        Visible on public /media page
      </label>

      <div class="form-actions">
        <button type="submit" class="btn-primary" disabled={!uploadDone}>Save item</button>
        <a href="/dashboard/media" class="btn-secondary">Cancel</a>
      </div>
    </form>
  </section>
</div>

<style>
  .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  .section-label { font-family: Lexend, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(0,0,0,0.35); margin-bottom: 14px; }
  .upload-section, .form-section { display: flex; flex-direction: column; }
  .upload-done-msg { font-family: Lexend, sans-serif; font-size: 12px; color: #16a34a; margin-top: 10px; }
  .meta-form { display: flex; flex-direction: column; gap: 16px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field--inline { flex-direction: row; align-items: center; gap: 8px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .required { color: #c53030; }
  .text-input, .select-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .tags-fieldset { border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; padding: 10px 12px; }
  .tags-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .tag-checkbox { display: flex; align-items: center; gap: 6px; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .form-actions { display: flex; gap: 10px; margin-top: 8px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
```

---

### Task 3: Edit media item — `/dashboard/media/[id]/edit`

**Files:**
- Create: `src/routes/dashboard/media/[id]/edit/+page.server.ts`
- Create: `src/routes/dashboard/media/[id]/edit/+page.svelte`

- [ ] **Step 1: Create `+page.server.ts`**

```typescript
// src/routes/dashboard/media/[id]/edit/+page.server.ts
import { db } from '$lib/server/db';
import {
	mediaAlbum, mediaItem, mediaItemImage, mediaTag, mediaItemTag,
} from '$lib/server/db/schema';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';
import { generateImageThumbnailAsync } from '$lib/server/media-upload';
import { generateVideoPreviewAsync } from '$lib/server/media-preview';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = Number(params.id);
	if (!id) error(404, 'Not found');

	const [[item], albums, tags, images, itemTagRows] = await Promise.all([
		db.select().from(mediaItem).where(eq(mediaItem.id, id)),
		db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position)),
		db.select().from(mediaTag).orderBy(mediaTag.name),
		db.select().from(mediaItemImage).where(eq(mediaItemImage.itemId, id)).orderBy(asc(mediaItemImage.position)),
		db.select().from(mediaItemTag).where(eq(mediaItemTag.itemId, id)),
	]);

	if (!item) error(404, 'Media item not found');

	return {
		item,
		albums,
		tags,
		images,
		selectedTagIds: itemTagRows.map((r) => r.tagId),
	};
};

export const actions: Actions = {
	save: async ({ request, params }) => {
		const id = Number(params.id);
		if (!id) return fail(400, { error: 'Invalid id.' });

		const data = await request.formData();

		const title = data.get('title')?.toString().trim();
		if (!title) return fail(400, { error: 'Title is required.' });

		const description = data.get('description')?.toString().trim() || null;
		const notes = data.get('notes')?.toString().trim() || null;
		const albumId = data.get('album_id') ? Number(data.get('album_id')) : null;
		const creatorName = data.get('creator_name')?.toString().trim() || null;
		const creatorUrl = data.get('creator_url')?.toString().trim() || null;
		const sourceUrl = data.get('source_url')?.toString().trim() || null;
		const visible = data.get('visible') !== 'false';
		const tagIds = data.getAll('tags').map(Number).filter(Boolean);

		await db.update(mediaItem)
			.set({ title, description, notes, albumId, creatorName, creatorUrl, sourceUrl, visible, updatedAt: new Date() })
			.where(eq(mediaItem.id, id));

		// Replace tags
		await db.delete(mediaItemTag).where(eq(mediaItemTag.itemId, id));
		if (tagIds.length > 0) {
			await db.insert(mediaItemTag).values(tagIds.map((tagId) => ({ itemId: id, tagId })));
		}

		redirect(302, '/dashboard/media');
	},

	regenerateThumbnail: async ({ params }) => {
		const id = Number(params.id);
		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item || !item.mediaUrl) return fail(400, { error: 'No media URL to process.' });
		generateImageThumbnailAsync(id, item.mediaUrl).catch(console.error);
		return { regenerating: true };
	},

	regeneratePreview: async ({ params }) => {
		const id = Number(params.id);
		const [item] = await db.select().from(mediaItem).where(eq(mediaItem.id, id));
		if (!item || !item.mediaUrl) return fail(400, { error: 'No media URL to process.' });
		generateVideoPreviewAsync(id, item.mediaUrl).catch(console.error);
		return { regenerating: true };
	},
};
```

- [ ] **Step 2: Create `+page.svelte`**

```svelte
<!-- src/routes/dashboard/media/[id]/edit/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Edit "{data.item.title}" — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Edit media item" />

{#if form?.error}
  <p class="form-error">{form.error}</p>
{/if}
{#if form?.regenerating}
  <p class="form-success">Regeneration started in background.</p>
{/if}

<div class="layout">
  <!-- Media preview (left) -->
  <section class="preview-section">
    <h2 class="section-label">Media</h2>
    {#if data.item.thumbnailUrl}
      <img src={data.item.thumbnailUrl} alt="" class="preview-thumb" />
    {:else if data.item.youtubeId}
      <img src="https://img.youtube.com/vi/{data.item.youtubeId}/mqdefault.jpg" alt="" class="preview-thumb" />
    {:else if data.item.mediaUrl && data.item.mediaType === 'image'}
      <img src={data.item.mediaUrl} alt="" class="preview-thumb" />
    {:else if data.item.mediaType === 'video'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video src={data.item.mediaUrl} muted playsinline class="preview-video" controls></video>
    {:else}
      <p class="no-preview">No preview available.</p>
    {/if}

    <div class="regen-row">
      {#if data.item.mediaType === 'image' || data.item.mediaType === 'carousel'}
        <form method="POST" action="?/regenerateThumbnail" use:enhance>
          <button type="submit" class="btn-regen">↻ Regenerate thumbnail</button>
        </form>
      {/if}
      {#if data.item.mediaType === 'video'}
        <form method="POST" action="?/regeneratePreview" use:enhance>
          <button type="submit" class="btn-regen">↻ Regenerate preview</button>
        </form>
      {/if}
    </div>

    {#if data.images.length > 0}
      <div class="carousel-thumbs">
        {#each data.images as img (img.id)}
          <img src={img.thumbnailUrl ?? img.mediaUrl} alt="Slide {img.position + 1}" class="carousel-thumb" />
        {/each}
      </div>
    {/if}
  </section>

  <!-- Metadata form -->
  <section class="form-section">
    <h2 class="section-label">Metadata</h2>
    <form method="POST" action="?/save" use:enhance class="meta-form">
      <label class="field">
        <span class="field-label">Title <span class="required">*</span></span>
        <input type="text" name="title" class="text-input" required value={data.item.title} />
      </label>

      <label class="field">
        <span class="field-label">Description</span>
        <textarea name="description" class="text-area" rows="3">{data.item.description ?? ''}</textarea>
      </label>

      <label class="field">
        <span class="field-label">Internal notes</span>
        <textarea name="notes" class="text-area" rows="2">{data.item.notes ?? ''}</textarea>
      </label>

      <label class="field">
        <span class="field-label">Album</span>
        <select name="album_id" class="select-input">
          <option value="">— No album —</option>
          {#each data.albums as album (album.id)}
            <option value={album.id} selected={album.id === data.item.albumId}>{album.name}</option>
          {/each}
        </select>
      </label>

      <label class="field">
        <span class="field-label">Creator name</span>
        <input type="text" name="creator_name" class="text-input" value={data.item.creatorName ?? ''} />
      </label>

      <label class="field">
        <span class="field-label">Creator URL</span>
        <input type="url" name="creator_url" class="text-input" value={data.item.creatorUrl ?? ''} />
      </label>

      <label class="field">
        <span class="field-label">Source URL</span>
        <input type="url" name="source_url" class="text-input" value={data.item.sourceUrl ?? ''} />
      </label>

      <fieldset class="tags-fieldset">
        <legend class="field-label">Tags</legend>
        <div class="tags-grid">
          {#each data.tags as tag (tag.id)}
            <label class="tag-checkbox">
              <input type="checkbox" name="tags" value={tag.id} checked={data.selectedTagIds.includes(tag.id)} />
              {tag.name}
            </label>
          {/each}
        </div>
      </fieldset>

      <label class="field field--inline">
        <input type="checkbox" name="visible" value="true" checked={data.item.visible} />
        Visible on public /media page
      </label>

      <div class="form-actions">
        <button type="submit" class="btn-primary">Save changes</button>
        <a href="/dashboard/media" class="btn-secondary">Cancel</a>
      </div>
    </form>
  </section>
</div>

<style>
  .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  .section-label { font-family: Lexend, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(0,0,0,0.35); margin-bottom: 14px; }
  .preview-section, .form-section { display: flex; flex-direction: column; gap: 14px; }
  .preview-thumb { width: 100%; border-radius: 8px; object-fit: cover; max-height: 300px; }
  .preview-video { width: 100%; border-radius: 8px; }
  .no-preview { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .regen-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn-regen { font-family: Lexend, sans-serif; font-size: 12px; padding: 6px 12px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; cursor: pointer; background: transparent; }
  .carousel-thumbs { display: flex; gap: 8px; flex-wrap: wrap; }
  .carousel-thumb { width: 64px; height: 48px; object-fit: cover; border-radius: 4px; }
  .meta-form { display: flex; flex-direction: column; gap: 16px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field--inline { flex-direction: row; align-items: center; gap: 8px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .required { color: #c53030; }
  .text-input, .select-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .tags-fieldset { border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; padding: 10px 12px; }
  .tags-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .tag-checkbox { display: flex; align-items: center; gap: 6px; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .form-actions { display: flex; gap: 10px; margin-top: 8px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
  .form-success { font-family: Lexend, sans-serif; font-size: 13px; color: #16a34a; background: rgba(22,163,74,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
```

---

### Task 4: Albums CRUD — `/dashboard/media/albums`

**Files:**
- Create: `src/routes/dashboard/media/albums/+page.server.ts`
- Create: `src/routes/dashboard/media/albums/+page.svelte`
- Create: `src/routes/dashboard/media/albums/new/+page.server.ts`
- Create: `src/routes/dashboard/media/albums/new/+page.svelte`
- Create: `src/routes/dashboard/media/albums/[id]/edit/+page.server.ts`
- Create: `src/routes/dashboard/media/albums/[id]/edit/+page.svelte`

- [ ] **Step 1: Create albums list `+page.server.ts`**

```typescript
// src/routes/dashboard/media/albums/+page.server.ts
import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
	return { albums };
};

export const actions: Actions = {
	delete: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.delete(mediaAlbum).where(eq(mediaAlbum.id, id));
		return { deleted: true };
	},

	moveUp: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
		const idx = albums.findIndex((a) => a.id === id);
		if (idx <= 0) return { moved: false };
		await db.update(mediaAlbum).set({ position: albums[idx - 1].position }).where(eq(mediaAlbum.id, id));
		await db.update(mediaAlbum).set({ position: albums[idx].position }).where(eq(mediaAlbum.id, albums[idx - 1].id));
		return { moved: true };
	},

	moveDown: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		const albums = await db.select().from(mediaAlbum).orderBy(asc(mediaAlbum.position));
		const idx = albums.findIndex((a) => a.id === id);
		if (idx < 0 || idx >= albums.length - 1) return { moved: false };
		await db.update(mediaAlbum).set({ position: albums[idx + 1].position }).where(eq(mediaAlbum.id, id));
		await db.update(mediaAlbum).set({ position: albums[idx].position }).where(eq(mediaAlbum.id, albums[idx + 1].id));
		return { moved: true };
	},
};
```

- [ ] **Step 2: Create albums list `+page.svelte`**

```svelte
<!-- src/routes/dashboard/media/albums/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let deletingId = $state<number | null>(null);
</script>

<svelte:head><title>Albums — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Media albums" actionLabel="New album" actionHref="/dashboard/media/albums/new" />

{#if data.albums.length === 0}
  <p class="empty">No albums yet. <a href="/dashboard/media/albums/new">Create one.</a></p>
{:else}
  <div class="album-list">
    {#each data.albums as album, i (album.id)}
      <div class="album-row">
        <div class="album-order">
          <form method="POST" action="?/moveUp" use:enhance>
            <input type="hidden" name="id" value={album.id} />
            <button type="submit" class="order-btn" disabled={i === 0} aria-label="Move up">↑</button>
          </form>
          <form method="POST" action="?/moveDown" use:enhance>
            <input type="hidden" name="id" value={album.id} />
            <button type="submit" class="order-btn" disabled={i === data.albums.length - 1} aria-label="Move down">↓</button>
          </form>
        </div>
        <div class="album-info">
          <span class="album-name">{album.name}</span>
          <span class="album-slug">/media/{album.slug}</span>
        </div>
        <div class="album-actions">
          <a href="/dashboard/media/albums/{album.id}/edit" class="action-edit">Edit</a>
          {#if deletingId === album.id}
            <form method="POST" action="?/delete" use:enhance={() => {
              return ({ update }) => { deletingId = null; update(); };
            }}>
              <input type="hidden" name="id" value={album.id} />
              <button type="submit" class="action-delete action-delete--confirm">Confirm</button>
            </form>
            <button class="action-cancel" onclick={() => (deletingId = null)}>Cancel</button>
          {:else}
            <button class="action-delete" onclick={() => (deletingId = album.id)}>Delete</button>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .empty { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .album-list { display: flex; flex-direction: column; gap: 4px; }
  .album-row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.6); border: 1px solid rgba(0,0,0,0.06); }
  .album-order { display: flex; gap: 2px; }
  .order-btn { width: 24px; height: 24px; border: 1px solid rgba(0,0,0,0.12); border-radius: 4px; background: transparent; cursor: pointer; font-size: 12px; }
  .order-btn:disabled { opacity: 0.3; cursor: default; }
  .album-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .album-name { font-family: Lexend, sans-serif; font-size: 13px; color: #1a1a1a; font-weight: 500; }
  .album-slug { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.4); }
  .album-actions { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
  .action-edit { font-family: Lexend, sans-serif; font-size: 12px; color: #1a1a1a; text-decoration: none; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; }
  .action-delete { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(200,50,50,0.3); border-radius: 5px; background: transparent; color: #c53030; }
  .action-delete--confirm { background: #c53030; color: #fff; border-color: #c53030; }
  .action-cancel { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; }
</style>
```

- [ ] **Step 3: Create album new/edit files**

**`src/routes/dashboard/media/albums/new/+page.server.ts`:**

```typescript
// src/routes/dashboard/media/albums/new/+page.server.ts
import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import type { Actions } from './$types';

function slugify(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const actions: Actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });

		const slug = data.get('slug')?.toString().trim() || slugify(name);
		const description = data.get('description')?.toString().trim() || null;

		// Get next position
		const [{ maxPos }] = await db
			.select({ maxPos: sql<number>`coalesce(max(position), -1)` })
			.from(mediaAlbum);

		await db.insert(mediaAlbum).values({ name, slug, description, position: Number(maxPos) + 1 });
		redirect(302, '/dashboard/media/albums');
	},
};
```

**`src/routes/dashboard/media/albums/new/+page.svelte`:**

```svelte
<!-- src/routes/dashboard/media/albums/new/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { ActionData } from './$types';
  let { form }: { form: ActionData } = $props();
</script>
<svelte:head><title>New album — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="New album" />
{#if form?.error}<p class="form-error">{form.error}</p>{/if}
<form method="POST" use:enhance class="form">
  <label class="field"><span class="field-label">Name *</span><input type="text" name="name" class="text-input" required /></label>
  <label class="field"><span class="field-label">Slug (auto-generated if blank)</span><input type="text" name="slug" class="text-input" placeholder="e.g. my-trip-2024" /></label>
  <label class="field"><span class="field-label">Description</span><textarea name="description" class="text-area" rows="2"></textarea></label>
  <div class="form-actions">
    <button type="submit" class="btn-primary">Create album</button>
    <a href="/dashboard/media/albums" class="btn-secondary">Cancel</a>
  </div>
</form>
<style>
  .form { display: flex; flex-direction: column; gap: 16px; max-width: 480px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .form-actions { display: flex; gap: 10px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
```

**`src/routes/dashboard/media/albums/[id]/edit/+page.server.ts`:**

```typescript
// src/routes/dashboard/media/albums/[id]/edit/+page.server.ts
import { db } from '$lib/server/db';
import { mediaAlbum } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail, redirect, error } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = Number(params.id);
	const [album] = await db.select().from(mediaAlbum).where(eq(mediaAlbum.id, id));
	if (!album) error(404, 'Album not found');
	return { album };
};

export const actions: Actions = {
	default: async ({ request, params }) => {
		const id = Number(params.id);
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });
		const slug = data.get('slug')?.toString().trim();
		if (!slug) return fail(400, { error: 'Slug is required.' });
		const description = data.get('description')?.toString().trim() || null;
		await db.update(mediaAlbum).set({ name, slug, description }).where(eq(mediaAlbum.id, id));
		redirect(302, '/dashboard/media/albums');
	},
};
```

**`src/routes/dashboard/media/albums/[id]/edit/+page.svelte`:**

```svelte
<!-- src/routes/dashboard/media/albums/[id]/edit/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData, ActionData } from './$types';
  let { data, form }: { data: PageData; form: ActionData } = $props();
</script>
<svelte:head><title>Edit "{data.album.name}" — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Edit album" />
{#if form?.error}<p class="form-error">{form.error}</p>{/if}
<form method="POST" use:enhance class="form">
  <label class="field"><span class="field-label">Name *</span><input type="text" name="name" class="text-input" required value={data.album.name} /></label>
  <label class="field"><span class="field-label">Slug</span><input type="text" name="slug" class="text-input" required value={data.album.slug} /></label>
  <label class="field"><span class="field-label">Description</span><textarea name="description" class="text-area" rows="2">{data.album.description ?? ''}</textarea></label>
  <div class="form-actions">
    <button type="submit" class="btn-primary">Save</button>
    <a href="/dashboard/media/albums" class="btn-secondary">Cancel</a>
  </div>
</form>
<style>
  .form { display: flex; flex-direction: column; gap: 16px; max-width: 480px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .form-actions { display: flex; gap: 10px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
```

---

### Task 5: Tags CRUD — `/dashboard/media/tags`

**Files:**
- Create: `src/routes/dashboard/media/tags/+page.server.ts`
- Create: `src/routes/dashboard/media/tags/+page.svelte`

- [ ] **Step 1: Create `+page.server.ts`**

```typescript
// src/routes/dashboard/media/tags/+page.server.ts
import { db } from '$lib/server/db';
import { mediaTag } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

function slugify(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const load: PageServerLoad = async () => {
	const tags = await db.select().from(mediaTag).orderBy(asc(mediaTag.name));
	return { tags };
};

export const actions: Actions = {
	create: async ({ request }) => {
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });
		const slug = slugify(name);
		await db.insert(mediaTag).values({ name, slug }).onConflictDoNothing();
		return { created: true };
	},

	rename: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const name = data.get('name')?.toString().trim();
		if (!id || !name) return fail(400, { error: 'Invalid input.' });
		const slug = slugify(name);
		await db.update(mediaTag).set({ name, slug }).where(eq(mediaTag.id, id));
		return { renamed: true };
	},

	delete: async ({ request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.delete(mediaTag).where(eq(mediaTag.id, id));
		return { deleted: true };
	},
};
```

- [ ] **Step 2: Create `+page.svelte`**

```svelte
<!-- src/routes/dashboard/media/tags/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let newTagName = $state('');
  let renamingId = $state<number | null>(null);
  let renameValue = $state('');
  let deletingId = $state<number | null>(null);

  function startRename(tag: typeof data.tags[0]): void {
    renamingId = tag.id;
    renameValue = tag.name;
  }
</script>

<svelte:head><title>Tags — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Media tags" />

<!-- Create new tag -->
<form method="POST" action="?/create" use:enhance={() => {
  return ({ update }) => { newTagName = ''; update(); };
}} class="create-form">
  <input type="text" name="name" class="text-input" bind:value={newTagName} placeholder="New tag name…" required />
  <button type="submit" class="btn-primary">Add tag</button>
</form>

{#if data.tags.length === 0}
  <p class="empty">No tags yet.</p>
{:else}
  <div class="tag-list">
    {#each data.tags as tag (tag.id)}
      <div class="tag-row">
        {#if renamingId === tag.id}
          <form method="POST" action="?/rename" use:enhance={() => {
            return ({ update }) => { renamingId = null; update(); };
          }} class="rename-form">
            <input type="hidden" name="id" value={tag.id} />
            <input type="text" name="name" class="text-input text-input--inline" bind:value={renameValue} required />
            <button type="submit" class="btn-save">Save</button>
            <button type="button" class="btn-cancel-inline" onclick={() => (renamingId = null)}>Cancel</button>
          </form>
        {:else}
          <span class="tag-name">{tag.name}</span>
          <span class="tag-slug">{tag.slug}</span>
        {/if}
        <div class="tag-actions">
          {#if renamingId !== tag.id}
            <button class="action-edit" onclick={() => startRename(tag)}>Rename</button>
          {/if}
          {#if deletingId === tag.id}
            <form method="POST" action="?/delete" use:enhance={() => {
              return ({ update }) => { deletingId = null; update(); };
            }}>
              <input type="hidden" name="id" value={tag.id} />
              <button type="submit" class="action-delete action-delete--confirm">Confirm</button>
            </form>
            <button class="action-cancel" onclick={() => (deletingId = null)}>Cancel</button>
          {:else}
            <button class="action-delete" onclick={() => (deletingId = tag.id)}>Delete</button>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .create-form { display: flex; gap: 10px; align-items: center; margin-bottom: 24px; max-width: 400px; }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; flex: 1; }
  .text-input--inline { width: 180px; flex: none; }
  .btn-primary { padding: 8px 16px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; white-space: nowrap; }
  .empty { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .tag-list { display: flex; flex-direction: column; gap: 3px; }
  .tag-row { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 7px; background: rgba(255,255,255,0.6); border: 1px solid rgba(0,0,0,0.06); }
  .tag-name { font-family: Lexend, sans-serif; font-size: 13px; color: #1a1a1a; font-weight: 500; }
  .tag-slug { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.35); flex: 1; }
  .rename-form { display: flex; align-items: center; gap: 6px; flex: 1; }
  .btn-save { padding: 5px 12px; background: #1a1a1a; color: #fff; border: none; border-radius: 5px; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .btn-cancel-inline { padding: 5px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .tag-actions { display: flex; gap: 6px; align-items: center; }
  .action-edit { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; background: transparent; }
  .action-delete { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(200,50,50,0.3); border-radius: 5px; background: transparent; color: #c53030; }
  .action-delete--confirm { background: #c53030; color: #fff; border-color: #c53030; }
  .action-cancel { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; }
</style>
```

---

### Task 6: Add media link to DashboardSidebar

The dashboard sidebar needs a "Media" navigation item. Find the section for notes/music and add Media between them.

**Files:**
- Modify: `src/lib/components/dashboard/DashboardSidebar.svelte`

- [ ] **Step 1: Find the sidebar nav section**

```bash
grep -n 'notes\|music\|media\|href' /home/cezar/ceza.ro-site/src/lib/components/dashboard/DashboardSidebar.svelte | head -20
```

- [ ] **Step 2: Add Media link**

Locate the `<a href="/dashboard/notes"` row and add a Media row below it (or in the appropriate alphabetical position):

```svelte
<a href="/dashboard/media" class="nav-link" class:nav-link--active={page.url.pathname.startsWith('/dashboard/media')}>
  <span class="nav-icon">🎞</span>
  Media
</a>
```

The exact insertion point depends on the sidebar's current markup. Read the file first, then insert at the correct location.

---

### Task 7: Verify TypeScript and run dev server

- [ ] **Step 1: Type-check all files**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -40
```

Expected: no output.

- [ ] **Step 2: Start dev server and visit key pages**

```bash
cd /home/cezar/ceza.ro-site && pnpm dev 2>&1 | head -20
```

Visit:
- `http://localhost:5173/dashboard/media` — item list (empty is fine)
- `http://localhost:5173/dashboard/media/new` — upload + metadata form
- `http://localhost:5173/dashboard/media/albums` — album list (empty is fine)
- `http://localhost:5173/dashboard/media/tags` — tag list with create form

---

### Task 8: Commit

- [ ] **Step 1: Commit dashboard work**

```bash
cd /home/cezar/ceza.ro-site && git add src/routes/dashboard/media/ src/lib/components/dashboard/ && git commit -m "feat(media): full dashboard CRUD — items, albums, tags"
```
