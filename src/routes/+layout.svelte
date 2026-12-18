<script lang="ts">
  import 'highlight.js/styles/github.css';
  import { onMount } from 'svelte';
  import { navigating } from '$app/state';
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import { player } from '$lib/stores/player.svelte';
  import { setupPageTransitions, markBooted } from '$lib/transitions';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  let audioEl: HTMLAudioElement;
  onMount(() => {
    player.register(audioEl);
    markBooted();
  });

  // Opening and closing apps, and moving between pages (see $lib/transitions).
  setupPageTransitions();
</script>

<svelte:head>
  <meta name="description" content="Cezar Gabriel's personal site" />
</svelte:head>

{#if navigating.to}
  <div class="nav-progress" role="progressbar" aria-label="Loading page"></div>
{/if}

<!-- Layer 0: Wallpaper (fixed, full-viewport) -->
<Wallpaper />
<audio bind:this={audioEl} style="display:none" aria-hidden="true"></audio>

<!-- Layer 10: Page content -->
<main class="content">
  {@render children()}
</main>

<!-- Layer 100: Taskbar (always on top) -->
<Taskbar user={data.user} />

<style>
  .content {
    position: relative;
    z-index: var(--z-content);
    height: 100vh;
  }
  .nav-progress {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, #2563eb, transparent);
    background-size: 50% 100%;
    background-repeat: no-repeat;
    z-index: 9999;
    /* Only shows up when a page is slow to load, not on every click. */
    animation:
      nav-progress 1.2s linear infinite,
      nav-progress-in 200ms ease 250ms backwards;
    pointer-events: none;
  }
  @keyframes nav-progress-in {
    from { opacity: 0; }
  }
  @keyframes nav-progress {
    0%   { background-position: -50% 0; }
    100% { background-position: 150% 0; }
  }
</style>
