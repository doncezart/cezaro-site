# Notes — SEO & Feeds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add full SEO metadata (Open Graph, hreflang, JSON-LD, feed discovery) to the single note page and implement RSS 2.0 and Atom 1.0 feed endpoints for each language.

**Architecture:** The single note `+page.svelte` already receives all required data from Plan 3's server load. This plan only adds `<svelte:head>` tags to that page. The two feed endpoints are standalone SvelteKit `+server.ts` files that run their own lightweight DB queries and return XML strings — no unified pipeline, no extra packages.

**Tech Stack:** SvelteKit `+server.ts` endpoint pattern, Drizzle ORM, standard `Response` with XML content-type. No new npm packages needed.

**Prerequisites:** Plans 1–4 must be executed (schema, server loads, and UI all in place).

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `src/routes/notes/[lang]/[slug]/+page.svelte` | **Modify** | Add full `<svelte:head>` SEO block |
| `src/routes/notes/[lang]/rss.xml/+server.ts` | **Create** | RSS 2.0 feed endpoint |
| `src/routes/notes/[lang]/atom.xml/+server.ts` | **Create** | Atom 1.0 feed endpoint |

---

### Task 1: Full SEO `<svelte:head>` on the single note page

**Files:**
- Modify: `src/routes/notes/[lang]/[slug]/+page.svelte`

Plan 4 added a minimal `<svelte:head>` with just `<title>` and basic robots. This task replaces it with the full block from spec §5.1.

- [ ] **Step 1: Replace the `<svelte:head>` block**

In `src/routes/notes/[lang]/[slug]/+page.svelte`, find the existing `<svelte:head>` block (added in Plan 4 — it is the block that contains `<title>{t.title} — ceza.ro</title>` and the minimal robots meta) and replace it in full with:

```svelte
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
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors. The `t.updatedAt` field is already returned by the Plan 3 server load as a `Date`.

- [ ] **Step 3: Commit**

```bash
git add src/routes/notes/[lang]/[slug]/+page.svelte
git commit -m "feat: add full SEO head (OG, hreflang, JSON-LD, feed links) to note page"
```

---

### Task 2: Write failing tests for feed XML builders

**Files:**
- Create: `src/lib/server/feed.test.ts`

The XML building logic lives in two pure functions — one per feed format — that take a list of note rows and return an XML string. Testing them without a real DB makes them fast and reliable.

- [ ] **Step 1: Create the test file**

```typescript
// src/lib/server/feed.test.ts
import { describe, it, expect } from 'vitest';
import { buildRssFeed, buildAtomFeed, type FeedNote } from './feed.js';

const note1: FeedNote = {
  slug: 'my-note',
  title: 'My Note',
  description: 'A short description.',
  html: '<p>Full content here.</p>',
  publishedAt: new Date('2024-06-01T10:00:00Z'),
  updatedAt: new Date('2024-06-02T08:00:00Z'),
  categories: ['Design'],
};

const note2: FeedNote = {
  slug: 'second-note',
  title: 'Second Note',
  description: null,
  html: '<p>More content.</p>',
  publishedAt: new Date('2024-05-15T12:00:00Z'),
  updatedAt: new Date('2024-05-15T12:00:00Z'),
  categories: [],
};

describe('buildRssFeed', () => {
  it('returns a string starting with XML declaration', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml.startsWith('<?xml')).toBe(true);
  });

  it('includes channel title and link', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<title>ceza.ro notes (en)</title>');
    expect(xml).toContain('<link>https://ceza.ro/notes/en</link>');
  });

  it('includes an item for each note', () => {
    const xml = buildRssFeed('en', [note1, note2]);
    expect(xml.match(/<item>/g)?.length).toBe(2);
  });

  it('item includes title, link, guid, and pubDate', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<title>My Note</title>');
    expect(xml).toContain('<link>https://ceza.ro/notes/en/my-note</link>');
    expect(xml).toContain('<guid>https://ceza.ro/notes/en/my-note</guid>');
    expect(xml).toContain('<pubDate>');
  });

  it('item includes description when present', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('A short description.');
  });

  it('item description is empty string when null', () => {
    const xml = buildRssFeed('en', [note2]);
    expect(xml).toContain('<description></description>');
  });

  it('item includes category elements', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<category>Design</category>');
  });

  it('escapes HTML entities in title', () => {
    const tricky: FeedNote = { ...note1, title: 'A & B <test>' };
    const xml = buildRssFeed('en', [tricky]);
    expect(xml).toContain('A &amp; B &lt;test&gt;');
  });
});

