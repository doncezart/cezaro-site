<script lang="ts">
  import DesktopIcon from '$lib/components/DesktopIcon.svelte';
  import icons from '$lib/data/desktop_icons.json';
  import wallpapers from '$lib/data/wallpapers.json';
  import type { DesktopIcon as DesktopIconType } from '$lib/types/desktop';

  type WallpaperEntry = { src: string; title: string; author: string; url?: string; };

  // The wallpaper title is set in Wallpaper.svelte via localStorage.
  // We read the used list to show credits for the current wallpaper.
  function getCurrentWallpaper(): WallpaperEntry {
    if (typeof localStorage === 'undefined') return wallpapers[0] as unknown as WallpaperEntry;
    const USED_KEY = 'wallpaper-used';
    let used: number[] = [];
    try { used = JSON.parse(localStorage.getItem(USED_KEY) ?? '[]'); } catch { used = []; }
    // The most recently picked is the last element in `used`
    const idx = used.length > 0 ? used[used.length - 1] : 0;
    return (wallpapers[idx] ?? wallpapers[0]) as unknown as WallpaperEntry;
  }

  const wp = getCurrentWallpaper();
  const desktopIcons = icons as DesktopIconType[];
</script>

<svelte:head>
  <title>Cezar Gabriel</title>
  <meta name="title" content="ceza.ro — Cezar Gabriel" />
</svelte:head>

<div class="desktop">
  <!-- Desktop icon grid -->
  <section class="icon-grid" aria-label="Desktop">
    {#each desktopIcons as icon}
      <DesktopIcon {icon} />
    {/each}
  </section>

  <!-- Wallpaper credits -->
  <footer class="credits">
    {#if wp.url}
      <a href={wp.url} target="_blank" rel="noopener noreferrer" class="credits-link">
        '{wp.title}' by {wp.author}
      </a>
    {:else}
      <span class="credits-link">'{wp.title}' by {wp.author}</span>
    {/if}
  </footer>
</div>

<style>
  .desktop {
    position: relative;
    height: calc(100dvh - var(--taskbar-height) - var(--taskbar-margin));
    display: flex;
    flex-direction: column;
    padding: 12px;
    /* Fade in when arriving home from a page */
    animation: desktop-in 280ms var(--ease-out) both;
  }

  @keyframes desktop-in {
    from { opacity: 0; transform: scale(0.98); }
    to   { opacity: 1; transform: scale(1); }
  }

  .icon-grid {
    display: grid;
    /* Fill columns top→bottom, overflow into next column — Windows/macOS desktop */
    grid-auto-flow: column;
    /* Rows fill available height; minmax lets icons resize before adding a column */
    grid-template-rows: repeat(auto-fill, minmax(90px, 1fr));
    /* Each auto column is exactly one icon wide */
    grid-auto-columns: 80px;
    /* Left-aligned: grid is only as wide as its columns */
    width: fit-content;
    /* Fill the remaining flex space inside .desktop — avoids hardcoded height calc */
    flex: 1;
    min-height: 0;
    gap: 8px 8px;
    padding: 0;
    overflow: hidden;
  }

  .credits {
    position: absolute;
    bottom: 8px;
    right: 8px;
  }

  .credits-link {
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.5);
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
    text-decoration: none;
  }

  .credits-link:hover {
    color: rgba(255, 255, 255, 0.8);
  }

  /* Mobile: 4-column row grid */
  @media (max-width: 500px) {
    .icon-grid {
      grid-auto-flow: row;
      grid-template-rows: unset;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-auto-columns: unset;
      grid-auto-rows: auto;
      width: 100%;
      height: auto;
      overflow: visible;
    }
  }
</style>

