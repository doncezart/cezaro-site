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
