# Notes Section — Design Spec
**Date:** 2026-05-15
**Status:** Draft — awaiting user approval

---

## Overview

A full notes system for ceza.ro: an Obsidian-style reading experience (sidebar folder tree + main panel + right TOC rail), a Tiptap WYSIWYG editor with raw markdown toggle, multi-language support with optional AI translation, media uploads, download blocks, auto-save, RSS + Atom feeds, and complete SEO.

This spec replaces the `post` table stub and implements the "Plan 2" placeholder left in the dashboard and public routes.

---

## 1. Data Model

### 1.1 Drop existing `post` table

The current `post` table (slug PK, single-lang, single-category text fields) is dropped and replaced by the normalized schema below. No data needs to be preserved — all current content is placeholder stubs.

### 1.2 New schema (Drizzle)

```
site_language
  code       text PK  ("en", "ro", …)
  name       text NOT NULL  ("English", "Romanian", …)
  enabled    boolean NOT NULL DEFAULT true
  position   integer NOT NULL DEFAULT 0

Seeds: { code: "en", name: "English", enabled: true, position: 0 }
       { code: "ro", name: "Romanian", enabled: true, position: 1 }
```

```
note
  id           serial PK
  highlighted  boolean NOT NULL DEFAULT false
  created_at   timestamp NOT NULL DEFAULT now()
  updated_at   timestamp NOT NULL DEFAULT now()
```

```
note_translation
  id                   serial PK
  note_id              → note.id (CASCADE DELETE)
  lang                 → site_language.code (RESTRICT on delete — deletion of a language with existing translations is blocked at the app layer before the DB is touched; see §11)
  slug                 text NOT NULL UNIQUE (globally unique across all langs)
  title                text NOT NULL DEFAULT 'Untitled Note'
  description          text          (SEO / card preview only — never shown in reader)
  content              text NOT NULL DEFAULT ''
  status               text NOT NULL DEFAULT 'draft'   — 'draft' | 'published' | 'unlisted'
  reading_time_minutes integer NOT NULL DEFAULT 0       (computed on every save: ceil(word_count / 200))
  published_at         timestamp     (set once on first publish, never reset)
  updated_at           timestamp NOT NULL DEFAULT now()
  UNIQUE(note_id, lang)
```

**Auto-slug rules:**
- Derived from title via: lowercase → strip diacritics → replace non-alphanumeric with `-` → deduplicate dashes → truncate to 80 chars.
- For "Untitled Note" title: `untitled-{cuid2}` (always unique, multiple untitled notes are fine). Requires the `@paralleldrive/cuid2` package.
- Slugs are per-translation, so `/notes/en/my-post` and `/notes/ro/articolul-meu` can refer to the same note.

```
category
  id        serial PK
  slug      text NOT NULL UNIQUE
  parent_id → category.id NULLABLE (one level of nesting: folder > subfolder)
  position  integer NOT NULL DEFAULT 0

category_translation
  id           serial PK
  category_id  → category.id (CASCADE DELETE)
  lang         → site_language.code
  name         text NOT NULL
  UNIQUE(category_id, lang)

tag
  id    serial PK
  slug  text NOT NULL UNIQUE

tag_translation
  id      serial PK
  tag_id  → tag.id (CASCADE DELETE)
  lang    → site_language.code
  name    text NOT NULL
  UNIQUE(tag_id, lang)

note_category
  note_id      → note.id (CASCADE DELETE)
  category_id  → category.id (CASCADE DELETE)
  position     integer NOT NULL DEFAULT 0   (0 = primary category, used for "suggested next read" and single-category card display)
  PRIMARY KEY (note_id, category_id)

note_tag
  note_id  → note.id (CASCADE DELETE)
  tag_id   → tag.id (CASCADE DELETE)
  PRIMARY KEY (note_id, tag_id)
```

Category/tag associations live on `note` (language-agnostic). Display names are resolved per-language via the `_translation` tables; if a translation is missing, the `slug` is used as fallback.

