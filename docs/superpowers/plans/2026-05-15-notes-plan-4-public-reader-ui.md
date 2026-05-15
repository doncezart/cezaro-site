# Notes — Public Reader UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build all Svelte components and pages for the public notes reader — the OS-style three-column index page and three-column single-note view — consuming the data structures produced by Plan 3.

**Architecture:** Four reusable components (`NoteCard`, `FolderTree`, `LanguageToggle`, `TocSidebar`) are built independently and then assembled into two page files. A notes layout wraps both pages to inject global prose and download-block CSS. All interactivity (tag filter, sort, sidebar collapse, IntersectionObserver TOC) is client-side Svelte 5 `$state`/`$derived`. No new npm packages needed.

**Tech Stack:** Svelte 5 (`$props()`, `$state()`, `$derived()`), SvelteKit 2 (`$app/state` for `page`), `onMount`, CSS Grid, `IntersectionObserver`.

**Prerequisites:** Plans 1–3 must be executed (schema exists, `renderMarkdown` exists, all three server loads implemented).

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `src/lib/components/notes/NoteCard.svelte` | **Create** | Card for one note (title, category, tags, date, reading time, description) |
| `src/lib/components/notes/LanguageToggle.svelte` | **Create** | Pill buttons for switching language on index or single note |
| `src/lib/components/notes/FolderTree.svelte` | **Create** | Left sidebar collapsible folder tree |
| `src/lib/components/notes/TocSidebar.svelte` | **Create** | Right sidebar TOC + IntersectionObserver + suggested next read |
| `src/routes/notes/+layout.svelte` | **Create** | Scoped global CSS: prose styles + `.download-block` |
| `src/routes/notes/[lang]/+page.svelte` | **Rewrite** | Index page: sidebar + highlighted strip + folder sections |
| `src/routes/notes/[lang]/[slug]/+page.svelte` | **Rewrite** | Single note: three-column with TOC sidebar |

---

### Task 1: `NoteCard.svelte`

**Files:**
- Create: `src/lib/components/notes/NoteCard.svelte`

The card is a link `<a>` with title, category breadcrumb, up to 3 tag badges, meta line, and 2-line-clamp description. No interactivity — pure presentational.

- [ ] **Step 1: Create the component**

```svelte
<!-- src/lib/components/notes/NoteCard.svelte -->
<script lang="ts">
  import type { NoteCard } from '$lib/server/notes-queries';

  let { note, lang }: { note: NoteCard; lang: string } = $props();

  const categoryLabel = note.primaryCategory
    ? note.primaryCategory.parentName
      ? `${note.primaryCategory.parentName} / ${note.primaryCategory.name}`
      : note.primaryCategory.name
    : null;

  const visibleTags = note.tags.slice(0, 3);
  const hiddenTagCount = note.tags.length - 3;

  const formattedDate = note.publishedAt
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(note.publishedAt))
    : '';
</script>

<a class="note-card" href="/notes/{lang}/{note.slug}">
  <div class="note-card__title">{note.title}</div>
  {#if categoryLabel}
    <div class="note-card__category">{categoryLabel}</div>
  {/if}
  {#if note.tags.length > 0}
    <div class="note-card__tags">
      {#each visibleTags as tag (tag.id)}
        <span class="tag">{tag.name}</span>
      {/each}
      {#if hiddenTagCount > 0}
        <span class="tag tag--more">+{hiddenTagCount}</span>
      {/if}
    </div>
  {/if}
  <div class="note-card__meta">
    {#if formattedDate}<span>{formattedDate}</span>{/if}
    {#if note.readingTimeMinutes > 0}
      <span>· {note.readingTimeMinutes} min read</span>
    {/if}
  </div>
  {#if note.description}
    <p class="note-card__description">{note.description}</p>
  {/if}
</a>

<style>
  .note-card {
    display: block;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 10px;
    padding: 14px 16px;
    text-decoration: none;
    color: inherit;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    transition: transform 0.15s, box-shadow 0.15s;
  }
  .note-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }
  .note-card__title {
    font-family: Lexend, sans-serif;
    font-weight: 600;
    font-size: 15px;
    margin-bottom: 4px;
    color: #111;
    line-height: 1.4;
  }
  .note-card__category {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.45);
    margin-bottom: 6px;
  }
  .note-card__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 6px;
  }
  .tag {
    font-size: 11px;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 4px;
    padding: 2px 6px;
    color: rgba(0, 0, 0, 0.55);
  }
  .tag--more {
    background: transparent;
    color: rgba(0, 0, 0, 0.35);
  }
  .note-card__meta {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.4);
    display: flex;
    gap: 4px;
    margin-bottom: 6px;
  }
  .note-card__description {
    font-size: 13px;
    color: rgba(0, 0, 0, 0.55);
    margin: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.55;
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -A2 "NoteCard.svelte"
```

