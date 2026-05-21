<script lang="ts">
  import 'highlight.js/styles/github.css';
  import { onMount } from 'svelte';
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import { player } from '$lib/stores/player.svelte';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  let audioEl: HTMLAudioElement;
  onMount(() => { player.register(audioEl); });
</script>

<svelte:head>
  <meta name="description" content="Cezar Gabriel's personal site" />
  <meta name="robots" content="index, follow" />
  <meta name="language" content="English" />
</svelte:head>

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
</style>