```
note_media
  id             serial PK
  note_id        → note.id (CASCADE DELETE)
  lang           → site_language.code NULLABLE (null = shared across all langs)
  url            text NOT NULL
  filename       text NOT NULL
  media_type     text NOT NULL   ("image", "video", "file")
  size_bytes     integer
  downloadable   boolean NOT NULL DEFAULT false
  download_label text            (shown on the download button; defaults to filename)
  created_at     timestamp NOT NULL DEFAULT now()
```

---

## 2. Route Structure

### Public

```
/notes                          → redirect to /notes/[default_lang] (first enabled site_language by position)
/notes/[lang]                   → index page (folder sidebar + main panel)
/notes/[lang]/[slug]            → single note (folder sidebar + content + TOC sidebar)
/notes/[lang]/rss.xml           → RSS 2.0 feed (published only)
/notes/[lang]/atom.xml          → Atom 1.0 feed (published only)
```

> **Routing note:** Feed endpoints use `.xml` suffix (`rss.xml`, `atom.xml`) rather than `feed.rss` / `feed.atom` to avoid SvelteKit ambiguity with the `[slug]` param route. In SvelteKit, named segments take priority over params, but dots in folder names can be fragile. `.xml` suffix routes are conventional and unambiguous.

### Dashboard

```
/dashboard/notes                → note list table
/dashboard/notes/new            → create note (redirects to /dashboard/notes/[id] on first auto-save)
/dashboard/notes/[id]           → edit note (Tiptap editor, all language tabs)
/dashboard/notes/preview        → POST endpoint: { content } → { html } (auth-gated)
/dashboard/settings/languages   → manage site_language table
```

---

## 3. Public Index Page (`/notes/[lang]`)

### 3.1 Layout

Three-column layout inside `<AppWindow title="Notes" icon="/icons/notes.svg">`:

```
┌──────────────────────────────────────────────────────────────────┐
│  [📝] Notes                                                  [✕] │
├──────────────┬───────────────────────────────────────────────────┤
│              │                                                   │
│  Left        │  Main panel                                       │
│  sidebar     │                                                   │
│  220px       │                                                   │
│              │                                                   │
└──────────────┴───────────────────────────────────────────────────┘
```

No right sidebar on the index. The main panel has the full remaining width to lay out cards.

**Left sidebar** (`220px`, fixed height, `overflow-y: auto`):
- Language switcher at the top: pill buttons for each enabled `site_language`. Active lang is highlighted. Clicking switches to `/notes/[other_lang]`.
- Sort control: a small segmented control — "Date" | "A–Z" | "Time". Persisted in URL as `?sort=date|alpha|time`, defaults to `date`.
- Folder tree below: one collapsible item per root category. Each item shows the category name + a small count badge. Clicking a category scrolls the main panel to that section. If category has subcategories (`parent_id`), they appear as nested items under the parent folder (one level deep only). Each subcategory also collapsible.
- Inside each category (when expanded): a compact list of note cards — title only + date in a tiny muted line. Clicking navigates to the note.
- Uncategorized notes appear in a special "Uncategorized" folder at the bottom of the list.
- Collapse state is stored in `$state` (not persisted — resets on page load).
- Background: `rgba(0, 0, 0, 0.04)`, right border `1px solid rgba(0, 0, 0, 0.08)`, font Lexend 13px.

**Main panel** (fills remaining width):

1. **Highlighted strip** — if any notes have `highlighted = true`, they appear above everything else in a row of wider cards (no folder grouping). Heading: "Highlighted". Cards show: title, category name(s), date, reading time, description (one-line truncated). This strip is hidden if no highlighted notes exist.

2. **Folder sections** — below the highlighted strip, notes are grouped by their category. Each group starts with a collapsible heading (`▸ Category Name  (N)`). When collapsed, the heading is all that shows. When expanded (default), notes appear as a grid of cards.

   **Card layout** (`repeat(auto-fill, minmax(260px, 1fr))`):
   - Title (Lexend, 600, 15px)
   - Category path (small muted breadcrumb: `Design / Typography`)
   - Tags (up to 3 pill badges, overflow hidden with `+N more`)
   - Date (muted, 12px)
   - Reading time (`· 4 min read`, muted, 12px)
   - Description (2-line clamp, 13px, `rgba(0,0,0,0.55)`)
   - Card background: `rgba(255,255,255,0.7)`, `border-radius: 10px`, subtle shadow, hover lifts slightly.

