<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import FolderTree from '$lib/components/notes/FolderTree.svelte';
  import LanguageToggle from '$lib/components/notes/LanguageToggle.svelte';
  import TocSidebar from '$lib/components/notes/TocSidebar.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const t = data.translation;

  const primaryCat = data.categories.find((c) => c.position === 0) ?? null;

  const categoryBreadcrumb = primaryCat
    ? primaryCat.parentId != null
      ? `${data.categories.find((c) => c.id === primaryCat.parentId)?.name ?? ''} / ${primaryCat.name}`
      : primaryCat.name
    : null;

  const formattedDate = t.publishedAt
    ? new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(t.publishedAt))
    : '';

  let sidebarOpen = $state(false);
  let tocOpen = $state(false);
</script>

<svelte:head>
  <title>{t.title} — ceza.ro</title>

  {#if t.description}
    <meta name="description" content={t.description} />
  {/if}

  {#if t.status === 'published'}
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://ceza.ro/notes/{data.lang}/{t.slug}" />

    <!-- Open Graph -->
    <meta property="og:type" content="article" />
    <meta property="og:title" content={t.title} />
    {#if t.description}
      <meta property="og:description" content={t.description} />
    {/if}
    <meta property="og:url" content="https://ceza.ro/notes/{data.lang}/{t.slug}" />
    <meta property="og:site_name" content="ceza.ro" />
    {#if t.publishedAt}
      <meta property="article:published_time" content={new Date(t.publishedAt).toISOString()} />
    {/if}
    <meta property="article:modified_time" content={new Date(t.updatedAt).toISOString()} />
    {#each data.tags as tag (tag.id)}
      <meta property="article:tag" content={tag.name} />
    {/each}

    <!-- hreflang: current lang -->
    <link rel="alternate" hreflang={data.lang} href="https://ceza.ro/notes/{data.lang}/{t.slug}" />
    <!-- hreflang: sibling translations -->
    {#each data.otherTranslations as sibling (sibling.lang)}
      <link rel="alternate" hreflang={sibling.lang} href="https://ceza.ro/notes/{sibling.lang}/{sibling.slug}" />
    {/each}
    <!-- x-default: point to English slug if available, else current -->
    {#if data.lang === 'en'}
      <link rel="alternate" hreflang="x-default" href="https://ceza.ro/notes/en/{t.slug}" />
    {:else}
      {@const enSibling = data.otherTranslations.find((s) => s.lang === 'en')}
      {#if enSibling}
        <link rel="alternate" hreflang="x-default" href="https://ceza.ro/notes/en/{enSibling.slug}" />
      {:else}
        <link rel="alternate" hreflang="x-default" href="https://ceza.ro/notes/{data.lang}/{t.slug}" />
      {/if}
    {/if}

    <!-- JSON-LD -->
    {@html `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: t.title,
      description: t.description ?? undefined,
      datePublished: t.publishedAt ? new Date(t.publishedAt).toISOString() : undefined,
      dateModified: new Date(t.updatedAt).toISOString(),
      author: { '@type': 'Person', name: 'Cezar Gabriel', url: 'https://ceza.ro' },
      inLanguage: data.lang,
    })}</script>`}

    <!-- Feed discovery -->
    <link rel="alternate" type="application/rss+xml"
          title="ceza.ro notes ({data.lang})"
          href="https://ceza.ro/notes/{data.lang}/rss.xml" />
    <link rel="alternate" type="application/atom+xml"
          title="ceza.ro notes ({data.lang})"
          href="https://ceza.ro/notes/{data.lang}/atom.xml" />
  {:else}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

<AppWindow title={t.title} icon="/icons/notes.svg" scrollable={false}>
  <div class="note-layout">

    <aside class="sidebar" class:sidebar--open={sidebarOpen}>
      <button class="sidebar-close" onclick={() => (sidebarOpen = false)} aria-label="Close sidebar">
        ✕
      </button>

      <div class="sidebar-section">
        <LanguageToggle
          languages={data.languages}
          currentLang={data.lang}
          otherTranslations={data.otherTranslations}
        />
      </div>

      <div class="sidebar-section">
        <a class="back-link" href="/notes/{data.lang}">← Back to Notes</a>
      </div>
    </aside>

    {#if sidebarOpen}
      <div
        class="sidebar-backdrop"
        role="button"
        tabindex="-1"
        aria-label="Close sidebar"
        onclick={() => (sidebarOpen = false)}
        onkeydown={(e) => e.key === 'Enter' && (sidebarOpen = false)}
      ></div>
    {/if}

    <article class="content-panel">
      <button class="menu-btn" onclick={() => (sidebarOpen = true)} aria-label="Open sidebar">
        ☰
      </button>

      {#if categoryBreadcrumb && primaryCat}
        <div class="breadcrumb">
          <a href="/notes/{data.lang}?category={primaryCat.slug}">{categoryBreadcrumb}</a>
        </div>
      {/if}

      {#if data.tags.length > 0}
        <div class="tag-row">
          {#each data.tags as tag (tag.id)}
            <a class="tag" href="/notes/{data.lang}?tag={tag.slug}">{tag.name}</a>
          {/each}
        </div>
      {/if}

      <h1 class="note-title">{t.title}</h1>

      <div class="note-meta">
        {#if formattedDate}<span>{formattedDate}</span>{/if}
        {#if t.readingTimeMinutes > 0}
          <span>· {t.readingTimeMinutes} min read</span>
        {/if}
        <span class="lang-badge">{t.lang.toUpperCase()}</span>
      </div>

      <hr class="note-hr" />

      {#if t.toc.length > 0}
        <div class="toc-mobile">
          <button
            class="toc-mobile__toggle"
            onclick={() => (tocOpen = !tocOpen)}
            aria-expanded={tocOpen}
          >
            Table of Contents {tocOpen ? '▾' : '▸'}
          </button>
          {#if tocOpen}
            <ul class="toc-mobile__list">
              {#each t.toc as entry (entry.id)}
                <li class:toc-h3={entry.depth === 3}>
                  <a href="#{entry.id}" onclick={() => (tocOpen = false)}>{entry.text}</a>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}

      <div class="note-body">
        {@html t.html}
      </div>

      <div class="note-footer">
        <a class="footer-link" href="/notes/{data.lang}">← Back to Notes</a>
      </div>
    </article>

    <aside class="toc-rail">
      <TocSidebar
        toc={t.toc}
        lang={data.lang}
        suggestedNext={data.suggestedNext}
      />
    </aside>

  </div>
</AppWindow>

<style>
  .note-layout {
    display: grid;
    grid-template-columns: 220px 1fr 220px;
    grid-template-areas: 'sidebar content toc';
    height: 100%;
    overflow: hidden;
  }
  .sidebar {
    grid-area: sidebar;
    background: rgba(0, 0, 0, 0.03);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
    padding: 16px 10px;
    padding-bottom: calc(var(--taskbar-height, 60px) + var(--taskbar-margin, 16px) * 2 + 16px);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .sidebar-close { display: none; }
  .back-link {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.5);
    text-decoration: none;
    display: block;
    padding: 4px 6px;
    border-radius: 4px;
    transition: color 0.1s, background 0.1s;
  }
  .back-link:hover { color: #000; background: rgba(0, 0, 0, 0.04); }
  .content-panel {
    grid-area: content;
    overflow-y: auto;
    padding: 48px 24px;
    padding-bottom: calc(var(--taskbar-height, 60px) + var(--taskbar-margin, 16px) * 2 + 32px);
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .menu-btn {
    display: none;
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    align-self: flex-start;
    margin-bottom: 16px;
    color: rgba(0, 0, 0, 0.6);
  }
  .breadcrumb {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
    margin-bottom: 8px;
    align-self: flex-start;
    max-width: 680px;
    width: 100%;
  }
  .breadcrumb a { color: inherit; text-decoration: none; }
  .breadcrumb a:hover { text-decoration: underline; }
  .tag-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
    align-self: flex-start;
    max-width: 680px;
    width: 100%;
  }
  .tag {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 4px;
    padding: 3px 8px;
    color: rgba(0, 0, 0, 0.55);
    text-decoration: none;
    transition: background 0.1s;
  }
  .tag:hover { background: rgba(0, 0, 0, 0.12); color: #000; }
  .note-title {
    font-family: 'Funnel Display', Lexend, sans-serif;
    font-weight: 600;
    font-size: 28px;
    line-height: 1.3;
    color: #000;
    margin: 0 0 12px;
    align-self: flex-start;
    max-width: 680px;
    width: 100%;
  }
  .note-meta {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 16px;
    align-self: flex-start;
    max-width: 680px;
    width: 100%;
    flex-wrap: wrap;
  }
  .lang-badge {
    background: rgba(0, 0, 0, 0.07);
    border-radius: 4px;
    padding: 1px 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.05em;
    color: rgba(0, 0, 0, 0.5);
  }
  .note-hr {
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
    margin: 0 0 24px;
    align-self: stretch;
    max-width: 680px;
    width: 100%;
  }
  .toc-mobile { display: none; }
  .note-body {
    max-width: 680px;
    width: 100%;
  }
  .note-footer {
    margin-top: 48px;
    align-self: flex-start;
    max-width: 680px;
    width: 100%;
  }
  .footer-link {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.5);
    text-decoration: none;
  }
  .footer-link:hover { color: #000; }
  .toc-rail {
    grid-area: toc;
    background: rgba(0, 0, 0, 0.03);
    border-left: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
    padding-bottom: calc(var(--taskbar-height, 60px) + var(--taskbar-margin, 16px) * 2 + 16px);
  }
  @media (max-width: 768px) {
    .note-layout {
      grid-template-columns: 1fr;
      grid-template-areas: 'content';
    }
    .sidebar {
      position: fixed;
      top: 0; left: 0; bottom: 0;
      width: 280px;
      z-index: 200;
      transform: translateX(-100%);
      transition: transform 0.22s ease;
      background: rgba(255, 255, 255, 0.97);
      box-shadow: 4px 0 24px rgba(0, 0, 0, 0.12);
    }
    .sidebar--open { transform: translateX(0); }
    .sidebar-close {
      display: block;
      background: none; border: none;
      font-size: 18px; cursor: pointer;
      align-self: flex-end;
      color: rgba(0, 0, 0, 0.5);
    }
    .sidebar-backdrop {
      position: fixed; inset: 0; z-index: 199;
      background: rgba(0, 0, 0, 0.3);
    }
    .toc-rail { display: none; }
    .menu-btn { display: block; }
    .content-panel { padding: 16px 16px 48px; }
    .toc-mobile {
      display: block;
      margin-bottom: 24px;
      max-width: 680px;
      width: 100%;
    }
    .toc-mobile__toggle {
      background: rgba(0, 0, 0, 0.05); border: none; cursor: pointer;
      font-family: Lexend, sans-serif; font-size: 13px;
      padding: 8px 12px; border-radius: 6px; width: 100%; text-align: left;
    }
    .toc-mobile__list {
      list-style: none; margin: 8px 0 0; padding: 0;
      display: flex; flex-direction: column; gap: 4px;
    }
    .toc-mobile__list li a {
      display: block; padding: 4px 8px; font-size: 13px;
      color: rgba(0, 0, 0, 0.6); text-decoration: none; border-radius: 4px;
    }
    .toc-mobile__list li a:hover { background: rgba(0, 0, 0, 0.05); }
    .toc-mobile__list .toc-h3 { padding-left: 12px; }
  }
</style>
