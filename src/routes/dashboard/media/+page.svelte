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
<p class="stub">Full media management coming in Plan 3.</p>
<style>
  .stub { font-family: 'Lexend', sans-serif; font-size: 14px; color: rgba(0,0,0,0.45); }
</style>