3. Notes with multiple categories appear under their **primary category only** (the `note_category` row with `position = 0`) to avoid duplicate cards. The category breadcrumb on the card still shows all assigned categories.

**Server load** (`/notes/[lang]/+page.server.ts`): queries all `note_translation` with `status = 'published'` for the given `lang` (unlisted notes are excluded from the index — they are only accessible via direct URL), joined with `note` (highlighted), `note_category` → `category` → `category_translation` (name for `lang`), and `note_tag` → `tag` → `tag_translation`. Applies sort from `?sort` param.

**Query params handled by the index page:**
- `?sort=date|alpha|time` — sort order. Default: `date`.
- `?category=<slug>` — when navigating from a note's category breadcrumb, the main panel auto-scrolls to that category section and expands it. Handled client-side via `scrollIntoView` on mount.
- `?tag=<slug>` — when navigating from a note's tag badge, the main panel filters cards to only show notes with that tag. A dismissible filter chip appears above the content: `Filtered by tag: {name}  ×`. Clearing it removes `?tag` from the URL. Filter is applied client-side on the already-loaded data.

Returns structured data: highlighted notes array + category tree with notes nested inside.

### 3.2 Mobile (`< 768px`)

Left sidebar collapses. A folder/tree icon in the AppWindow title bar opens it as a slide-in overlay (full-height, `280px` wide, semi-transparent backdrop, tap-outside to close). The main panel becomes full-width. Sort control moves into the overlay sidebar. The highlighted strip and folder sections stack vertically at full width. Cards switch from grid to single-column.

---

## 4. Single Note View (`/notes/[lang]/[slug]`)

### 4.1 Layout

Three-column layout inside `<AppWindow>`:

```
┌──────────────────────────────────────────────────────────────────────┐
│  [📝] {Note title}                                               [✕] │
├──────────────┬──────────────────────────────────┬────────────────────┤
│              │                                  │                    │
│  Left        │  Note content                    │  Right sidebar     │
│  sidebar     │  max-width: 680px                │  220px             │
│  220px       │  centered in its column          │                    │
│              │                                  │                    │
└──────────────┴──────────────────────────────────┴────────────────────┘
```

**Left sidebar** — same folder tree as the index, same language switcher, same sort control. Current note's category is auto-expanded, current note is highlighted (bold or accent color) in its folder. This is purely a navigation sidebar. The language switcher at the top links to the same note in the other language (if a translation exists; if not, the other-lang button is greyed out and links to `/notes/[lang]`).

**Center content panel**:
- `max-width: 680px`, `margin: 0 auto`, `padding: 48px 24px`.
- **Metadata header** (above the title):
  - Category path breadcrumb: `Design / Typography` (links to the index scrolled to that category — via query param `?category=slug`)
  - Tags: pill badges (link to `?tag=slug` on the index)
- **Title** (`font-size: 28px`, `font-weight: 600`, Lexend or Funnel Display for h1 — matching the placeholder article style)
- **Meta line**: `{date} · {reading_time} min read · {LANG badge}`
- **Language toggle button** — if a translation exists in the other language(s), show a small language flag/code button: clicking navigates to `/notes/[other_lang]/[other_slug]`. If no translation exists for that lang, button is hidden.
- **Horizontal rule** (subtle, `rgba(0,0,0,0.08)`)
- **Note body**: rendered HTML from the markdown pipeline (see §8). Same typographic scale as the placeholder article.
- **Bottom nav**: `← Back to Notes` (links to `/notes/[lang]`). No prev/next (too much query complexity; omitted per YAGNI).

