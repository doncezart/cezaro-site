<script lang="ts">
  import { onMount } from 'svelte';
  import wallpapersRaw from '$lib/data/wallpapers.json';

  type WallpaperEntry = {
    src: string;
    title: string;
    author: string;
    url?: string;
    active?: boolean;
  };

  // Only use wallpapers marked active (default true for legacy entries without the field)
  const all = wallpapersRaw as WallpaperEntry[];
  const pool = all.filter(w => w.active !== false).length > 0
    ? all.filter(w => w.active !== false)
    : all;

  const USED_KEY = 'wallpaper-used';

  /** Non-repeating shuffle by src URL — picks a wallpaper not shown recently.
   *  When all active ones are shown, resets history and starts again. */
  function pickWallpaper(): WallpaperEntry {
    if (typeof localStorage === 'undefined') return pool[0];

    let used: string[] = [];
    try { used = JSON.parse(localStorage.getItem(USED_KEY) ?? '[]'); } catch { used = []; }

    const remaining = pool.filter(w => !used.includes(w.src));
    const candidates = remaining.length > 0 ? remaining : pool;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const newUsed = remaining.length > 0 ? [...used, chosen.src] : [chosen.src];
    localStorage.setItem(USED_KEY, JSON.stringify(newUsed));

    return chosen;
  }

  let wp = $state<WallpaperEntry>(pool[0]);
  let loaded = $state(false);

  onMount(() => {
    wp = pickWallpaper();
    const img = new Image();
    img.src = wp.src;
    img.onload = () => { loaded = true; };
  });
</script>

<!-- Placeholder while image loads -->
<div class="layer placeholder" aria-hidden="true"></div>

<!-- Full wallpaper -->
{#if wp.src}
  <div
    class="layer full"
    class:visible={loaded}
    style="background-image: url('{wp.src}')"
    aria-hidden="true"
  ></div>
{/if}

<style>
  .layer {
    position: fixed;
    inset: 0;
    z-index: var(--z-wallpaper);
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  .placeholder {
    background: #0a0a14;
  }

  .full {
    opacity: 0;
    transition: opacity 600ms ease;
  }

  .full.visible {
    opacity: 1;
  }
</style>