describe('buildAtomFeed', () => {
  it('returns Atom feed with correct namespace', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('xmlns="http://www.w3.org/2005/Atom"');
  });

  it('includes feed title and id', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('<title>ceza.ro notes (en)</title>');
    expect(xml).toContain('<id>https://ceza.ro/notes/en</id>');
  });

  it('includes an entry for each note', () => {
    const xml = buildAtomFeed('en', [note1, note2]);
    expect(xml.match(/<entry>/g)?.length).toBe(2);
  });

  it('entry includes title, id, and updated', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('<title>My Note</title>');
    expect(xml).toContain('<id>https://ceza.ro/notes/en/my-note</id>');
    expect(xml).toContain('<updated>');
  });

  it('entry includes full HTML content', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('type="html"');
    expect(xml).toContain('Full content here.');
  });

  it('escapes HTML entities in title', () => {
    const tricky: FeedNote = { ...note1, title: 'A & B' };
    const xml = buildAtomFeed('en', [tricky]);
    expect(xml).toContain('A &amp; B');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **FAIL** — `Cannot find module './feed.js'`. All 14 new tests failing; Plans 1–3 tests still pass.

---

### Task 3: Implement `src/lib/server/feed.ts`

**Files:**
- Create: `src/lib/server/feed.ts`

Pure functions only — no DB, no imports from SvelteKit. Easy to test.

- [ ] **Step 1: Write the implementation**

```typescript
// src/lib/server/feed.ts

export type FeedNote = {
  slug: string;
  title: string;
  description: string | null;
  html: string;
  publishedAt: Date | null;
  updatedAt: Date;
  categories: string[];
};

/** Escape XML special characters in text content. */
function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** RFC 822 date string for RSS pubDate. */
function rfc822(date: Date): string {
  return date.toUTCString();
}

/** ISO 8601 date string for Atom updated/published. */
function iso(date: Date): string {
  return date.toISOString();
}

/**
 * Build an RSS 2.0 XML string for the given language feed.
 * Includes last 50 published notes (caller is responsible for limiting the list).
 * Description field only (not full HTML body) per spec §5.2.
 */
export function buildRssFeed(lang: string, notes: FeedNote[]): string {
  const base = `https://ceza.ro/notes/${lang}`;

  const items = notes
    .map((n) => {
      const cats = n.categories.map((c) => `    <category>${esc(c)}</category>`).join('\n');
      const pubDate = n.publishedAt ? `    <pubDate>${rfc822(n.publishedAt)}</pubDate>` : '';
      return [
        '  <item>',
        `    <title>${esc(n.title)}</title>`,
        `    <link>${base}/${n.slug}</link>`,
        `    <guid isPermaLink="true">${base}/${n.slug}</guid>`,
        `    <description>${esc(n.description ?? '')}</description>`,
        pubDate,
        cats,
        '  </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const lastBuild = notes[0]?.publishedAt ? rfc822(notes[0].publishedAt) : rfc822(new Date());

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '<channel>',
    `  <title>ceza.ro notes (${esc(lang)})</title>`,
    `  <link>${base}</link>`,
    `  <description>Notes, essays, and thoughts by Cezar Gabriel.</description>`,
    `  <language>${esc(lang)}</language>`,
    `  <lastBuildDate>${lastBuild}</lastBuildDate>`,
    items,
    '</channel>',
    '</rss>',
  ].join('\n');
}

/**
 * Build an Atom 1.0 XML string for the given language feed.
 * Includes full rendered HTML body in <content type="html"> per spec §5.3.
 */
export function buildAtomFeed(lang: string, notes: FeedNote[]): string {
  const base = `https://ceza.ro/notes/${lang}`;
  const updated = notes[0]?.updatedAt ? iso(notes[0].updatedAt) : iso(new Date());

  const entries = notes
    .map((n) => {
      const published = n.publishedAt
        ? `    <published>${iso(n.publishedAt)}</published>`
        : '';
      return [
        '  <entry>',
        `    <title>${esc(n.title)}</title>`,
        `    <id>${base}/${n.slug}</id>`,
        `    <link href="${base}/${n.slug}" />`,
        `    <updated>${iso(n.updatedAt)}</updated>`,
        published,
        `    <content type="html">${esc(n.html)}</content>`,
        '  </entry>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <title>ceza.ro notes (${esc(lang)})</title>`,
    `  <id>${base}</id>`,
    `  <link href="${base}" />`,
    `  <link rel="self" href="${base}/atom.xml" />`,
    `  <updated>${updated}</updated>`,
    `  <author><name>Cezar Gabriel</name><uri>https://ceza.ro</uri></author>`,
    entries,
    '</feed>',
  ].join('\n');
}
```

- [ ] **Step 2: Run the tests**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **all tests pass** (14 new feed tests + all previous tests from Plans 1–3).

- [ ] **Step 3: Commit**

```bash
git add src/lib/server/feed.ts src/lib/server/feed.test.ts
git commit -m "feat: add feed.ts — buildRssFeed + buildAtomFeed with tests"
```

---

### Task 4: RSS 2.0 endpoint

**Files:**
- Create: `src/routes/notes/[lang]/rss.xml/+server.ts`

SvelteKit treats folder names with dots (like `rss.xml`) as literal path segments. The endpoint lives at `/notes/[lang]/rss.xml`.

- [ ] **Step 1: Create the endpoint**

```typescript
// src/routes/notes/[lang]/rss.xml/+server.ts
import { error } from '@sveltejs/kit';
import { eq, and, desc } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { note, noteTranslation, siteLanguage, noteCategory, category, categoryTranslation } from '$lib/server/db/schema';
import { buildRssFeed, type FeedNote } from '$lib/server/feed';
import { renderMarkdown } from '$lib/server/markdown';

export const GET: RequestHandler = async ({ params }) => {
  const lang = params.lang;

  // Validate language
  const [langRow] = await db
    .select({ code: siteLanguage.code })
    .from(siteLanguage)
    .where(and(eq(siteLanguage.code, lang), eq(siteLanguage.enabled, true)));

  if (!langRow) throw error(404, 'Language not found');

  // Fetch last 50 published translations for this lang
  const rows = await db
    .select({
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
      noteId: noteTranslation.noteId,
    })
    .from(noteTranslation)
    .innerJoin(note, eq(noteTranslation.noteId, note.id))
    .where(and(eq(noteTranslation.lang, lang), eq(noteTranslation.status, 'published')))
    .orderBy(desc(noteTranslation.publishedAt))
    .limit(50);

  if (rows.length === 0) {
    const xml = buildRssFeed(lang, []);
    return new Response(xml, {
      headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
    });
  }

  const noteIds = rows.map((r) => r.noteId);

  // Fetch primary category names for these notes
  const catRows = await db
    .select({
      noteId: noteCategory.noteId,
      catName: categoryTranslation.name,
      catSlug: category.slug,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .leftJoin(
      categoryTranslation,
      and(eq(categoryTranslation.categoryId, category.id), eq(categoryTranslation.lang, lang)),
    )
    .where(and(
      eq(noteCategory.position, 0),
    ));

  const catByNoteId = new Map<number, string>();
  for (const c of catRows) {
    if (noteIds.includes(c.noteId)) {
      catByNoteId.set(c.noteId, c.catName ?? c.catSlug);
    }
  }

  // RSS uses description only (not rendered HTML) — no markdown pipeline needed
  const feedNotes: FeedNote[] = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    description: r.description,
    html: '',          // unused by buildRssFeed
    publishedAt: r.publishedAt,
    updatedAt: r.updatedAt,
    categories: catByNoteId.has(r.noteId) ? [catByNoteId.get(r.noteId)!] : [],
  }));

  const xml = buildRssFeed(lang, feedNotes);

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/notes/[lang]/rss.xml/+server.ts
git commit -m "feat: add /notes/[lang]/rss.xml RSS 2.0 feed endpoint"
```

---

### Task 5: Atom 1.0 endpoint

**Files:**
- Create: `src/routes/notes/[lang]/atom.xml/+server.ts`

Atom includes full rendered HTML in `<content type="html">`, so this endpoint runs the markdown pipeline.

- [ ] **Step 1: Create the endpoint**

```typescript
// src/routes/notes/[lang]/atom.xml/+server.ts
import { error } from '@sveltejs/kit';
import { eq, and, desc } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { note, noteTranslation, siteLanguage, noteCategory, category, categoryTranslation } from '$lib/server/db/schema';
import { buildAtomFeed, type FeedNote } from '$lib/server/feed';
import { renderMarkdown } from '$lib/server/markdown';

export const GET: RequestHandler = async ({ params }) => {
  const lang = params.lang;

  // Validate language
  const [langRow] = await db
    .select({ code: siteLanguage.code })
    .from(siteLanguage)
    .where(and(eq(siteLanguage.code, lang), eq(siteLanguage.enabled, true)));

  if (!langRow) throw error(404, 'Language not found');

  // Fetch last 50 published translations for this lang
  const rows = await db
    .select({
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
      noteId: noteTranslation.noteId,
    })
    .from(noteTranslation)
    .innerJoin(note, eq(noteTranslation.noteId, note.id))
    .where(and(eq(noteTranslation.lang, lang), eq(noteTranslation.status, 'published')))
    .orderBy(desc(noteTranslation.publishedAt))
    .limit(50);

  if (rows.length === 0) {
    const xml = buildAtomFeed(lang, []);
    return new Response(xml, {
      headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
    });
  }

  const noteIds = rows.map((r) => r.noteId);

  // Fetch primary category names
  const catRows = await db
    .select({
      noteId: noteCategory.noteId,
      catName: categoryTranslation.name,
      catSlug: category.slug,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .leftJoin(
      categoryTranslation,
      and(eq(categoryTranslation.categoryId, category.id), eq(categoryTranslation.lang, lang)),
    )
    .where(eq(noteCategory.position, 0));

  const catByNoteId = new Map<number, string>();
  for (const c of catRows) {
    if (noteIds.includes(c.noteId)) {
      catByNoteId.set(c.noteId, c.catName ?? c.catSlug);
    }
  }

  // Render markdown for all notes (Atom includes full HTML body)
  const feedNotes: FeedNote[] = await Promise.all(
    rows.map(async (r) => {
      const { html } = await renderMarkdown(r.content);
      return {
        slug: r.slug,
        title: r.title,
        description: r.description,
        html,
        publishedAt: r.publishedAt,
        updatedAt: r.updatedAt,
        categories: catByNoteId.has(r.noteId) ? [catByNoteId.get(r.noteId)!] : [],
      };
    }),
  );

  const xml = buildAtomFeed(lang, feedNotes);

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Build the full project**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -15
```

Expected: build succeeds. Both feed routes appear in the route list.

- [ ] **Step 4: Run the full test suite**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/routes/notes/[lang]/atom.xml/+server.ts
git commit -m "feat: add /notes/[lang]/atom.xml Atom 1.0 feed endpoint"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered |
|---|---|
| §5.1 `<title>` | Task 1 |
| §5.1 `<meta name="description">` | Task 1 |
| §5.1 `<meta name="robots" content="index, follow">` for published | Task 1 |
| §5.1 `<meta name="robots" content="noindex, nofollow">` for unlisted/draft | Task 1 |
| §5.1 `<link rel="canonical">` | Task 1 |
| §5.1 Open Graph (type, title, description, url, site_name, published_time, modified_time, tags) | Task 1 |
| §5.1 hreflang for current lang | Task 1 |
| §5.1 hreflang for sibling translations | Task 1 |
| §5.1 `hreflang="x-default"` pointing to English slug | Task 1 |
| §5.1 JSON-LD Article schema | Task 1 |
| §5.1 Feed discovery `<link rel="alternate">` for RSS + Atom | Task 1 |
| §5.2 RSS 2.0 at `/notes/[lang]/rss.xml` | Tasks 2–4 |
| §5.2 `Content-Type: application/rss+xml` | Task 4 |
| §5.2 Last 50 published notes, sorted by publishedAt desc | Task 4 |
| §5.2 RSS item: title, link, description, pubDate, guid, category | Tasks 2–3 |
| §5.3 Atom 1.0 at `/notes/[lang]/atom.xml` | Tasks 2–3 + 5 |
| §5.3 `Content-Type: application/atom+xml` | Task 5 |
| §5.3 `<content type="html">` with full rendered HTML | Tasks 2–3 + 5 |
| XML entities escaped in all text fields | Task 3 (`esc()` function) + Task 2 (tests) |

### Not in this plan (deferred)

- Dashboard note list + editor + auto-save → Plan 6