**Right sidebar** (`220px`, sticky top, scrolls independently):
- **Table of Contents**: auto-generated from `<h2>` and `<h3>` headings in the rendered content. Extracted server-side during the remark pipeline run via a custom visitor plugin that collects `{ id, depth, text }` before `rehype-stringify` — no extra dependency needed. The server load function returns `{ html, toc }` together. Renders as a nested list: h2 at top level, h3 indented. Each item is an anchor link to the heading's `id`. Active heading highlighted on scroll (via `IntersectionObserver`).
- **Quick actions** below TOC:
  - `↑ Back to top` button (scrolls the content panel to top)
  - `← Back to Notes` link
- **Suggested next read** — one card (title + date + reading time) for the next published note in the same primary category (lowest `position` in `note_category` for this note), sorted by `published_at` descending. If none, omitted. Queried server-side.
- Right sidebar background: same `rgba(0,0,0,0.04)` as left, left border `1px solid rgba(0,0,0,0.08)`.

**AppWindow title**: set to the note's title (passed as `title` prop to `<AppWindow>`).

**Public visibility rules:**
- `published` — appears in index, in feeds, in suggested next read, fully indexed by search engines.
- `unlisted` — accessible via direct URL (`/notes/[lang]/[slug]`) but not shown in the index, not in feeds, not in suggested next read. `<meta name="robots" content="noindex, nofollow" />`. The left sidebar on the note page does not show unlisted notes in the folder tree.
- `draft` — only accessible from the dashboard. Any direct URL returns a 404 to unauthenticated users (server load checks `status !== 'draft' || locals.user`).

### 4.2 Mobile (`< 768px`)

Both sidebars collapse. Left sidebar: hidden by default, accessible via a hamburger/folder icon in the AppWindow title bar. Right sidebar: TOC moves to a collapsible accordion directly above the note body (collapsed by default, "Table of Contents ▸" toggle). Quick actions appear at the bottom of the content. Language toggle button stays near the title. Back to top button is a floating pill in the bottom-right corner.

---

## 5. SEO & Feeds

### 5.1 `<svelte:head>` on single note

```html
<title>{title} — ceza.ro</title>
<meta name="description" content="{description}" />
<meta name="robots" content="index, follow" />   <!-- published only; unlisted/draft: noindex -->
<link rel="canonical" href="https://ceza.ro/notes/{lang}/{slug}" />

<!-- Open Graph -->
<meta property="og:type" content="article" />
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{description}" />
<meta property="og:url" content="https://ceza.ro/notes/{lang}/{slug}" />
<meta property="og:site_name" content="ceza.ro" />
<meta property="article:published_time" content="{published_at.toISOString()}" />
<meta property="article:modified_time" content="{updated_at.toISOString()}" />
<meta property="article:tag" content="{tag}" />   <!-- one per tag -->

<!-- hreflang (bilingual notes) -->
<link rel="alternate" hreflang="{lang}" href="https://ceza.ro/notes/{lang}/{slug}" />
<link rel="alternate" hreflang="{other_lang}" href="https://ceza.ro/notes/{other_lang}/{other_slug}" />
<link rel="alternate" hreflang="x-default" href="https://ceza.ro/notes/en/{en_slug}" />

<!-- JSON-LD -->
<script type="application/ld+json">{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "{title}",
  "description": "{description}",
  "datePublished": "{published_at}",
  "dateModified": "{updated_at}",
  "author": { "@type": "Person", "name": "Cezar Gabriel", "url": "https://ceza.ro" },
  "inLanguage": "{lang}"
}</script>

<!-- Feed discovery -->
<link rel="alternate" type="application/rss+xml" title="ceza.ro notes ({lang})"
      href="https://ceza.ro/notes/{lang}/rss.xml" />
<link rel="alternate" type="application/atom+xml" title="ceza.ro notes ({lang})"
      href="https://ceza.ro/notes/{lang}/atom.xml" />
```

For `unlisted` and `draft` notes: `<meta name="robots" content="noindex, nofollow" />`. No OG or JSON-LD.

### 5.2 RSS 2.0 (`/notes/[lang]/rss.xml`)

SvelteKit `+server.ts` returning `Content-Type: application/rss+xml`. Includes all `published` notes for the given lang, sorted by `published_at` descending, last 50 entries. Each item: `<title>`, `<link>`, `<description>` (from `description` field), `<pubDate>`, `<guid>`, `<category>` (per category).

