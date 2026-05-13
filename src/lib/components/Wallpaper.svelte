<script lang="ts">
  import { onMount } from 'svelte';
  import wallpapers from '$lib/data/wallpapers.json';

  type WallpaperEntry = {
    src: string;
    title: string;
    author: string;
    url?: string;
  };

  const USED_KEY = 'wallpaper-used';

  /** Non-repeating shuffle: picks a wallpaper not used recently.
   *  When all are used, clears history and starts again. */
  function pickWallpaper(): WallpaperEntry {
    if (typeof localStorage === 'undefined') return wallpapers[0] as unknown as WallpaperEntry;

    const all = wallpapers.map((_, i) => i);
    let used: number[] = [];
    try { used = JSON.parse(localStorage.getItem(USED_KEY) ?? '[]'); } catch { used = []; }

    const remaining = all.filter(i => !used.includes(i));
    const pool = remaining.length > 0 ? remaining : all;

    const idx = pool[Math.floor(Math.random() * pool.length)];
    const newUsed = remaining.length > 0 ? [...used, idx] : [idx];
    localStorage.setItem(USED_KEY, JSON.stringify(newUsed));

    return wallpapers[idx] as unknown as WallpaperEntry;
  }

  let wp = $state<WallpaperEntry>(wallpapers[0] as unknown as WallpaperEntry);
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

