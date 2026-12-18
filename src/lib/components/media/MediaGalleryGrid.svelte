<!-- src/lib/components/media/MediaGalleryGrid.svelte -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { MediaItemFull } from '$lib/server/media-queries';

  const YOUTUBE_THUMB = (id: string) => `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
  const GAP = 12;

  let {
    items,
    columns = 4,
    onItemClick,
  }: {
    items: MediaItemFull[];
    columns?: number;
    onItemClick: (item: MediaItemFull) => void;
  } = $props();

  let gridEl = $state<HTMLElement | null>(null);
  let masonryDone = $state(false);

  function colCount(): number {
    if (typeof window === 'undefined') return columns;
    if (window.innerWidth <= 540) return 1;
    if (window.innerWidth <= 900) return Math.min(columns, 3);
    if (window.innerWidth <= 1200) return Math.min(columns, 4);
    return columns;
  }

  function runMasonry(): void {
    if (!gridEl) return;
    const cols = colCount();
    const totalW = gridEl.offsetWidth;
    const colW = Math.floor((totalW - (cols - 1) * GAP) / cols);
    const heights = Array<number>(cols).fill(0);
    const children = [...gridEl.querySelectorAll<HTMLElement>(':scope > .gallery-item')];
    children.forEach((item) => {
      const shortest = heights.indexOf(Math.min(...heights));
      item.style.position = 'absolute';
      item.style.width = `${colW}px`;
      item.style.left = `${shortest * (colW + GAP)}px`;
      item.style.top = `${heights[shortest]}px`;
      heights[shortest] += item.offsetHeight + GAP;
    });
    const totalH = Math.max(...heights) - GAP;
    gridEl.style.height = `${totalH}px`;
    if (totalH > 0) masonryDone = true;
  }

  $effect(() => {
    const grid = gridEl;
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    items; columns;
    if (!grid) return;
    grid.style.position = 'relative';

    async function init() {
      if (!grid) return;
      await tick();
      runMasonry();
      grid.querySelectorAll('img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', runMasonry, { once: true });
          img.addEventListener('error', runMasonry, { once: true });
        }
      });
      grid.querySelectorAll<HTMLVideoElement>('video.thumb-video').forEach((video) => {
        if (video.readyState < 1) {
          video.addEventListener('loadedmetadata', runMasonry, { once: true });
        }
      });
    }

    init();
    const ro = new ResizeObserver(runMasonry);
    ro.observe(grid);
    return () => ro.disconnect();
  });

  function hoverStart(e: MouseEvent): void {
    const video = (e.currentTarget as HTMLElement).querySelector<HTMLVideoElement>('.hover-preview');
    if (!video) return;
    video.src = video.dataset.src ?? '';
    video.play().catch(() => {});
  }

  function hoverEnd(e: MouseEvent): void {
    const video = (e.currentTarget as HTMLElement).querySelector<HTMLVideoElement>('.hover-preview');
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function thumbSrc(item: MediaItemFull): string {
    if (item.thumbnailUrl) return item.thumbnailUrl;
    if (item.youtubeId) return YOUTUBE_THUMB(item.youtubeId);
    if (item.mediaUrl) return item.mediaUrl;
    return '';
  }

  const TYPE_BADGE: Record<string, string> = {
    video: '🎬',
    carousel: '▦',
    youtube: '▶',
    image: '',
  };
</script>

<div class="gallery-wrap">
  <div
    class="gallery-grid"
    class:gallery-grid--ready={masonryDone}
    bind:this={gridEl}
  >
    {#each items as item (item.id)}
      {@const badge = TYPE_BADGE[item.mediaType] ?? ''}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="gallery-item"
        onclick={() => onItemClick(item)}
        onkeydown={(e) => e.key === 'Enter' && onItemClick(item)}
        onmouseenter={item.previewUrl ? hoverStart : undefined}
        onmouseleave={item.previewUrl ? hoverEnd : undefined}
        role="button"
        tabindex="0"
        aria-label="Open {item.title}"
      >
        {#if item.mediaType === 'video' && item.mediaUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            src={item.mediaUrl}
            muted
            playsinline
            preload="metadata"
            disablePictureInPicture
            class="thumb-video"
            onloadeddata={(e) => { (e.currentTarget as HTMLVideoElement).currentTime = 0.001; }}
          ></video>
        {:else}
          <img src={thumbSrc(item)} alt={item.title ?? ''} loading="lazy" />
        {/if}

        {#if item.previewUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            class="hover-preview"
            data-src={item.previewUrl}
            muted
            playsinline
            loop
            disablePictureInPicture
            tabindex="-1"
          ></video>
        {/if}

        {#if badge}
          <span class="type-badge">{badge}</span>
        {/if}
        {#if item.mediaType === 'carousel' && item.images.length > 1}
          <span class="carousel-count">{item.images.length}</span>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .gallery-wrap { width: 100%; }
  .gallery-grid { opacity: 0; transition: opacity 0.2s; }
  .gallery-grid--ready { opacity: 1; }

  .gallery-item {
    position: relative;
    overflow: hidden;
    border-radius: 12px;
    background: var(--ui-fill);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.05);
    cursor: pointer;
    transition: box-shadow 200ms ease, transform 200ms var(--ease-out);
  }

  .gallery-item:hover {
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 12px 28px rgba(18, 21, 28, 0.16);
  }

  .gallery-item img,
  .gallery-item video.thumb-video {
    display: block;
    width: 100%;
  }

  .hover-preview {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  /* Frosted badges, like the ones on photos in a phone gallery. */
  .type-badge,
  .carousel-count {
    position: absolute;
    top: 8px;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(12, 16, 24, 0.45);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    font-family: 'Lexend', sans-serif;
    font-size: 11.5px;
    color: #fff;
    pointer-events: none;
  }

  .type-badge {
    left: 8px;
  }

  .carousel-count {
    right: 8px;
  }
</style>