### 5.3 Atom 1.0 (`/notes/[lang]/atom.xml`)

Same endpoint pattern (`+server.ts`, `Content-Type: application/atom+xml`), same content set, but Atom 1.0 XML format. Includes `<content type="html">` with the rendered HTML body (full content in the feed, not just description).

---

## 6. Dashboard: Note List (`/dashboard/notes`)

A table with columns: Title, Language(s), Categories, Status badge (`draft` / `published` / `unlisted`), Date, Reading Time, Highlighted toggle, Actions (Edit / Delete).

Each row represents one `note`. The "Language(s)" column shows badges for each existing translation (`EN`, `RO`, etc.) — greyed out if no translation exists for that lang.

Filters above the table: Status (All / Draft / Published / Unlisted), Language, Category, text search on title. All client-side `$state` driven.

Delete is a `<form method="POST" action="?/delete">` with `note_id`. `use:enhance` adds a confirmation dialog.

**Delete cascade:** The `?/delete` server action deletes the `note` row (DB cascade handles all child rows), then calls `deleteFromR2` for every `note_media.url` associated with that note. R2 cleanup runs in parallel (`Promise.all`). If any R2 deletion fails it is logged but does not block the DB delete — orphaned R2 files are acceptable over leaving the DB in an inconsistent state.

"New note" button in `DashSectionHeader` navigates to `/dashboard/notes/new`.

---

## 7. Dashboard: Note Editor (`/dashboard/notes/[id]`)

