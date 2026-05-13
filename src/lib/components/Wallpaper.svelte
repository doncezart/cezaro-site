<script lang="ts">
  import { onMount } from 'svelte';
  import wallpapers from '$lib/data/wallpapers.json';

  type WallpaperEntry = {
    title: string;
    author: string;
    url: string;
    blurDataUrl: string;
    '1920': string;
    '2560': string;
    '3840': string;
  };

  // Pick a random wallpaper, persist for the session
  function pickWallpaper(): WallpaperEntry {
    const stored = typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('wallpaper-index')
      : null;
    const idx = stored !== null
      ? parseInt(stored, 10)
      : Math.floor(Math.random() * wallpapers.length);
    if (stored === null && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('wallpaper-index', String(idx));
    }
    return wallpapers[idx] as WallpaperEntry;
  }

  const wp = pickWallpaper();

  // Three-pass loading state
  let pass = $state<'blur' | 'fast' | 'hires'>('blur');
  let fastUrl = $state('');
  let hiresUrl = $state('');

  onMount(() => {
    const screenW = window.innerWidth;

    // Pass 2: load 1920
    const img1 = new Image();
    img1.src = wp['1920'];
    img1.onload = () => {
      fastUrl = wp['1920'];
      pass = 'fast';

      // Pass 3: load higher res if needed
      if (screenW > 1920) {
        const src = screenW > 2560 ? wp['3840'] : wp['2560'];
        const img2 = new Image();
        img2.src = src;
        img2.onload = () => {
          hiresUrl = src;
          pass = 'hires';
        };
      }
    };
  });
</script>

<!-- Blur placeholder — always present, fades behind higher-res layers -->
<div
  class="layer blur"
  style="background-image: url({wp.blurDataUrl})"
  aria-hidden="true"
></div>

<!-- 1920 layer -->
{#if fastUrl}
  <div
    class="layer fast"
    class:visible={pass === 'fast' || pass === 'hires'}
    style="background-image: url({fastUrl})"
    aria-hidden="true"
  ></div>
{/if}

<!-- High-res layer -->
{#if hiresUrl}
  <div
    class="layer hires"
    class:visible={pass === 'hires'}
    style="background-image: url({hiresUrl})"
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

  .blur {
    filter: blur(12px);
    transform: scale(1.05); /* hide blur edge artifacts */
  }

  .fast,
  .hires {
    opacity: 0;
    transition: opacity 400ms ease;
  }

  .fast.visible,
  .hires.visible {
    opacity: 1;
  }
</style>
