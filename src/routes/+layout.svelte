<script lang="ts">
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import { page } from '$app/state';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  // Always show white overlay when on any app page — covers wallpaper between
  // AppWindow unmount and remount so it never flashes through.
  const onAppPage = $derived(page.url.pathname !== '/');
</script>

<svelte:head>
  <meta name="description" content="Cezar Gabriel's personal site" />
  <meta name="robots" content="index, follow" />
  <meta name="language" content="English" />
</svelte:head>

<!-- Layer 0: Wallpaper (fixed, full-viewport) -->
<Wallpaper />

<!-- Nav shield: covers wallpaper flash during app-page → app-page transitions -->
{#if onAppPage}
  <div class="nav-shield" aria-hidden="true"></div>
{/if}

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

  /* White fill behind AppWindow — always visible on app pages so wallpaper
     never flashes through during the unmount/mount gap between routes */
  .nav-shield {
    position: fixed;
    inset: 0;
    background: rgba(255, 255, 255, 0.95);
    z-index: 9; /* above wallpaper (0), below AppWindow content (10) */
    pointer-events: none;
  }
</style>