### 7.1 Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│ ← Back        [EN] [RO] [+]          [Draft ▾] [Save]  [⋯ Options] │  toolbar (52px)
├──────────────┬──────────────────────────────────────────────────────┤
│              │                                                      │
│  Metadata    │  Editor                                              │
│  panel       │                                                      │
│  280px       │                                                      │
│              │                                                      │
└──────────────┴──────────────────────────────────────────────────────┘
```

**Toolbar**:
- `← Back` → `/dashboard/notes`
- Language tabs: one per enabled `site_language`. Active tab = currently editing translation. Clicking a tab switches to that translation's content and slug (metadata panel updates too). A `+` tab adds a new translation for a language that doesn't have one yet.
- Status dropdown: `Draft` | `Published` | `Unlisted`. Changing to Published sets `published_at` (once only).
- `Save` button — manual save. Also shows `Auto-saved {N}s ago` indicator next to it.
- `⋯ Options` — dropdown: Delete note, Copy link (if published/unlisted).

**Metadata panel** (`280px`, scrollable):
- Slug (text input, auto-generated from title, editable. Shows full URL preview: `ceza.ro/notes/en/my-slug`. Validated for uniqueness on blur via a `?/checkSlug` action — returns 409 if taken by a different note.)
- Title (text input — editing this regenerates slug if slug hasn't been manually edited yet)
- Description (textarea, 3 lines — SEO only, labelled "SEO description")
- Highlighted toggle (styled checkbox)
- Date (date-time picker, defaults to now)
- Categories (multi-select with search; shows `name` for active lang. Can create new category inline — opens a minimal form: slug + names for each enabled lang.)
- Tags (tag input: type + Enter to add, click to remove; shows `name` for active lang. Can create new tag inline, same pattern.)
- **AI Translation** section (only visible when on a language tab that has no content yet, or via `⋯ Options → Translate from...`):
  - Source language selector (defaults to the other available translation)
  - `Translate with Claude` button — disabled if `ANTHROPIC_API_KEY` is not set in env (shows tooltip: "Set ANTHROPIC_API_KEY in .env to enable")
  - Fires a server action `?/aiTranslate` → sends content to Claude API → fills the Tiptap editor with the translated markdown (parsed via `tiptap-markdown`) → user reviews and saves.

**Editor panel** (fills remaining width):
- **Mode toggle** (top-right of editor panel): `Visual | Raw`
- **Visual mode** (Tiptap):
  - Toolbar: Bold, Italic, Strikethrough | H1, H2, H3 | Blockquote, Code, Code block | Ordered list, Bullet list, Task list | Link, Image, Upload, Download block | Table | Horizontal rule | Undo, Redo
  - Content area: `font-family: Lexend`, `font-size: 15px`, `line-height: 1.75`, matching the public reader style. Code blocks use `lowlight` (highlight.js) with the same theme as the public view.
  - Renders in-place: bold is visually bold, headings are visually larger, etc.
- **Raw mode** (CodeMirror 6):
  - Plain markdown text editor, `font-family: monospace`, `font-size: 14px`, `line-height: 1.6`.
  - Syntax highlighting for markdown via CodeMirror's built-in markdown mode.
  - Tab key inserts 2 spaces.
  - Switching back to Visual mode parses the raw markdown back into Tiptap state via `tiptap-markdown`.

### 7.2 Tiptap Extensions

| Extension | Package |
|---|---|
| StarterKit (doc, paragraph, bold, italic, strike, heading, hr, blockquote, bullet list, ordered list, code, code block, history) | `@tiptap/starter-kit` |
| Task list + item | `@tiptap/extension-task-list`, `@tiptap/extension-task-item` |
| Table + row + header + cell | `@tiptap/extension-table` etc. |
| Link (autolink + click to open) | `@tiptap/extension-link` |
| Image | `@tiptap/extension-image` |
| Code block with syntax highlighting | `@tiptap/extension-code-block-lowlight` + `lowlight` |
| Typography (smart quotes, dashes, ellipses) | `@tiptap/extension-typography` |
| Character count | `@tiptap/extension-character-count` (reading time display in editor) |
| Markdown serializer/parser | `tiptap-markdown` |
| Custom: DownloadBlock | in-repo extension (see §9) |

### 7.3 Auto-save

- Tiptap `onUpdate` fires on every content change. Debounced at 3 seconds.
- Auto-save sends `?/autosave` action: `{ note_id?, translation_id?, lang, title, content, status }`.
  - If `note_id` is null (new note): creates `note` row and `note_translation` row with `slug = untitled-{cuid2}`, returns `{ note_id, translation_id, slug }`.
  - If rows exist: updates `content`, `updated_at`, recalculates `reading_time_minutes`.
  - Uses `fetch` + `use:enhance`-style progressive POST (not a full form submit).
- On first auto-save of a new note: `replaceState` updates the URL from `/dashboard/notes/new` to `/dashboard/notes/{note_id}` so a refresh returns to the same draft.
- The toolbar shows `Auto-saved just now` → fades to `Auto-saved 2m ago` using a relative timestamp updated every 30s.
- Auto-save does **not** change status. A draft stays draft until the user manually sets it to Published via the toolbar dropdown.

---

## 8. Media & Downloads

### 8.1 Inline media upload (in editor)

Clicking the Upload button in the Tiptap toolbar:
1. Opens a file picker (`accept="image/*,video/*"`).
2. Client requests a presigned PUT URL from `POST /dashboard/notes/media/presign` with `{ filename, content_type, note_id, downloadable: false }`.
3. Server validates auth, generates presigned URL, inserts a `note_media` row with a pending marker, returns `{ presigned_url, public_url, media_id }`.
4. Client uploads directly to R2.
5. Client inserts the image/video node into Tiptap at cursor position using `public_url`.
6. Client PATCHes `/dashboard/notes/media/{media_id}/confirm` to mark the row as confirmed.

The markdown representation of an inline image is standard: `![alt](url)`.

### 8.2 Download block (custom Tiptap extension)

A "Download" node in the Tiptap editor renders as a styled block in the editor:

```
┌─────────────────────────────────────────────────┐
│ ⬇  file.pdf                         Download   │
└─────────────────────────────────────────────────┘
```

Fields on the node: `url`, `filename`, `label` (defaults to filename).

In the toolbar, clicking the Download button opens a mini popover: drag-drop / click-to-browse file upload + label input. Upload flow is identical to inline media but with `downloadable: true` and `download_label` set.

Markdown representation (HTML block — Tiptap and the public renderer both handle this):
```html
<download url="https://r2.ceza.ro/..." filename="file.pdf" label="Download PDF" />
```

The public renderer's rehype pipeline includes a `rehype-download-block` plugin (custom, in-repo) that transforms `<download>` elements into the styled public component:

```html
<a class="download-block" href="{url}" download="{filename}">
  <svg>…</svg>
  <span class="label">{label}</span>
  <span class="filename">{filename}</span>
