<script lang="ts">
  import { onMount } from 'svelte';
  import DesktopIcon from '$lib/components/DesktopIcon.svelte';
  import WebsitesWidget from '$lib/components/WebsitesWidget.svelte';
  import wallpapersRaw from '$lib/data/wallpapers.json';
  import { clock, useClock, formatShortTime } from '$lib/stores/clock.svelte';
  import { hasBooted } from '$lib/transitions';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  type WallpaperEntry = { src: string; title: string; author: string; url?: string; active?: boolean; };

  const allWallpapers = wallpapersRaw as WallpaperEntry[];
  const activeWallpapers = allWallpapers.filter(w => w.active !== false);
  const wpPool = activeWallpapers.length > 0 ? activeWallpapers : allWallpapers;

  const USED_KEY = 'wallpaper-used';

  // Shows credit for the wallpaper currently displayed by Wallpaper.svelte.
  // Wallpaper.svelte stores the src of the last-picked wallpaper in localStorage.
  function getCurrentWallpaper(): WallpaperEntry {
    if (typeof localStorage === 'undefined') return wpPool[0];
    let used: string[] = [];
    try { used = JSON.parse(localStorage.getItem(USED_KEY) ?? '[]'); } catch { used = []; }
    const lastSrc = used.length > 0 ? used[used.length - 1] : null;
    if (lastSrc) {
      const found = wpPool.find(w => w.src === lastSrc);
      if (found) return found;
    }
    return wpPool[0];
  }

  const wp = getCurrentWallpaper();

  // Socials on the left, tools and projects on the right. On phones the
  // left group comes first.
  const leftIcons = $derived(data.icons.filter((icon) => (icon.side ?? 'left') === 'left'));
  const rightIcons = $derived(data.icons.filter((icon) => icon.side === 'right'));

  onMount(() => useClock());
</script>

<svelte:head>
  <title>Cezar Gabriel</title>
  <meta name="title" content="ceza.ro — Cezar Gabriel" />
</svelte:head>