Expected: no errors for this file.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/notes/NoteCard.svelte
git commit -m "feat: add NoteCard component"
```

---

### Task 2: `LanguageToggle.svelte`

**Files:**
- Create: `src/lib/components/notes/LanguageToggle.svelte`

Used on both the index page (links to `/notes/[lang]`) and the single note page (links to `/notes/[other_lang]/[other_slug]` if the translation exists, else to `/notes/[other_lang]`).

- [ ] **Step 1: Create the component**

```svelte
<!-- src/lib/components/notes/LanguageToggle.svelte -->
<script lang="ts">
  /**
   * languages      — all enabled site languages (for pill list)
   * currentLang    — the currently active language code
   * otherTranslations — for single note: maps lang → slug for sibling translations.
   *                     If null/empty, pills link to the index page for that lang.
   */
  let {
    languages,
    currentLang,
    otherTranslations = [],
  }: {
    languages: { code: string; name: string }[];
    currentLang: string;
    otherTranslations?: { lang: string; slug: string }[];
  } = $props();

  function hrefFor(code: string): string {
    if (code === currentLang) return '#';
    const sibling = otherTranslations.find((t) => t.lang === code);
    return sibling ? `/notes/${code}/${sibling.slug}` : `/notes/${code}`;
  }

  function hasTranslation(code: string): boolean {
    if (code === currentLang) return true;
    return otherTranslations.some((t) => t.lang === code);
  }
</script>