</a>
```

Styled to match the site's visual language (glass card, same border-radius as note cards).

---

## 9. Markdown Rendering Pipeline (public)

Same `unified` + `remark` + `rehype` pipeline used for both the public note view and the dashboard preview endpoint.

| Plugin | Role |
|---|---|
| `remark-parse` | CommonMark base |
| `remark-gfm` | Tables, strikethrough, task lists |
| `remark-smartypants` (via `@silvenon/remark-smartypants`) | Smart quotes, dashes, ellipses |
| `remark-rehype` | remark → rehype bridge (`allowDangerousHtml: true` for the `<download>` blocks) |
| `rehype-raw` | Parse HTML nodes in the rehype tree (needed for `<download>` pass-through) |
| `rehype-slug` | Adds `id` to headings (for TOC anchors) |
| `rehype-autolink-headings` | Adds `§` anchor links to headings |
| `rehype-highlight` (highlight.js) | Code block syntax highlighting |
| Custom `rehype-download-block` | Transforms `<download>` nodes to styled anchor HTML |
| `rehype-external-links` | Adds `target="_blank" rel="noopener noreferrer"` to external links |
| `rehype-sanitize` | Last-in-chain sanitization. Allow-list includes: `download` tag + its attributes, standard HTML, `class` on `code`/`span` (for highlight.js), `id` on headings |
| `rehype-stringify` | Final HTML string output |

**Syntax highlighting theme**: highlight.js `github` theme (light, matches the site's glass aesthetic). The CSS for the theme is imported globally in `app.html` or the layout.

**TOC extraction**: a separate pass of the same remark pipeline with a headings collector plugin (`rehype-slug` + a visitor that collects `{ id, depth, text }` nodes). Returns `{ html, toc: Array<{ id, depth, text }> }`. Both the public server load and the preview endpoint return this shape.

**Preview endpoint** (`POST /dashboard/notes/preview`):
- Auth-gated (`locals.user` check → 401 if not authenticated).
- Accepts `{ content: string }` JSON.
- Runs the pipeline, returns `{ html: string, toc: Array<{id, depth, text}> }`.
- Called from the dashboard editor on a 400ms debounce when in Visual mode (for character count + TOC updates).

---

## 10. AI Translation

**Environment variable**: `ANTHROPIC_API_KEY` (optional). If unset, the AI translate button is disabled.

**Server action `?/aiTranslate`** on `/dashboard/notes/[id]/+page.server.ts`:
- Receives `{ source_lang, target_lang, content }`.
- Constructs a prompt:
  ```
  You are a professional translator. Translate the following Markdown document from {source_lang} to {target_lang}.
  Preserve all Markdown formatting exactly — headings, bold, code blocks, links, image syntax, and custom <download> tags.
  Do not translate code content inside backtick code blocks.
  Return only the translated Markdown, with no explanation.

  ---
  {content}
  ```
- Calls the Anthropic Claude API (`claude-3-5-haiku-latest` for speed; model configurable via `ANTHROPIC_MODEL` env var).
- Streams the response. The action returns the translated markdown.
- The client fills the Tiptap editor with the result. The user reviews before saving — AI translation is never auto-saved.
- Errors (API key invalid, rate limit) are returned as form errors and shown inline.

---

## 11. Language Management (`/dashboard/settings/languages`)

A simple table of `site_language` rows: Code, Name, Enabled toggle, Position (drag to reorder). "Add language" form: code + name. Deleting a language with existing translations is blocked (returns a 409 with an error message listing affected notes).

The sidebar's language switcher and the editor's language tabs are both driven from the `site_language` table (loaded in root `+layout.server.ts` and passed via `data.languages`).

**Dashboard sidebar update:** The existing dashboard sidebar nav (defined in §4 of the dashboard design spec) gains a new **Settings** section at the bottom (above the logout button) with one item: `⚙ Languages → /dashboard/settings/languages`. This requires updating `DashboardSidebar.svelte` and the sidebar nav items array.

---

## 12. Files Changed / Created

### New files (public)
- `src/routes/notes/[lang]/+page.server.ts` — rewritten (replaces stub)
- `src/routes/notes/[lang]/+page.svelte` — rewritten (Obsidian-style layout)
- `src/routes/notes/[lang]/[slug]/+page.server.ts` — rewritten (replaces 501)
- `src/routes/notes/[lang]/[slug]/+page.svelte` — rewritten (three-column reader)
- `src/routes/notes/[lang]/rss.xml/+server.ts` — new
- `src/routes/notes/[lang]/atom.xml/+server.ts` — new
- `src/lib/components/notes/NoteCard.svelte` — new
- `src/lib/components/notes/FolderTree.svelte` — new (left sidebar folder tree)
- `src/lib/components/notes/TocSidebar.svelte` — new (right sidebar TOC)
- `src/lib/components/notes/LanguageToggle.svelte` — new
- `src/lib/server/markdown.ts` — new (unified pipeline, TOC extractor)
- `src/lib/server/slugify.ts` — new (slug generation utility)

### New files (dashboard)
- `src/routes/dashboard/notes/+page.server.ts` — new
- `src/routes/dashboard/notes/+page.svelte` — rewritten (note list table)
- `src/routes/dashboard/notes/new/+page.server.ts` — new
- `src/routes/dashboard/notes/new/+page.svelte` — new (redirects to [id] on first autosave)
- `src/routes/dashboard/notes/[id]/+page.server.ts` — new
- `src/routes/dashboard/notes/[id]/+page.svelte` — new (Tiptap editor)
- `src/routes/dashboard/notes/preview/+server.ts` — new
- `src/routes/dashboard/notes/media/presign/+server.ts` — new
- `src/routes/dashboard/notes/media/[media_id]/confirm/+server.ts` — new
- `src/routes/dashboard/settings/languages/+page.server.ts` — new
- `src/routes/dashboard/settings/languages/+page.svelte` — new
- `src/lib/components/notes/editor/TiptapEditor.svelte` — new
- `src/lib/components/notes/editor/EditorToolbar.svelte` — new
- `src/lib/extensions/DownloadBlock.ts` — new (custom Tiptap extension)
- `src/lib/server/ai-translate.ts` — new (Claude API wrapper)

### Modified files
- `src/lib/server/db/schema.ts` — replace `post` table with the new normalized schema
- `src/routes/notes/+page.server.js` — unchanged (redirect still valid)
- `src/routes/dashboard/notes/+page.svelte` — rewritten
- `src/lib/components/dashboard/DashboardSidebar.svelte` — add Settings section with Languages nav item
- `drizzle.config.ts` — unchanged
- `.env.example` — add `ANTHROPIC_API_KEY=`, `ANTHROPIC_MODEL=claude-3-5-haiku-latest`

### New Drizzle migration
- `migrations/000N_notes_normalized.sql` — generated via `pnpm db:generate` (N = next sequential migration number), applied via `pnpm db:push`

---

## 13. Open Questions (resolved)

| Question | Decision |
|---|---|
| Multiple untitled notes | Allowed — slug = `untitled-{cuid2}`, unique per creation. Requires `@paralleldrive/cuid2`. |
| Slug uniqueness scope | Global (across all languages) |
| Category on index: note in multiple categories | Card appears under first category only |
| Prev/next post navigation | Omitted (YAGNI) |
| Thumbnails | None — removed from schema |
| AI translation: auto-save | Never — user reviews before saving |
| AI model | `claude-3-5-haiku-latest` (configurable via env) |
| Code highlighting theme | highlight.js `github` (light) |
| Feed content | RSS (`/rss.xml`): description only. Atom (`/atom.xml`): full HTML body. |
