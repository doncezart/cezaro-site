<script lang="ts">
  import DesktopIcon from '$lib/components/DesktopIcon.svelte';
  import icons from '$lib/data/desktop_icons.json';
  import wallpapers from '$lib/data/wallpapers.json';
  import type { DesktopIcon as DesktopIconType } from '$lib/types/desktop';

  // The wallpaper index is set in Wallpaper.svelte via sessionStorage.
  // We read it here to show credits.
  function getCurrentWallpaper() {
    if (typeof sessionStorage === 'undefined') return wallpapers[0];
    const idx = parseInt(sessionStorage.getItem('wallpaper-index') ?? '0', 10);
    return wallpapers[idx] ?? wallpapers[0];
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
    <a href={wp.url} target="_blank" rel="noopener noreferrer" class="credits-link">
      '{wp.title}' by {wp.author}
    </a>
  </footer>
</div>

<style>
  .desktop {
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 12px;
  }

  .icon-grid {
    display: flex;
    flex-direction: column;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 4px;
    /* Fill available height above taskbar */
    height: calc(100vh - var(--taskbar-height) - var(--taskbar-margin) * 2 - 40px);
    max-height: 100%;
    width: fit-content;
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

  /* Mobile: icon grid fills screen like iOS launcher */
  @media (max-width: 640px) {
    .icon-grid {
      flex-direction: row;
      flex-wrap: wrap;
      height: auto;
      width: 100%;
    }
  }
</style>

