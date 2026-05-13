<script lang="ts">
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import { navigating } from '$app/state';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  // Keep a white shield visible while navigating between app pages so the
  // wallpaper never flashes through during the unmount/mount gap.
  const appToApp = $derived(
    navigating !== null &&
    (navigating.from?.url.pathname ?? '/') !== '/' &&
    (navigating.to?.url.pathname   ?? '/') !== '/'
  );
</script>

<svelte:head>
  <meta name="description" content="Cezar Gabriel's personal site" />
  <meta name="robots" content="index, follow" />
  <meta name="language" content="English" />
</svelte:head>

<!-- Layer 0: Wallpaper (fixed, full-viewport) -->
<Wallpaper />

<!-- Nav shield: covers wallpaper flash during app-page → app-page transitions -->
{#if appToApp}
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
    /* Padding = taskbar height + one margin (so desktop bottom gap = desktop padding = 12px) */
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin));
  }

  /* White cover exactly matching AppWindow background — no z-index gap for wallpaper */
  .nav-shield {
    position: fixed;
    inset: 0;
    background: rgba(255, 255, 255, 0.95);
    z-index: 11; /* above content (10), below taskbar (100) */
    pointer-events: none;
  }
</style>