<div class="desktop" class:intro={!hasBooted()}>
  <!-- Soft shade behind the icons, so their names stay readable on bright wallpapers -->
  <div class="shade" aria-hidden="true"></div>

  <!-- Phone status bar: name and Cezar's local time -->
  <header class="status-bar">
    <span>Cezar Gabriel</span>
    <time>{formatShortTime(clock.now)}</time>
  </header>

  <div class="widget-slot">
    <WebsitesWidget websites={data.websites} />
  </div>

  <!-- Two columns on desktop; one continuous grid on phones. -->
  <div class="icons" style="--left-count: {leftIcons.length}">
    <nav class="group left" aria-label="Socials">
      {#each leftIcons as icon, i (icon.id)}
        <DesktopIcon {icon} index={i} />
      {/each}
    </nav>

    <nav class="group right" aria-label="Tools and projects">
      {#each rightIcons as icon, i (icon.id)}
        <DesktopIcon {icon} index={i} />
      {/each}
    </nav>
  </div>

  <!-- Wallpaper credit, tucked behind an info button -->
  <div class="credits">
    <button class="credits-btn" aria-label="Wallpaper credit" aria-describedby="wallpaper-credit">
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M10 9v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        <circle cx="10" cy="6.3" r="1" fill="currentColor" />
      </svg>
    </button>
    <span class="credits-text" id="wallpaper-credit" role="tooltip">
      {#if wp.url}
        Wallpaper: <a href={wp.url} target="_blank" rel="noopener noreferrer">{wp.title}</a> by {wp.author}
      {:else}
        Wallpaper: {wp.title} by {wp.author}
      {/if}
    </span>
  </div>
</div>

<style>
  /* ── Computer: socials down the left edge, tools down the right edge, the
     websites card at the top in the middle. Each side fills its column from
     the top, then starts a new column inwards when the screen is short. ── */
  .desktop {
    --desktop-icon: 56px;
    --desktop-icon-gap: 5px;
    --cell-width: 92px;
    --row-min: 92px;
    position: relative;
    height: calc(100dvh - var(--taskbar-height) - var(--taskbar-margin) * 2);
    padding: 14px 12px 4px;
    /* Socials | websites card | tools. The card is centred in the space the
       icon columns leave, so extra columns never slide under it. (Flex, not
       grid: a stretched flex item gets a definite height, which the icon
       columns need to work out how many rows fit.) */
    display: flex;
    gap: 20px;
  }

  /* Start-up, like a desktop appearing after you log in: the card eases down
     into place, then the icons rise in from the top of each column (see
     DesktopIcon). First visit only: coming back from an app, the desktop
     settles in as a whole (see /css/transitions.css). 'backwards' fill, so
     no transform is left behind. */
  .intro .status-bar,
  .intro .widget-slot {
    animation: settle-down 600ms cubic-bezier(0.16, 1, 0.3, 1) 60ms backwards;
  }

  @keyframes settle-down {
    from {
      opacity: 0;
      transform: translateY(-14px) scale(0.98);
    }
  }

  .shade {
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background: linear-gradient(
      90deg,
      rgba(4, 7, 14, 0.66) 0,
      rgba(4, 7, 14, 0.5) 100px,
      rgba(4, 7, 14, 0) 270px,
      rgba(4, 7, 14, 0) calc(100% - 270px),
      rgba(4, 7, 14, 0.5) calc(100% - 100px),
      rgba(4, 7, 14, 0.66) 100%
    );
  }

  .status-bar {
    display: none;
  }

  .widget-slot {
    order: 2;
    flex: 1;
    min-width: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
  }

  /* On desktop the wrapper steps aside: the two groups are the columns. */
  .icons {
    display: contents;
  }

  .group.left {
    order: 1;
  }

  .group.right {
    order: 3;
  }

  .group {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(auto-fill, minmax(var(--row-min), 1fr));
    grid-auto-columns: var(--cell-width);
    gap: 4px 8px;
    height: 100%;
    min-height: 0;
    align-items: start;
    /* Both columns leave the same strip free at the bottom, for the
       wallpaper credit in the corner, so they stay the same height. */
    padding-bottom: 28px;
  }

  /* The right group grows leftwards, away from the screen edge. */
  .group.right {
    direction: rtl;
  }

  .group.right > :global(*) {
    direction: ltr;
  }

  .credits {
    position: absolute;
    /* Bottom-right corner, under the right-hand column, which keeps the
       space free (see .group). */
    right: 12px;
    bottom: 2px;
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 8px;
    font-family: 'Lexend', sans-serif;
  }

  .credits-btn {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: rgba(255, 255, 255, 0.55);
    cursor: pointer;
    filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.6));
    transition: color 150ms ease;
  }

  .credits-text {
    padding: 6px 12px;
    border-radius: 14px;
    background: rgba(12, 17, 28, 0.62);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    color: #fff;
    font-size: 12px;
    line-height: 16px;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
    transition: opacity 150ms ease, visibility 150ms;
  }

  .credits-text a {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .credits:hover .credits-btn,
  .credits:focus-within .credits-btn {
    color: #fff;
  }

  .credits:hover .credits-text,
  .credits:focus-within .credits-text {
    opacity: 1;
    visibility: visible;
  }

  /* ── Phone: status bar, the websites card, then the socials and the tools
     as rows of four, like a home screen. ── */
  @media (max-width: 640px) {
    .desktop {
      --desktop-icon: 62px;
      --desktop-icon-gap: 6px;
      --group-gap: 24px;
      --row-gap: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      gap: var(--group-gap);
      padding: 0 8px 8px;
      overflow-y: auto;
      scrollbar-width: none;
    }

    .shade {
      background: linear-gradient(
        180deg,
        rgba(4, 7, 14, 0.62) 0%,
        rgba(4, 7, 14, 0.6) 44%,
        rgba(4, 7, 14, 0) 70%
      );
    }

    .status-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex: none;
      width: min(374px, 100%);
      height: 48px;
      /* The card sits right under it, closer than the gap between groups. */
      margin-bottom: calc(var(--group-gap) * -1);
      padding: 0 16px;
      font-family: 'Lexend', sans-serif;
      font-size: 14px;
      font-weight: 400;
      color: rgba(255, 255, 255, 0.88);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
      font-variant-numeric: tabular-nums;
    }

    .widget-slot {
      flex: none;
      width: min(374px, 100%);
    }

    /* Back to source order: card, socials, tools. */
    .widget-slot,
    .group.left,
    .group.right {
      order: 0;
    }

    /* One home-screen grid: the tools carry on straight after the
       socials, no break between them. The groups step aside, so their
       icons all sit in this grid. */
    .icons {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      row-gap: var(--row-gap);
      flex: none;
      width: min(374px, 100%);
    }

    .group,
    .group.right {
      display: contents;
      direction: ltr;
    }

    /* The icons arrive one after another through the whole grid. */
    .group.right {
      --stagger-offset: var(--left-count);
    }

    /* After the icons rather than floating over them. */
    .credits {
      position: static;
      flex: none;
      align-self: flex-end;
      margin-top: auto;
      margin-right: max(0px, calc((100% - 374px) / 2));
    }
  }

  /* Shorter phones (iPhone SE and the like): tighter spacing, so the
     whole home screen fits above the dock. */
  @media (max-width: 640px) and (max-height: 760px) {
    .desktop {
      --desktop-icon: 56px;
      --desktop-icon-gap: 4px;
      --group-gap: 14px;
      --row-gap: 6px;
    }

    .status-bar {
      height: 40px;
    }
  }
</style>
