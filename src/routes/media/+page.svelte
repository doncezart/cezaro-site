<!-- src/routes/media/+page.svelte -->
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import MediaSidebar from '$lib/components/media/MediaSidebar.svelte';
  import MediaFolderGrid from '$lib/components/media/MediaFolderGrid.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let totalItems = $derived(data.albums.reduce((s, a) => s + a.itemCount, 0));
</script>

<svelte:head>
  <title>Media — ceza.ro</title>
  <meta name="description" content="Photos, videos, and curated media." />
</svelte:head>

<AppWindow title="Media" icon="/icons/media.svg" scrollable={false}>
  <div class="media-layout">
    <MediaSidebar albums={data.albums} totalItems={totalItems} />
    <main class="media-main">
      <MediaFolderGrid albums={data.albums} />
    </main>
  </div>
</AppWindow>

<style>
  .media-layout {
    display: grid;
    grid-template-columns: 240px 1fr;
    height: 100%;
    overflow: hidden;
  }
  .media-main {
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.65);
  }
</style>
