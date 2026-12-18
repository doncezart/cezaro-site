<!-- src/lib/components/media/MediaItemModal.svelte -->
<script lang="ts">
  import type { MediaItemFull } from '$lib/server/media-queries';
  import { portal } from '$lib/actions/portal';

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

  // Lock body scroll while the modal is open
  $effect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  });

  // Focus-trap: keep focus inside the modal dialog
  let modalEl = $state<HTMLElement | null>(null);

  $effect(() => {
    const el = modalEl;
    if (!el) return;

    const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

    // Move focus into modal on mount
    const first = el.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    function trap(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const nodes = Array.from(el!.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!nodes.length) { e.preventDefault(); return; }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    el.addEventListener('keydown', trap);
    return () => el.removeEventListener('keydown', trap);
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

  // Scroll hint for info panel
  let infoEl = $state<HTMLElement | null>(null);
  let showScrollHint = $state(false);

  function updateScrollHint() {
    if (!infoEl) return;
    showScrollHint = infoEl.scrollTop < infoEl.scrollHeight - infoEl.clientHeight - 10;
  }

  $effect(() => {
    const el = infoEl;
    if (!el) return;
    updateScrollHint();
    el.addEventListener('scroll', updateScrollHint, { passive: true });
    return () => el.removeEventListener('scroll', updateScrollHint);
  });
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<!-- Moved to <body>, so it covers the whole screen (dock included) rather
     than only the app window it was opened from. -->
<div class="modal-backdrop" use:portal onclick={onClose}>
  <div class="modal" role="dialog" aria-modal="true" bind:this={modalEl} onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()}>
    <!-- Close button (floating) -->
    <button class="modal-close" onclick={onClose} aria-label="Close">
      <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>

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
            disablePictureInPicture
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
      <div class="modal-info" bind:this={infoEl}>
        <!-- Title -->
        <h2 class="info-title">{item.title}</h2>

        <!-- Date -->
        {#if formattedDate}
          <span class="info-date">{formattedDate}</span>
        {/if}

        <!-- Description -->
        {#if item.description}
          <p class="info-description">{item.description}</p>
        {/if}

        <!-- Notes as a quote card -->
        {#if item.notes}
          <div class="info-note-card">
            <p class="info-notes">{item.notes}</p>
          </div>
        {/if}

        <!-- Tags -->
        {#if item.tags.length > 0}
          <div class="tags-section">
            <div class="info-tags">
              {#each item.tags as tag (tag.id)}
                <span class="tag">{tag.name}</span>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Creator + Source — pushed to bottom -->
        {#if item.creatorName || item.sourceUrl}
          <div class="info-meta-block">
            {#if item.creatorName}
              <div class="creator-row">
                <span class="creator-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" stroke-width="1.4"/>
                    <path d="M2.5 14.5c0-3.038 2.462-5.5 5.5-5.5s5.5 2.462 5.5 5.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
                  </svg>
                </span>
                <span class="creator-info">
                  <span class="creator-label">By</span>
                  {#if item.creatorUrl}
                    <a href={item.creatorUrl} target="_blank" rel="noopener noreferrer" class="creator-name creator-link">{item.creatorName}</a>
                  {:else}
                    <span class="creator-name">{item.creatorName}</span>
                  {/if}
                </span>
              </div>
            {/if}
            {#if item.sourceUrl}
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" class="source-btn">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6.5 3.5H3a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M9.5 2.5h4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M13.5 2.5 8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                View source
              </a>
            {/if}
          </div>
        {/if}
      </div>
    </div>
    {#if showScrollHint}
      <button
        class="scroll-hint"
        onclick={() => infoEl?.scrollBy({ top: 140, behavior: 'smooth' })}
        aria-label="Scroll for more"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 6L8 11L13 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    {/if}
  </div>
</div>

<style>
  /* Same frosted screen as the desktop's folder menus. */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-sheet);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    overflow: hidden;
    background: rgba(6, 9, 16, 0.5);
    backdrop-filter: blur(16px) saturate(130%);
    -webkit-backdrop-filter: blur(16px) saturate(130%);
    animation: fade-in 200ms ease-out both;
  }

  /* The photo or video on a dark stage, details on a light panel beside it. */
  .modal {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(1040px, 100%);
    height: min(760px, calc(100dvh - 48px));
    overflow: hidden;
    border-radius: 22px;
    background: #f7f8fa;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 40px 100px rgba(0, 0, 0, 0.5);
    animation: pop-in 280ms var(--ease-out) both;
  }

  @keyframes fade-in {
    from { opacity: 0; }
  }

  @keyframes pop-in {
    from { opacity: 0; transform: scale(0.96) translateY(10px); }
  }

  .modal-close {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ui-fill-hover);
    color: var(--ui-ink);
    cursor: pointer;
  }

  .modal-close:hover {
    background: rgba(18, 21, 28, 0.14);
  }

  .modal-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 320px;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .modal-media {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    overflow: hidden;
    padding: 20px;
    background: #0b0e14;
  }
  .scroll-hint {
    position: absolute;
    bottom: 12px;
    right: 16px;
    z-index: 10;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    color: #fff;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.2s, transform 0.2s;
    animation: hint-bounce 1.4s ease-in-out infinite;
  }
  .scroll-hint:hover { opacity: 0.85; }
  @keyframes hint-bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(4px); }
  }
  @media (max-width: 640px) {
    .modal-backdrop { padding: 10px; }
    .modal { height: calc(100dvh - 20px); border-radius: 20px; }
    .modal-close { background: rgba(255, 255, 255, 0.85); }
    .modal-body {
      grid-template-columns: 1fr;
      grid-template-rows: 58% 42%;
      overflow-y: hidden;
    }
    .modal-info {
      overflow-y: auto;
      max-height: none;
    }
    .scroll-hint { bottom: 8px; right: 12px; }
  }
  .media-image, .media-video { max-width: 100%; max-height: 100%; border-radius: 10px; }
  .youtube-embed { width: 100%; aspect-ratio: 16/9; border-radius: 10px; }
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
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow-y: auto;
    padding: 22px 20px 18px;
    background: #f7f8fa;
  }
  .info-title {
    margin: 0;
    padding-right: 40px; /* clear the close button */
    font-family: var(--ui-heading);
    font-size: 21px;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: var(--ui-ink);
  }
  .info-date {
    margin-top: -8px;
    font-family: Lexend, sans-serif;
    font-size: 12.5px;
    color: var(--ui-faint);
  }
  .info-description {
    margin: 0;
    font-family: Lexend, sans-serif;
    font-size: 14px;
    line-height: 1.65;
    color: var(--ui-ink);
  }
  .info-note-card {
    padding: 10px 14px;
    border-left: 3px solid #6c5ce7;
    border-radius: 0 10px 10px 0;
    background: rgba(108, 92, 231, 0.07);
  }
  .info-notes {
    margin: 0;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    font-style: italic;
    line-height: 1.6;
    color: var(--ui-muted);
  }
  .info-meta-block {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: auto;
    padding: 14px;
    border-radius: 14px;
    background: var(--ui-card);
    box-shadow: var(--ui-card-shadow);
  }
  .creator-row {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .creator-icon {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.06);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: rgba(0, 0, 0, 0.4);
  }
  .creator-info {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .creator-label {
    font-family: Lexend, sans-serif;
    font-size: 11.5px;
    color: var(--ui-faint);
    line-height: 1.2;
  }
  .creator-name {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: #1a1a1a;
    font-weight: 450;
  }
  .creator-link { text-decoration: none; }
  .creator-link:hover { text-decoration: underline; }
  .source-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    font-weight: 500;
    color: var(--ui-ink);
    background: var(--ui-fill);
    border-radius: 10px;
    padding: 9px 12px;
    text-decoration: none;
    transition: background 150ms ease, color 150ms ease;
  }
  .source-btn:hover { background: rgba(0, 0, 0, 0.1); color: #000; }
  .tags-section { display: flex; flex-direction: column; gap: 6px; }
  .info-tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--ui-fill);
    color: var(--ui-muted);
  }
  .info-footer {
    display: none;
  }

  @media (max-width: 640px) {
    .modal-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .modal-media { max-height: 56vh; padding: 12px; }
  }
</style>
