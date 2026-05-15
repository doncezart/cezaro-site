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
    <button class="toc-action-btn" onclick={scrollToTop}>↑ Back to top</button>
    <a class="toc-action-btn" href="/notes/{lang}">← Back to Notes</a>
  </div>

  {#if suggestedNext}
    <div class="suggested">
      <div class="suggested__label">Next read</div>
      <a class="suggested__card" href="/notes/{lang}/{suggestedNext.slug}">
        <div class="suggested__title">{suggestedNext.title}</div>
        <div class="suggested__meta">
          {#if suggestedDate}{suggestedDate}{/if}
          {#if suggestedNext.readingTimeMinutes > 0}
            · {suggestedNext.readingTimeMinutes} min
          {/if}
        </div>
      </a>
    </div>
  {/if}
</aside>

<style>
  .toc-sidebar {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    padding: 24px 12px;
    position: sticky;
    top: 0;
    max-height: 100vh;
    overflow-y: auto;
  }
  .toc-heading {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(0, 0, 0, 0.4);
    margin-bottom: 8px;
  }
  .toc-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .toc-h3 {
    padding-left: 12px;
  }
  .toc-link {
    display: block;
    padding: 3px 6px;
    border-radius: 4px;
    text-decoration: none;
    color: rgba(0, 0, 0, 0.55);
    transition: color 0.1s, background 0.1s;
    line-height: 1.4;
  }
  .toc-link:hover {
    color: #000;
    background: rgba(0, 0, 0, 0.04);
  }
  .toc-link--active {
    color: #000;
    font-weight: 600;
    background: rgba(0, 0, 0, 0.05);
  }
  .toc-divider {
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
    margin: 12px 0;
  }
  .toc-actions {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .toc-action-btn {
    display: block;
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    font-family: Lexend, sans-serif;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.5);
    padding: 4px 6px;
    border-radius: 4px;
    text-align: left;
    transition: color 0.1s, background 0.1s;
  }
  .toc-action-btn:hover {
    color: #000;
    background: rgba(0, 0, 0, 0.04);
  }
  .suggested {
    margin-top: 20px;
  }
  .suggested__label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(0, 0, 0, 0.4);
    margin-bottom: 6px;
  }
  .suggested__card {
    display: block;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 8px;
    padding: 10px 12px;
    text-decoration: none;
    color: inherit;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    transition: box-shadow 0.15s;
  }
  .suggested__card:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.1);
  }
  .suggested__title {
    font-weight: 600;
    font-size: 13px;
    color: #111;
    margin-bottom: 4px;
    line-height: 1.4;
  }
  .suggested__meta {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.4);
  }
</style>