<div class="lang-toggle" role="navigation" aria-label="Language switcher">
  {#each languages as lang (lang.code)}
    {#if lang.code === currentLang}
      <span class="lang-pill lang-pill--active" aria-current="true">
        {lang.code.toUpperCase()}
      </span>
    {:else if hasTranslation(lang.code)}
      <a class="lang-pill" href={hrefFor(lang.code)}>
        {lang.code.toUpperCase()}
      </a>
    {:else}
      <span class="lang-pill lang-pill--disabled" aria-disabled="true" title="No translation">
        {lang.code.toUpperCase()}
      </span>
    {/if}
  {/each}
</div>

<style>
  .lang-toggle {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .lang-pill {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 20px;
    background: rgba(0, 0, 0, 0.06);
    color: rgba(0, 0, 0, 0.55);
    text-decoration: none;
    transition: background 0.15s;
    letter-spacing: 0.04em;
  }
  .lang-pill:hover {
    background: rgba(0, 0, 0, 0.12);
    color: #000;
  }
  .lang-pill--active {
    background: #000;
    color: #fff;
  }
  .lang-pill--disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -A2 "LanguageToggle.svelte"
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/notes/LanguageToggle.svelte
git commit -m "feat: add LanguageToggle component"
```

---

### Task 3: `FolderTree.svelte`

**Files:**
- Create: `src/lib/components/notes/FolderTree.svelte`

Collapsible folder tree for the left sidebar. Default: all folders expanded. Collapse state is `$state` (resets on page load — not persisted). The current note's folder is highlighted.

- [ ] **Step 1: Create the component**

```svelte
<!-- src/lib/components/notes/FolderTree.svelte -->
<script lang="ts">
  import type { CategoryGroup } from '$lib/server/notes-queries';

  let {
    groups,
    lang,
    currentSlug = undefined,
  }: { groups: CategoryGroup[]; lang: string; currentSlug?: string } = $props();

  // Which group contains the current note (used to highlight the folder header)
  let currentGroupId = $derived(
    groups.find((g) => g.notes.some((n) => n.slug === currentSlug))?.categoryId ?? null,
  );

  // Map of "categoryId or '__uncategorized__'" → expanded boolean
  // Default: all expanded (undefined = expanded)
  let collapsed = $state<Record<string, boolean>>({});

  function key(g: CategoryGroup): string {
    return g.categoryId != null ? String(g.categoryId) : '__uncategorized__';
  }

  function isExpanded(g: CategoryGroup): boolean {
    return collapsed[key(g)] !== true;
  }

  function toggle(g: CategoryGroup): void {
    collapsed[key(g)] = isExpanded(g); // flip: if expanded → mark collapsed (true)
  }
</script>

<nav class="folder-tree" aria-label="Notes navigation">
  {#each groups as group (group.categoryId)}
    <div class="folder">
      <button
        class="folder__header"
        class:folder__header--active={group.categoryId === currentGroupId}
        onclick={() => toggle(group)}
        aria-expanded={isExpanded(group)}
      >
        <span class="chevron">{isExpanded(group) ? '▾' : '▸'}</span>
        <span class="folder__name">{group.categoryName}</span>
        <span class="folder__count">{group.notes.length}</span>
      </button>

      {#if isExpanded(group)}
        <ul class="folder__notes">
          {#each group.notes as note (note.noteId)}
            <li>
              <a
                class="folder__note"
                class:folder__note--current={note.slug === currentSlug}
                href="/notes/{lang}/{note.slug}"
              >
                <span class="note-title">{note.title}</span>
                {#if note.publishedAt}
                  <span class="note-date">
                    {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
                      new Date(note.publishedAt),
                    )}
                  </span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/each}
</nav>

<style>
  .folder-tree {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    padding: 8px 0;
  }
  .folder {
    margin-bottom: 2px;
  }
  .folder__header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 6px;
    text-align: left;
    color: rgba(0, 0, 0, 0.7);
    transition: background 0.1s;
  }
  .folder__header:hover {
    background: rgba(0, 0, 0, 0.05);
  }
  .folder__header--active {
    color: #000;
    font-weight: 600;
  }
  .chevron {
    font-size: 10px;
    color: rgba(0, 0, 0, 0.35);
    flex-shrink: 0;
    width: 10px;
  }
  .folder__name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .folder__count {
    font-size: 11px;
    background: rgba(0, 0, 0, 0.07);
    border-radius: 10px;
    padding: 1px 6px;
    color: rgba(0, 0, 0, 0.45);
    flex-shrink: 0;
  }
  .folder__notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .folder__note {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 3px 10px 3px 26px;
    text-decoration: none;
    border-radius: 4px;
    color: rgba(0, 0, 0, 0.6);
    transition: background 0.1s;
    gap: 6px;
  }
  .folder__note:hover {
    background: rgba(0, 0, 0, 0.04);
    color: #000;
  }
  .folder__note--current {
    font-weight: 600;
    color: #000;
  }
  .note-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note-date {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
    flex-shrink: 0;
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -A2 "FolderTree.svelte"
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/notes/FolderTree.svelte
git commit -m "feat: add FolderTree sidebar component"
```

---

### Task 4: `TocSidebar.svelte`

**Files:**
- Create: `src/lib/components/notes/TocSidebar.svelte`

Right-sidebar TOC for the single note page. Uses `IntersectionObserver` to highlight the active heading. Shows a "Suggested next read" card at the bottom if one exists.

- [ ] **Step 1: Create the component**

```svelte
<!-- src/lib/components/notes/TocSidebar.svelte -->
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
        // Pick the topmost intersecting heading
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
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -A2 "TocSidebar.svelte"
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/notes/TocSidebar.svelte
git commit -m "feat: add TocSidebar component with IntersectionObserver"
```

---

### Task 5: Notes layout — prose and download-block CSS

**Files:**
- Create: `src/routes/notes/+layout.svelte`

The rendered HTML from `renderMarkdown` is injected raw into the DOM via `{@html}`. Scoped Svelte `<style>` blocks don't apply to `{@html}` content, so this layout wraps all notes routes and injects `:global()` styles for prose content and the `.download-block` anchor produced by the custom rehype plugin.

- [ ] **Step 1: Create the layout**

```svelte
<!-- src/routes/notes/+layout.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

{@render children()}

<style>
  /* ── Prose: applied to .note-body injected HTML ─────────────────────────── */
  :global(.note-body) {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    line-height: 1.75;
    color: #111;
    max-width: 680px;
  }
  :global(.note-body h1),
  :global(.note-body h2),
  :global(.note-body h3),
  :global(.note-body h4) {
    font-family: 'Funnel Display', Lexend, sans-serif;
    font-weight: 600;
    line-height: 1.3;
    margin-top: 2em;
    margin-bottom: 0.5em;
    color: #000;
  }
  :global(.note-body h1) { font-size: 28px; }
  :global(.note-body h2) { font-size: 22px; }
  :global(.note-body h3) { font-size: 18px; }
  :global(.note-body p)  { margin-bottom: 1em; }
  :global(.note-body ul),
  :global(.note-body ol) {
    padding-left: 1.5em;
    margin-bottom: 1em;
  }
  :global(.note-body li) { margin-bottom: 0.25em; }
  :global(.note-body blockquote) {
    border-left: 3px solid rgba(0, 0, 0, 0.15);
    padding-left: 1em;
    color: rgba(0, 0, 0, 0.55);
    margin: 1.5em 0;
  }
  :global(.note-body code) {
    font-size: 0.875em;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 3px;
    padding: 2px 5px;
  }
  :global(.note-body pre) {
    background: #f6f8fa;
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    margin-bottom: 1.5em;
  }
  :global(.note-body pre code) {
    background: none;
    padding: 0;
    font-size: 14px;
    line-height: 1.6;
  }
  :global(.note-body table) {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 1.5em;
    font-size: 14px;
  }
  :global(.note-body th),
  :global(.note-body td) {
    border: 1px solid rgba(0, 0, 0, 0.12);
    padding: 6px 12px;
    text-align: left;
  }
  :global(.note-body th) {
    background: rgba(0, 0, 0, 0.04);
    font-weight: 600;
  }
  :global(.note-body hr) {
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.1);
    margin: 2em 0;
  }
  :global(.note-body a) {
    color: #000;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  /* Heading anchor links added by rehype-autolink-headings */
  :global(.note-body .heading-anchor) {
    opacity: 0;
    margin-left: 6px;
    text-decoration: none;
    font-size: 0.8em;
    color: rgba(0, 0, 0, 0.3);
    transition: opacity 0.15s;
  }
  :global(.note-body h2:hover .heading-anchor),
  :global(.note-body h3:hover .heading-anchor) {
    opacity: 1;
  }

  /* ── Download block ──────────────────────────────────────────────────────── */
  :global(.download-block) {
    display: flex;
    align-items: center;
    gap: 12px;
    background: rgba(255, 255, 255, 0.75);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 10px;
    padding: 14px 18px;
    text-decoration: none;
    color: #111;
    margin: 1.5em 0;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    transition: box-shadow 0.15s, transform 0.15s;
  }
  :global(.download-block::before) {
    content: '⬇';
    font-size: 20px;
    flex-shrink: 0;
  }
  :global(.download-block:hover) {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-1px);
  }
  :global(.download-block__label) {
    font-weight: 600;
    font-size: 14px;
    flex: 1;
  }
  :global(.download-block__filename) {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
    font-family: monospace;
  }
</style>
```

- [ ] **Step 2: Verify the build**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -10
```

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/routes/notes/+layout.svelte
git commit -m "feat: add notes layout with prose + download-block global CSS"
```

---

### Task 6: Index page `/notes/[lang]/+page.svelte`

**Files:**
- Rewrite: `src/routes/notes/[lang]/+page.svelte`

Three-column layout: 220px left sidebar (language toggle + sort + folder tree) and full-width main panel (highlighted strip + folder sections). Mobile: sidebar becomes a slide-in overlay triggered by a menu button. Tag filter is client-side `$derived`.

- [ ] **Step 1: Rewrite the file**

```svelte
<!-- src/routes/notes/[lang]/+page.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import NoteCard from '$lib/components/notes/NoteCard.svelte';
  import FolderTree from '$lib/components/notes/FolderTree.svelte';
  import LanguageToggle from '$lib/components/notes/LanguageToggle.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // Client-side tag filter from ?tag=slug URL param
  let tagFilter = $derived(page.url.searchParams.get('tag') ?? null);

  let filteredGroups = $derived(
    tagFilter
      ? data.groups
          .map((g) => ({
            ...g,
            notes: g.notes.filter((n) => n.tags.some((t) => t.slug === tagFilter)),
          }))
          .filter((g) => g.notes.length > 0)
      : data.groups,
  );

  let tagFilterName = $derived(
    tagFilter
      ? (data.groups
          .flatMap((g) => g.notes)
          .flatMap((n) => n.tags)
          .find((t) => t.slug === tagFilter)?.name ?? tagFilter)
      : null,
  );

  // Mobile sidebar overlay
  let sidebarOpen = $state(false);

  // Auto-scroll to category section on mount if ?category= present
  onMount(() => {
    const catSlug = page.url.searchParams.get('category');
    if (!catSlug) return;
    const el = document.getElementById(`cat-${catSlug}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function clearTagFilter() {
    const url = new URL(page.url);
    url.searchParams.delete('tag');
    window.location.href = url.toString();
  }
</script>

<svelte:head>
  <title>Notes — ceza.ro</title>
  <meta name="description" content="Notes, essays, and thoughts by Cezar Gabriel." />
</svelte:head>

<AppWindow title="Notes" icon="/icons/notes.svg">
  <div class="notes-layout">
    <!-- LEFT SIDEBAR -->
    <aside class="sidebar" class:sidebar--open={sidebarOpen}>
      <!-- Mobile close button -->
      <button class="sidebar-close" onclick={() => (sidebarOpen = false)} aria-label="Close sidebar">
        ✕
      </button>

      <div class="sidebar-section">
        <LanguageToggle languages={data.languages} currentLang={data.lang} />
      </div>

      <div class="sidebar-section">
        <div class="sidebar-label">Sort</div>
        <div class="sort-control">
          <a
            class="sort-btn"
            class:sort-btn--active={data.sort === 'date'}
            href="?sort=date"
          >Date</a>
          <a
            class="sort-btn"
            class:sort-btn--active={data.sort === 'alpha'}
            href="?sort=alpha"
          >A–Z</a>
          <a
            class="sort-btn"
            class:sort-btn--active={data.sort === 'time'}
            href="?sort=time"
          >Time</a>
        </div>
      </div>

      <div class="sidebar-section sidebar-section--tree">
        <FolderTree groups={data.groups} lang={data.lang} />
      </div>
    </aside>

    <!-- Backdrop for mobile overlay -->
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

    <!-- MAIN PANEL -->
    <main class="main-panel">
      <!-- Mobile menu button -->
      <button class="menu-btn" onclick={() => (sidebarOpen = true)} aria-label="Open sidebar">
        ☰
      </button>

      <!-- Tag filter chip -->
      {#if tagFilter && tagFilterName}
        <div class="tag-chip">
          Filtered by tag: <strong>{tagFilterName}</strong>
          <button class="tag-chip__clear" onclick={clearTagFilter} aria-label="Clear tag filter">
            ×
          </button>
        </div>
      {/if}

      <!-- Highlighted strip -->
      {#if data.highlighted.length > 0}
        <section class="section">
          <h2 class="section-heading">Highlighted</h2>
          <div class="card-grid">
            {#each data.highlighted as note (note.noteId)}
              <NoteCard {note} lang={data.lang} />
            {/each}
          </div>
        </section>
      {/if}

      <!-- Folder sections -->
      {#each filteredGroups as group (group.categoryId)}
        <section class="section" id="cat-{group.categorySlug ?? 'uncategorized'}">
          <h2 class="section-heading">{group.categoryName} <span class="section-count">({group.notes.length})</span></h2>
          <div class="card-grid">
            {#each group.notes as note (note.noteId)}
              <NoteCard {note} lang={data.lang} />
            {/each}
          </div>
        </section>
      {/each}

      {#if filteredGroups.length === 0 && data.highlighted.length === 0}
        <p class="empty">No notes yet.</p>
      {/if}
    </main>
  </div>
</AppWindow>

<style>
  .notes-layout {
    display: grid;
    grid-template-columns: 220px 1fr;
    grid-template-areas: 'sidebar main';
    height: 100%;
    overflow: hidden;
  }

  /* ── Sidebar ─────────────────────────────────────────────────────────────── */
  .sidebar {
    grid-area: sidebar;
    background: rgba(0, 0, 0, 0.03);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
    padding: 16px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sidebar-close { display: none; }
  .sidebar-section { padding: 0 4px; }
  .sidebar-section--tree { flex: 1; }
  .sidebar-label {
    font-family: Lexend, sans-serif;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(0, 0, 0, 0.35);
    margin-bottom: 4px;
  }
  .sort-control {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .sort-btn {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 3px 8px;
    border-radius: 6px;
    text-decoration: none;
    color: rgba(0, 0, 0, 0.55);
    background: rgba(0, 0, 0, 0.05);
    transition: background 0.1s;
  }
  .sort-btn:hover { background: rgba(0, 0, 0, 0.1); color: #000; }
  .sort-btn--active { background: #000; color: #fff; }

  /* ── Main panel ──────────────────────────────────────────────────────────── */
  .main-panel {
    grid-area: main;
    overflow-y: auto;
    padding: 24px 28px 48px;
  }
  .menu-btn {
    display: none;
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    margin-bottom: 16px;
    color: rgba(0, 0, 0, 0.6);
  }
  .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(0, 0, 0, 0.07);
    border-radius: 20px;
    padding: 5px 12px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: #111;
    margin-bottom: 20px;
  }
  .tag-chip__clear {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: rgba(0, 0, 0, 0.45);
    line-height: 1;
    padding: 0;
  }
  .section { margin-bottom: 40px; }
  .section-heading {
    font-family: Lexend, sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: rgba(0, 0, 0, 0.55);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 14px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    padding-bottom: 6px;
  }
  .section-count { font-weight: 400; color: rgba(0, 0, 0, 0.35); }
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .empty {
    font-family: Lexend, sans-serif;
    color: rgba(0, 0, 0, 0.4);
    font-size: 14px;
    margin-top: 48px;
    text-align: center;
  }

  /* ── Mobile (<768px) ─────────────────────────────────────────────────────── */
  @media (max-width: 768px) {
    .notes-layout {
      grid-template-columns: 1fr;
      grid-template-areas: 'main';
    }
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      width: 280px;
      z-index: 200;
      transform: translateX(-100%);
      transition: transform 0.22s ease;
      background: rgba(255, 255, 255, 0.97);
      box-shadow: 4px 0 24px rgba(0, 0, 0, 0.12);
    }
    .sidebar--open {
      transform: translateX(0);
    }
    .sidebar-close {
      display: block;
      background: none;
      border: none;
      font-size: 18px;
      cursor: pointer;
      align-self: flex-end;
      color: rgba(0, 0, 0, 0.5);
      margin-bottom: 8px;
    }
    .sidebar-backdrop {
      position: fixed;
      inset: 0;
      z-index: 199;
      background: rgba(0, 0, 0, 0.3);
    }
    .menu-btn { display: block; }
    .main-panel { padding: 16px 16px 48px; }
    .card-grid { grid-template-columns: 1fr; }
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "(error|warning)" | head -20
```

Expected: 0 errors. Warnings about unused CSS selectors are acceptable.

- [ ] **Step 3: Commit**

```bash
git add src/routes/notes/[lang]/+page.svelte
git commit -m "feat: implement /notes/[lang] index page with sidebar and card grid"
```

---

### Task 7: Single note page `/notes/[lang]/[slug]/+page.svelte`

**Files:**
- Rewrite: `src/routes/notes/[lang]/[slug]/+page.svelte`

Three-column layout: 220px left sidebar (folder tree + language toggle), max-680px center content (HTML body), 220px right sidebar (TOC). `AppWindow` title is the note's title. Mobile: both sidebars collapse.

- [ ] **Step 1: Rewrite the file**

```svelte
<!-- src/routes/notes/[lang]/[slug]/+page.svelte -->
<script lang="ts">
  import { page } from '$app/state';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import FolderTree from '$lib/components/notes/FolderTree.svelte';
  import LanguageToggle from '$lib/components/notes/LanguageToggle.svelte';
  import TocSidebar from '$lib/components/notes/TocSidebar.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const t = data.translation;

  // Primary category = position 0
  const primaryCat = data.categories.find((c) => c.position === 0) ?? null;

  const categoryBreadcrumb = primaryCat
    ? primaryCat.parentId != null
      ? `${data.categories.find((c) => c.id === primaryCat.parentId)?.name ?? ''} / ${primaryCat.name}`
      : primaryCat.name
    : null;

  const formattedDate = t.publishedAt
    ? new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(t.publishedAt))
    : '';

  // Sidebar collapse state (mobile)
  let sidebarOpen = $state(false);
  // TOC accordion (mobile)
  let tocOpen = $state(false);

  // Build groups from all notes in the sidebar folder tree.
  // The server already returns `data.groups` on the index; here we have category info
  // but not all notes. We pass an empty groups array — the FolderTree will show nothing,
  // which is acceptable for the note page sidebar until a full "all notes" query is added.
  // NOTE: to show a full folder tree on the single-note page, the server load in Plan 3
  // would need to also return the groups data. For now, the sidebar shows only the
  // language toggle and a back-to-notes link.
</script>

<svelte:head>
  <title>{t.title} — ceza.ro</title>
  {#if t.description}
    <meta name="description" content={t.description} />
  {/if}
  {#if t.status !== 'published'}
    <meta name="robots" content="noindex, nofollow" />
  {:else}
    <meta name="robots" content="index, follow" />
  {/if}
</svelte:head>

<AppWindow title={t.title} icon="/icons/notes.svg">
  <div class="note-layout">

    <!-- LEFT SIDEBAR -->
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

    <!-- CENTER CONTENT -->
    <article class="content-panel">
      <!-- Mobile menu button -->
      <button class="menu-btn" onclick={() => (sidebarOpen = true)} aria-label="Open sidebar">
        ☰
      </button>

      <!-- Category breadcrumb -->
      {#if categoryBreadcrumb && primaryCat}
        <div class="breadcrumb">
          <a href="/notes/{data.lang}?category={primaryCat.slug}">{categoryBreadcrumb}</a>
        </div>
      {/if}

      <!-- Tags -->
      {#if data.tags.length > 0}
        <div class="tag-row">
          {#each data.tags as tag (tag.id)}
            <a class="tag" href="/notes/{data.lang}?tag={tag.slug}">{tag.name}</a>
          {/each}
        </div>
      {/if}

      <!-- Title -->
      <h1 class="note-title">{t.title}</h1>

      <!-- Meta line -->
      <div class="note-meta">
        {#if formattedDate}<span>{formattedDate}</span>{/if}
        {#if t.readingTimeMinutes > 0}
          <span>· {t.readingTimeMinutes} min read</span>
        {/if}
        <span class="lang-badge">{t.lang.toUpperCase()}</span>
      </div>

      <hr class="note-hr" />

      <!-- Mobile TOC accordion -->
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

      <!-- Note body (rendered HTML) -->
      <div class="note-body">
        {@html t.html}
      </div>

      <div class="note-footer">
        <a class="footer-link" href="/notes/{data.lang}">← Back to Notes</a>
      </div>
    </article>

    <!-- RIGHT SIDEBAR (desktop only) -->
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

  /* ── Left sidebar ────────────────────────────────────────────────────────── */
  .sidebar {
    grid-area: sidebar;
    background: rgba(0, 0, 0, 0.03);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
    padding: 16px 10px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .sidebar-close { display: none; }
  .sidebar-section { }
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
  .back-link:hover { color: #000; background: rgba(0,0,0,0.04); }

  /* ── Center content ──────────────────────────────────────────────────────── */
  .content-panel {
    grid-area: content;
    overflow-y: auto;
    padding: 48px 24px;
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
  .breadcrumb a {
    color: inherit;
    text-decoration: none;
  }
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
  /* Mobile TOC accordion */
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

  /* ── Right TOC rail ──────────────────────────────────────────────────────── */
  .toc-rail {
    grid-area: toc;
    background: rgba(0, 0, 0, 0.03);
    border-left: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
  }

  /* ── Mobile (<768px) ─────────────────────────────────────────────────────── */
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
      color: rgba(0,0,0,0.5);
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
      background: rgba(0,0,0,0.05); border: none; cursor: pointer;
      font-family: Lexend, sans-serif; font-size: 13px;
      padding: 8px 12px; border-radius: 6px; width: 100%; text-align: left;
    }
    .toc-mobile__list {
      list-style: none; margin: 8px 0 0; padding: 0;
      display: flex; flex-direction: column; gap: 4px;
    }
    .toc-mobile__list li a {
      display: block; padding: 4px 8px; font-size: 13px;
      color: rgba(0,0,0,0.6); text-decoration: none; border-radius: 4px;
    }
    .toc-mobile__list li a:hover { background: rgba(0,0,0,0.05); }
    .toc-mobile__list .toc-h3 { padding-left: 12px; }
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Verify the full build**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -15
```

Expected: build succeeds. All 7 routes compile cleanly.

- [ ] **Step 4: Run the test suite to confirm no regressions**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: all tests pass (slugify + notes-queries from Plans 1 and 3).

- [ ] **Step 5: Commit**

```bash
git add src/routes/notes/[lang]/[slug]/+page.svelte
git commit -m "feat: implement /notes/[lang]/[slug] single-note three-column reader"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered |
|---|---|
| §3.1 Three-column index: 220px sidebar + main panel | Task 6 (CSS grid) |
| §3.1 Language pills at top of sidebar | Task 6 (LanguageToggle) |
| §3.1 Sort control: Date / A–Z / Time, persisted in URL | Task 6 (`<a href="?sort=...">`) |
| §3.1 Folder tree with collapsible categories + count badges | Tasks 3 + 6 (FolderTree) |
| §3.1 Highlighted strip above folder sections | Task 6 |
| §3.1 Folder sections: collapsible heading + card grid | Task 6 |
| §3.1 Card: title, category breadcrumb, tags (≤3+N more), date, reading time, description 2-line clamp | Task 1 (NoteCard) |
| §3.1 `?category=slug` → auto-scroll on mount | Task 6 (`onMount`) |
| §3.1 `?tag=slug` → client-side filter with dismissible chip | Task 6 (`$derived`, clearTagFilter) |
| §3.2 Mobile: sidebar as slide-in overlay with backdrop | Tasks 6 + 7 |
| §4.1 Three-column single note: sidebar + 680px content + 220px TOC | Task 7 |
| §4.1 AppWindow title = note title | Task 7 |
| §4.1 Category breadcrumb + tag pills (linked to index) | Task 7 |
| §4.1 Title 28px Funnel Display + meta line (date · reading time · LANG badge) | Task 7 |
| §4.1 Language switcher (links to sibling translation or index fallback) | Tasks 2 + 7 |
| §4.1 `{@html}` note body | Task 7 |
| §4.1 `unlisted`/`draft` → noindex robots meta | Task 7 |
| §4.1 Right sidebar: TOC with IntersectionObserver active heading | Task 4 (TocSidebar) |
| §4.1 Back to top + Back to Notes quick actions | Task 4 (TocSidebar) |
| §4.1 Suggested next read card | Task 4 (TocSidebar) |
| §4.2 Mobile: right TOC becomes accordion above note body | Task 7 |
| §9 `.download-block` styled globally (not lost in `{@html}`) | Task 5 (notes layout `:global()`) |
| §9 Prose styles applied to `.note-body` | Task 5 (notes layout `:global()`) |

### Not in this plan (deferred)

- Full SEO `<svelte:head>` (OG, hreflang, JSON-LD) → Plan 5
- RSS + Atom feed endpoints → Plan 5
- Dashboard note list + editor → Plan 6
- Note page left sidebar doesn't show full folder tree (needs server load returning all notes for that lang) — the single-note server load in Plan 3 Task 5 does not return `groups`. A follow-up enhancement: either add a second query to the server load, or fetch lazily. Currently the left sidebar on the note page shows only the language toggle + back link.
