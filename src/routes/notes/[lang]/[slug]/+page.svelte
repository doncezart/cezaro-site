<script lang="ts">
  /** The open note, in the reader pane of the Notes app (see ../+layout.svelte). */
  import { onMount } from 'svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let t = $derived(data.translation);

  let primaryCat = $derived(data.categories.find((c) => c.position === 0) ?? null);

  let formattedDate = $derived(
    t.publishedAt
      ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t.publishedAt))
      : ''
  );

  let langName = (code: string) => data.languages.find((l) => l.code === code)?.name ?? code.toUpperCase();

  // Toolbar: contents menu and copy-link feedback.
  let contentsOpen = $state(false);
  let copied = $state(false);
  let scroller = $state<HTMLElement | null>(null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`https://ceza.ro/notes/${data.lang}/${t.slug}`);
      copied = true;
      setTimeout(() => (copied = false), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  function jump(id: string) {
    contentsOpen = false;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // A new note starts at the top.
  $effect(() => {
    void t.slug;
    scroller?.scrollTo({ top: 0 });
  });

  // Reading progress, shown as a thin yellow line under the toolbar.
  let progress = $state(0);
  function onScroll() {
    if (!scroller) return;
    const max = scroller.scrollHeight - scroller.clientHeight;
    progress = max > 0 ? scroller.scrollTop / max : 0;
  }

  onMount(() => {
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.contents')) contentsOpen = false;
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  });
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

<div class="reader">
  <header class="toolbar">
    <a class="back" href="/notes/{data.lang}">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      Notes
    </a>

    <span class="when">{formattedDate}</span>

    <div class="tools">
      {#if data.otherTranslations.length > 0}
        <div class="segmented" role="group" aria-label="Language">
          <span class="segment is-active" aria-current="true">{data.lang.toUpperCase()}</span>
          {#each data.otherTranslations as o (o.lang)}
            <a class="segment" href="/notes/{o.lang}/{o.slug}" title="Read in {langName(o.lang)}">{o.lang.toUpperCase()}</a>
          {/each}
        </div>
      {/if}

      {#if t.toc.length > 0}
        <div class="contents">
          <button class="tool" onclick={() => (contentsOpen = !contentsOpen)} aria-expanded={contentsOpen} aria-label="Contents" title="Contents">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path d="M7.5 5.5h9M7.5 10h9M7.5 14.5h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              <circle cx="4" cy="5.5" r="1.1" fill="currentColor" /><circle cx="4" cy="10" r="1.1" fill="currentColor" /><circle cx="4" cy="14.5" r="1.1" fill="currentColor" />
            </svg>
          </button>
          {#if contentsOpen}
            <div class="menu" role="menu">
              <p class="menu-label">Contents</p>
              {#each t.toc as entry (entry.id)}
                <button class="menu-item" class:sub={entry.depth === 3} role="menuitem" onclick={() => jump(entry.id)}>{entry.text}</button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}

      <button class="tool" onclick={copyLink} aria-label="Copy link" title={copied ? 'Copied' : 'Copy link'}>
        {#if copied}
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="#1f9d55" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        {:else}
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="M8.6 11.4a3.2 3.2 0 0 0 4.5 0l2.6-2.6a3.2 3.2 0 0 0-4.5-4.5l-.9.9M11.4 8.6a3.2 3.2 0 0 0-4.5 0l-2.6 2.6a3.2 3.2 0 0 0 4.5 4.5l.9-.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        {/if}
      </button>
    </div>
    <span class="progress" style="transform: scaleX({progress})" aria-hidden="true"></span>
  </header>

  <div class="scroll" bind:this={scroller} onscroll={onScroll}>
    <article class="doc">
      <h1 class="title">{t.title}</h1>

      <div class="meta">
        {#if primaryCat}
          <a class="folder" href="/notes/{data.lang}?category={primaryCat.slug}">
            <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
              <path d="M2.75 5.75a2 2 0 0 1 2-2h3.1c.5 0 .98.19 1.35.53l1.1 1.02c.37.34.85.53 1.35.53h3.6a2 2 0 0 1 2 2v6.42a2 2 0 0 1-2 2H4.75a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" />
            </svg>
            {primaryCat.name}
          </a>
        {/if}
        {#if t.readingTimeMinutes > 0}
          <span>{t.readingTimeMinutes} min read</span>
        {/if}
        {#each data.tags as tag (tag.id)}
          <a class="tag" href="/notes/{data.lang}?tag={tag.slug}">#{tag.name}</a>
        {/each}
      </div>

      {#if t.description}
        <p class="lede">{t.description}</p>
      {/if}

      <div class="note-body">
        {@html t.html}
      </div>

      {#if data.suggestedNext}
        <a class="next" href="/notes/{data.lang}/{data.suggestedNext.slug}">
          <span class="next-label">Next in {primaryCat?.name ?? 'Notes'}</span>
          <span class="next-title">{data.suggestedNext.title}</span>
          {#if data.suggestedNext.readingTimeMinutes > 0}
            <span class="next-meta">{data.suggestedNext.readingTimeMinutes} min read</span>
          {/if}
        </a>
      {/if}
    </article>
  </div>
</div>

<style>
  .reader {
    display: flex;
    flex-direction: column;
    height: 100%;
    font-family: 'Lexend', sans-serif;
  }

  /* ── Toolbar ─────────────────────────────────────────── */
  .toolbar {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    flex: none;
    height: 52px;
    padding: 0 12px 0 20px;
    border-bottom: 1px solid var(--ui-line);
  }

  .back {
    display: none;
    align-items: center;
    gap: 2px;
    font-size: 15px;
    color: #b07d00;
    text-decoration: none;
  }

  .when {
    flex: 1;
    font-size: 12.5px;
    color: var(--ui-faint);
  }

  .tools {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .tools .segmented {
    margin-right: 6px;
  }

  .tools .segment {
    min-width: 38px;
    height: 26px;
    padding: 0 8px;
    font-size: 12px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: none;
    color: var(--ui-muted);
    cursor: pointer;
    transition: background 120ms ease, color 120ms ease;
  }

  .tool:hover,
  .tool[aria-expanded='true'] {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  .contents {
    position: relative;
  }

  .menu {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    width: 260px;
    max-height: 360px;
    overflow-y: auto;
    padding: 6px;
    border-radius: 14px;
    background: rgba(252, 252, 253, 0.92);
    backdrop-filter: blur(24px) saturate(170%);
    -webkit-backdrop-filter: blur(24px) saturate(170%);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.08), 0 16px 40px rgba(18, 21, 28, 0.18);
    animation: menu-in 160ms var(--ease-out) both;
  }

  @keyframes menu-in {
    from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  }

  .menu-label {
    padding: 6px 10px 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ui-faint);
  }

  .menu-item {
    padding: 7px 10px;
    border: 0;
    border-radius: 8px;
    background: none;
    font-family: 'Lexend', sans-serif;
    font-size: 13.5px;
    line-height: 1.35;
    text-align: left;
    color: var(--ui-ink);
    cursor: pointer;
  }

  .menu-item.sub {
    padding-left: 22px;
    color: var(--ui-muted);
  }

  .menu-item:hover {
    background: rgba(242, 182, 0, 0.22);
  }

  .progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    background: #f2b600;
    transform-origin: left;
    transition: transform 80ms linear;
  }

  /* ── Document ────────────────────────────────────────── */
  .scroll {
    flex: 1;
    overflow-y: auto;
  }

  .doc {
    max-width: 700px;
    margin: 0 auto;
    padding: 48px 40px 72px;
  }

  .title {
    font-family: var(--ui-heading);
    font-size: 40px;
    font-weight: 650;
    line-height: 1.1;
    letter-spacing: -0.03em;
    color: var(--ui-ink);
    text-wrap: balance;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 14px;
    margin-top: 16px;
    font-size: 13px;
    color: var(--ui-muted);
  }

  .folder {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: #a87900;
    text-decoration: none;
  }

  .folder:hover,
  .tag:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .tag {
    color: var(--ui-muted);
    text-decoration: none;
  }

  .lede {
    margin-top: 24px;
    padding-bottom: 26px;
    border-bottom: 1px solid var(--ui-line);
    font-size: 19px;
    line-height: 1.55;
    color: var(--ui-muted);
  }

  .meta + .note-body {
    margin-top: 28px;
    padding-top: 26px;
    border-top: 1px solid var(--ui-line);
  }

  .next {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: 56px;
    padding: 18px 20px;
    border-radius: 16px;
    background: rgba(242, 182, 0, 0.12);
    color: var(--ui-ink);
    text-decoration: none;
    transition: background 150ms ease, transform 150ms var(--ease-out);
  }

  .next:hover {
    background: rgba(242, 182, 0, 0.2);
    transform: translateY(-1px);
  }

  .next-label {
    font-size: 12.5px;
    color: #8a6400;
  }

  .next-title {
    font-family: var(--ui-heading);
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .next-meta {
    font-size: 12.5px;
    color: var(--ui-faint);
  }

  @media (max-width: 768px) {
    .toolbar {
      padding: 0 8px 0 10px;
    }

    .back {
      display: inline-flex;
    }

    .when {
      display: none;
    }

    .tools {
      margin-left: auto;
    }

    .doc {
      padding: 26px 20px calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 32px);
    }

    .title {
      font-size: 31px;
    }

    .lede {
      font-size: 17px;
    }
  }
</style>
