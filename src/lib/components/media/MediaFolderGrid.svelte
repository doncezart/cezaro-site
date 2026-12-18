<!-- src/lib/components/media/MediaFolderGrid.svelte -->
<script lang="ts">
  import type { AlbumWithCount } from '$lib/server/media-queries';

  let { albums }: { albums: AlbumWithCount[] } = $props();

  // Covers that failed to load fall back to the placeholder, not a broken image.
  let failed = $state<Record<number, boolean>>({});
</script>

<div class="album-grid">
  {#if albums.length === 0}
    <p class="empty">No albums yet.</p>
  {:else}
    {#each albums as album (album.id)}
      <a
        href={album.externalUrl ?? `/media/${album.slug}`}
        class="album"
        target={album.externalUrl ? '_blank' : undefined}
        rel={album.externalUrl ? 'noopener noreferrer' : undefined}
      >
        <span class="cover">
          {#if album.coverUrl && !failed[album.id]}
            <img src={album.coverUrl} alt="" loading="lazy" onerror={() => (failed[album.id] = true)} />
          {:else}
            <svg class="placeholder" viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.5" />
              <circle cx="9" cy="10" r="1.7" fill="currentColor" />
              <path d="m4.5 17.5 4.6-4.6a1.5 1.5 0 0 1 2.1 0l1.8 1.8 2.3-2.3a1.5 1.5 0 0 1 2.1 0l3.1 3.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
            </svg>
          {/if}
          {#if album.externalUrl}
            <span class="external" title="Opens on another site">
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          {/if}
        </span>
        <span class="name">{album.name}</span>
        <span class="meta">
          {#if album.externalUrl}
            {new URL(album.externalUrl).hostname.replace(/^www\./, '')}
          {:else}
            {album.itemCount} item{album.itemCount === 1 ? '' : 's'}
          {/if}
        </span>
      </a>
    {/each}
  {/if}
</div>

<style>
  /* Albums like a photo library: square covers, name and count underneath. */
  .album-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
    gap: 22px 18px;
  }

  .album {
    display: flex;
    flex-direction: column;
    min-width: 0;
    color: var(--ui-ink);
    text-decoration: none;
  }

  .cover {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    margin-bottom: 9px;
    overflow: hidden;
    border-radius: 14px;
    background: linear-gradient(160deg, #eceafe, #dcd8fb);
    color: #6c5ce7;
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 6px 18px rgba(18, 21, 28, 0.08);
    transition: transform 220ms var(--ease-out), box-shadow 220ms ease;
  }

  .album:hover .cover {
    transform: translateY(-2px);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.08), 0 14px 30px rgba(18, 21, 28, 0.14);
  }

  .album:focus-visible {
    outline: none;
  }

  .album:focus-visible .cover {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }

  .cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .external {
    position: absolute;
    top: 8px;
    right: 8px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.82);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    color: var(--ui-ink);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  }

  .name {
    overflow: hidden;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .meta {
    margin-top: 1px;
    font-family: 'Lexend', sans-serif;
    font-size: 12.5px;
    color: var(--ui-faint);
  }

  .empty {
    padding: 24px 0;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    color: var(--ui-faint);
  }

  @media (max-width: 640px) {
    .album-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px 14px;
    }
  }
</style>
