<script lang="ts">
  import { onMount } from 'svelte';
  import type { TocEntry } from '$lib/server/markdown';

  let {
    toc,
    lang,
    suggestedNext = null,
  }: {
    toc: TocEntry[];
    lang: string;
    suggestedNext: {
      slug: string;
      title: string;
      readingTimeMinutes: number;
      publishedAt: Date | null;
    } | null;
  } = $props();

  let activeId = $state('');

  onMount(() => {
    if (toc.length === 0) return;

    const headings = document.querySelectorAll<HTMLElement>(
      '.note-body h2[id], .note-body h3[id]',
    );
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (intersecting.length > 0) {
          activeId = intersecting[0].target.id;
        }
      },
      { rootMargin: '-10% 0% -60% 0%' },
    );

    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  });

  function scrollToTop() {
    document.querySelector('.note-body')?.scrollIntoView({ behavior: 'smooth' });
  }

  const suggestedDate = suggestedNext?.publishedAt
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(
        new Date(suggestedNext.publishedAt),
      )
    : '';
</script>

<aside class="toc-sidebar">
  {#if toc.length > 0}
    <div class="toc-heading">On this page</div>
    <nav aria-label="Table of contents">
      <ul class="toc-list">
        {#each toc as entry (entry.id)}
          <li class:toc-h3={entry.depth === 3}>
            <a
              class="toc-link"
              class:toc-link--active={activeId === entry.id}
              href="#{entry.id}"
            >
              {entry.text}
            </a>
          </li>
        {/each}
      </ul>
    </nav>
    <hr class="toc-divider" />
  {/if}

  <div class="toc-actions">
    <button class="toc-action-btn" onclick={scrollToTop}>Back to top</button>
    <a class="toc-action-btn" href="/notes/{lang}">All notes</a>
  </div>

  {#if suggestedNext}
    <div class="suggested">
      <div class="suggested__label">Next read</div>
      <a class="suggested__card" href="/notes/{lang}/{suggestedNext.slug}">
        <div class="suggested__title">{suggestedNext.title}</div>
        <div class="suggested__meta">
          {#if suggestedDate}<span>{suggestedDate}</span>{/if}
          {#if suggestedNext.readingTimeMinutes > 0}
            <span>{suggestedNext.readingTimeMinutes} min read</span>
          {/if}
        </div>
      </a>
    </div>
  {/if}
</aside>

<style>
  .toc-sidebar {
    padding: 22px 12px 24px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
  }

  .toc-heading,
  .suggested__label {
    margin-bottom: 6px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 500;
    color: var(--ui-faint);
  }

  .toc-list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .toc-h3 {
    padding-left: 12px;
  }

  /* The heading you're reading gets a short yellow marker, the Notes colour. */
  .toc-link {
    position: relative;
    display: block;
    padding: 5px 8px;
    border-radius: 8px;
    line-height: 1.4;
    color: var(--ui-muted);
    text-decoration: none;
    transition: color 120ms ease, background 120ms ease;
  }

  .toc-link:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  .toc-link--active {
    color: var(--ui-ink);
    font-weight: 500;
  }

  .toc-link--active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 7px;
    bottom: 7px;
    width: 2.5px;
    border-radius: 2px;
    background: #f2b600;
  }

  .toc-divider {
    margin: 14px 8px;
    border: 0;
    border-top: 1px solid var(--ui-line);
  }

  .toc-actions {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .toc-action-btn {
    display: block;
    padding: 6px 8px;
    border: 0;
    border-radius: 8px;
    background: none;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    text-align: left;
    color: var(--ui-muted);
    text-decoration: none;
    cursor: pointer;
    transition: color 120ms ease, background 120ms ease;
  }

  .toc-action-btn:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  .suggested {
    margin-top: 22px;
  }

  .suggested__card {
    display: block;
    padding: 14px 14px 12px;
    border-radius: 14px;
    background: var(--ui-card);
    box-shadow: var(--ui-card-shadow);
    color: var(--ui-ink);
    text-decoration: none;
    transition: box-shadow 180ms ease, transform 180ms var(--ease-out);
  }

  .suggested__card:hover {
    box-shadow: var(--ui-card-shadow-hover);
    transform: translateY(-1px);
  }

  .suggested__title {
    margin-bottom: 6px;
    font-family: var(--ui-heading);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
  }

  .suggested__meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--ui-faint);
  }
</style>
