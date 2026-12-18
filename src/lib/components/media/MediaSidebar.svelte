<!-- src/lib/components/media/MediaSidebar.svelte -->
<script lang="ts">
  import type { AlbumWithCount } from '$lib/server/media-queries';

  let {
    albums,
    activeSlug = undefined,
    totalItems = 0,
    isOpen = false,
    onClose = () => {},
  }: {
    albums: AlbumWithCount[];
    activeSlug?: string;
    totalItems?: number;
    isOpen?: boolean;
    onClose?: () => void;
  } = $props();
</script>

<aside class="media-sidebar" class:sidebar--open={isOpen}>
  <button class="sidebar-close" onclick={onClose} aria-label="Close">
    <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    </svg>
  </button>

  <nav class="sidebar-nav" aria-label="Media albums">
    <a href="/media" class="side-row" class:is-active={activeSlug === undefined}>
      <svg class="glyph" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <rect x="3" y="3" width="6" height="6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4" />
        <rect x="11" y="3" width="6" height="6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4" />
        <rect x="3" y="11" width="6" height="6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4" />
        <rect x="11" y="11" width="6" height="6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4" />
      </svg>
      <span class="name">All albums</span>
      <span class="side-count">{totalItems}</span>
    </a>

    <div class="side-heading">Albums</div>

    {#each albums as album (album.id)}
      <a
        href={album.externalUrl ?? `/media/${album.slug}`}
        class="side-row"
        class:is-active={!album.externalUrl && activeSlug === album.slug}
        target={album.externalUrl ? '_blank' : undefined}
        rel={album.externalUrl ? 'noopener noreferrer' : undefined}
      >
        <svg class="glyph" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="11" rx="2.4" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.4" />
          <path d="m4 14 3.6-3.6a1.2 1.2 0 0 1 1.7 0l1.4 1.4 1.8-1.8a1.2 1.2 0 0 1 1.7 0L16.5 12.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
        </svg>
        <span class="name">{album.name}</span>
        {#if album.externalUrl}
          <svg class="external" viewBox="0 0 16 16" width="12" height="12" aria-label="Opens on another site">
            <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        {:else if album.itemCount > 0}
          <span class="side-count">{album.itemCount}</span>
        {/if}
      </a>
    {/each}
  </nav>
</aside>

<style>
  .media-sidebar {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 14px 10px 24px;
    border-right: 1px solid var(--ui-line);
  }

  .sidebar-close {
    display: none;
  }

  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  /* The Media app's own violet. */
  .glyph {
    flex: none;
    color: #6c5ce7;
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .external {
    flex: none;
    color: var(--ui-faint);
  }

  @media (max-width: 768px) {
    .media-sidebar {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      z-index: 200;
      width: min(300px, 86vw);
      padding-top: 10px;
      border-right: 0;
      background: rgba(247, 248, 250, 0.98);
      box-shadow: 8px 0 40px rgba(0, 0, 0, 0.18);
      transform: translateX(-100%);
      transition: transform 260ms var(--ease-out);
    }

    .sidebar--open {
      transform: none;
    }

    .sidebar-close {
      display: flex;
      align-items: center;
      justify-content: center;
      align-self: flex-end;
      width: 32px;
      height: 32px;
      margin-bottom: 6px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: var(--ui-fill);
      color: var(--ui-muted);
      cursor: pointer;
    }
  }
</style>
