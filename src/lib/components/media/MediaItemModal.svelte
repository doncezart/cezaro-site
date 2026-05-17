<!-- src/lib/components/media/MediaItemModal.svelte -->
<script lang="ts">
  import type { MediaItemFull } from '$lib/server/media-queries';

  let {
    item,
    onClose,
  }: {
    item: MediaItemFull;
    onClose: () => void;
  } = $props();

  let carouselIndex = $state(0);

  $effect(() => {
    // Reset carousel when item changes
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    item;
    carouselIndex = 0;
  });

  // Lock body scroll
  $effect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  });

  function prev(): void { if (carouselIndex > 0) carouselIndex--; }
  function next(): void {
    const max = item.mediaType === 'carousel' ? item.images.length - 1 : 0;
    if (carouselIndex < max) carouselIndex++;
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  }

  const formattedDate = item.createdAt
    ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(item.createdAt),
      )
    : '';
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="modal-backdrop" onclick={onClose} onkeydown={(e) => e.key === 'Enter' && onClose()} role="button" tabindex="-1" aria-label="Close">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal" onclick={(e) => e.stopPropagation()}>
    <!-- Header -->
    <div class="modal-header">
      <span class="modal-title">{item.title}</span>
      <button class="modal-close" onclick={onClose} aria-label="Close">✕</button>
    </div>

    <!-- Body: media left, info right -->
    <div class="modal-body">
      <!-- Media area -->
      <div class="modal-media">
        {#if item.mediaType === 'youtube' && item.youtubeId}
          <!-- svelte-ignore a11y_media_has_caption -->
          <iframe
            src="https://www.youtube.com/embed/{item.youtubeId}"
            title={item.title ?? 'YouTube video'}
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
            class="youtube-embed"
          ></iframe>
        {:else if item.mediaType === 'video' && item.mediaUrl}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            src={item.mediaUrl}
            controls
            playsinline
            class="media-video"
          ></video>
        {:else if item.mediaType === 'carousel' && item.images.length > 0}
          <div class="carousel">
            <img src={item.images[carouselIndex]} alt="{item.title} ({carouselIndex + 1}/{item.images.length})" class="carousel-img" />
            {#if item.images.length > 1}
              <button class="carousel-btn carousel-btn--prev" onclick={prev} disabled={carouselIndex === 0} aria-label="Previous">‹</button>
              <button class="carousel-btn carousel-btn--next" onclick={next} disabled={carouselIndex === item.images.length - 1} aria-label="Next">›</button>
              <div class="carousel-dots">
                {#each item.images as _, i}
                  <button
                    class="dot"
                    class:dot--active={i === carouselIndex}
                    onclick={() => (carouselIndex = i)}
                    aria-label="Slide {i + 1}"
                  ></button>
                {/each}
              </div>
            {/if}
          </div>
        {:else if item.mediaUrl}
          <img src={item.mediaUrl} alt={item.title ?? ''} class="media-image" />
        {:else if item.thumbnailUrl}
          <img src={item.thumbnailUrl} alt={item.title ?? ''} class="media-image" />
        {/if}
      </div>

      <!-- Info area -->
      <div class="modal-info">
        {#if item.description}
          <p class="info-description">{item.description}</p>
        {/if}
        {#if item.notes}
          <p class="info-notes">{item.notes}</p>
        {/if}
        {#if item.creatorName}
          <div class="info-row">
            <span class="info-label">By</span>
            {#if item.creatorUrl}
              <a href={item.creatorUrl} target="_blank" rel="noopener noreferrer" class="info-link">{item.creatorName}</a>
            {:else}
              <span class="info-value">{item.creatorName}</span>
            {/if}
          </div>
        {/if}
        {#if item.sourceUrl}
          <div class="info-row">
            <span class="info-label">Source</span>
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" class="info-link">↗ Original</a>
          </div>
        {/if}
        {#if item.tags.length > 0}
          <div class="info-tags">
            {#each item.tags as tag (tag.id)}
              <span class="tag">{tag.name}</span>
            {/each}
          </div>
        {/if}
        {#if formattedDate}
          <span class="info-date">{formattedDate}</span>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .modal {
    background: rgba(255, 255, 255, 0.97);
    border-radius: 16px;
    width: min(900px, 100%);
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 32px 80px rgba(0, 0, 0, 0.4);
  }
  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    flex-shrink: 0;
  }
  .modal-title {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    font-weight: 500;
    color: #1a1a1a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .modal-close {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: none;
    background: rgba(0, 0, 0, 0.06);
    cursor: pointer;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .modal-close:hover { background: rgba(0, 0, 0, 0.12); }
  .modal-body {
    display: grid;
    grid-template-columns: 3fr 2fr;
    overflow: hidden;
    flex: 1;
  }
  .modal-media {
    overflow: auto;
    padding: 16px;
    background: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .media-image, .media-video { max-width: 100%; max-height: 100%; border-radius: 6px; }
  .youtube-embed { width: 100%; aspect-ratio: 16/9; border-radius: 6px; }
  .carousel { position: relative; width: 100%; }
  .carousel-img { width: 100%; border-radius: 6px; display: block; }
  .carousel-btn {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    border: none;
    cursor: pointer;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .carousel-btn:disabled { opacity: 0.3; cursor: default; }
  .carousel-btn--prev { left: 8px; }
  .carousel-btn--next { right: 8px; }
  .carousel-dots {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 6px;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.5);
    cursor: pointer;
    padding: 0;
  }
  .dot--active { background: #fff; }
  .modal-info {
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .info-description, .info-notes {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: #2a2a2a;
    line-height: 1.6;
    margin: 0;
  }
  .info-notes { color: rgba(0, 0, 0, 0.55); font-style: italic; }
  .info-row {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-family: Lexend, sans-serif;
    font-size: 13px;
  }
  .info-label { color: rgba(0, 0, 0, 0.4); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
  .info-value { color: #1a1a1a; }
  .info-link { color: #1a1a1a; text-decoration: underline; }
  .info-link:hover { color: #000; }
  .info-tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.07);
    color: rgba(0, 0, 0, 0.6);
  }
  .info-date {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
    margin-top: auto;
  }

  @media (max-width: 640px) {
    .modal-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .modal-media { max-height: 50vh; }
  }
</style>
