<!-- src/routes/media/+page.svelte -->
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import MediaSidebar from '$lib/components/media/MediaSidebar.svelte';
  import MediaFolderGrid from '$lib/components/media/MediaFolderGrid.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let totalItems = $derived(data.albums.reduce((s, a) => s + a.itemCount, 0));
  let sidebarOpen = $state(false);
</script>

<svelte:head>
  <title>Media — ceza.ro</title>
  <meta name="description" content="Photos, videos, and curated media." />
</svelte:head>

<AppWindow title="Media" icon="/icons/app/media.svg" scrollable={false} onMenuClick={() => (sidebarOpen = !sidebarOpen)}>
  <div class="media-layout">
    <MediaSidebar albums={data.albums} totalItems={totalItems} isOpen={sidebarOpen} onClose={() => (sidebarOpen = false)} />
    {#if sidebarOpen}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="sidebar-backdrop" onclick={() => (sidebarOpen = false)} onkeydown={(e) => e.key === 'Enter' && (sidebarOpen = false)} role="button" tabindex="-1" aria-label="Close sidebar"></div>
    {/if}
    <main class="media-main">
      <h1 class="page-title">Albums</h1>
      <MediaFolderGrid albums={data.albums} />
    </main>
  </div>
</AppWindow>

<style>
  .media-layout {
    display: grid;
    grid-template-columns: var(--ui-sidebar-width) 1fr;
    height: 100%;
    overflow: hidden;
  }

  .media-main {
    overflow-y: auto;
    padding: 26px 32px 40px;
    background: var(--ui-pane);
  }

  .page-title {
    margin-bottom: 22px;
    font-family: var(--ui-heading);
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--ui-ink);
  }

  .sidebar-backdrop {
    display: none;
  }

  @media (max-width: 768px) {
    .media-layout {
      grid-template-columns: 1fr;
    }

    .media-main {
      padding: 18px 16px calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 24px);
      background: none;
    }

    .page-title {
      font-size: 28px;
    }

    .sidebar-backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 199;
      background: rgba(8, 10, 16, 0.3);
    }
  }
</style>
