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
