# Notes — Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the dashboard note management system: a filterable note list table and a full Tiptap WYSIWYG editor with language tabs, status control, metadata panel, auto-save, and a preview endpoint.

**Architecture:** The note list replaces the existing stub at `/dashboard/notes`. The editor lives at `/dashboard/notes/[id]` (edit) and `/dashboard/notes/new` (create — editor shows empty state; first auto-save creates the row and `replaceState` patches the URL). Auto-save is a debounced `fetch` to a `?/autosave` form action. Tiptap runs browser-only inside `onMount` to avoid SSR issues.

**Tech Stack:** Tiptap (starter-kit + extensions), `tiptap-markdown`, Drizzle ORM, SvelteKit form actions + `fetch`, `use:enhance`.

**Deferred (not in this plan):** CodeMirror raw mode toggle, media upload toolbar button + R2 presign, AI translation action. Each is a self-contained follow-up.

**Prerequisites:** Plans 1–5 executed (schema, slugify, renderMarkdown all in place).

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `src/routes/dashboard/notes/+page.server.ts` | **Create** | Note list load + `?/delete` action |
| `src/routes/dashboard/notes/+page.svelte` | **Rewrite** | Filterable note list table |
| `src/routes/dashboard/notes/new/+page.svelte` | **Create** | Empty editor (no server load needed) |
| `src/routes/dashboard/notes/[id]/+page.server.ts` | **Create** | Editor load + `?/autosave` + `?/checkSlug` + `?/updateStatus` + `?/delete` |
| `src/routes/dashboard/notes/[id]/+page.svelte` | **Create** | Editor page: toolbar + metadata panel + editor |
| `src/routes/dashboard/notes/preview/+server.ts` | **Create** | POST `{content}` → `{html, toc}` (auth-gated) |
| `src/lib/components/notes/editor/TiptapEditor.svelte` | **Create** | Tiptap WYSIWYG editor component |

---

### Task 1: Install Tiptap packages

**Files:**
- Modify: `package.json` (via pnpm)

- [ ] **Step 1: Install Tiptap runtime packages**

```bash
cd /home/cezar/ceza.ro-site
pnpm add @tiptap/core @tiptap/starter-kit @tiptap/extension-task-list @tiptap/extension-task-item @tiptap/extension-table @tiptap/extension-table-row @tiptap/extension-table-header @tiptap/extension-table-cell @tiptap/extension-link @tiptap/extension-image @tiptap/extension-code-block-lowlight @tiptap/extension-typography @tiptap/extension-character-count tiptap-markdown lowlight
```

Expected: packages install without errors.

- [ ] **Step 2: Verify the build still passes**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -10
```

Expected: build succeeds. No missing module errors.

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: install Tiptap packages"
```

---

### Task 2: Note list server load and delete action

**Files:**
- Create: `src/routes/dashboard/notes/+page.server.ts`

- [ ] **Step 1: Create the file**

```typescript
// src/routes/dashboard/notes/+page.server.ts
import { fail } from '@sveltejs/kit';
import { eq, inArray } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { note, noteTranslation, siteLanguage } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
  // All notes with their translations (one row per translation)
  const rows = await db
    .select({
      noteId: note.id,
      highlighted: note.highlighted,
      createdAt: note.createdAt,
      lang: noteTranslation.lang,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      status: noteTranslation.status,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
    })
    .from(note)
    .leftJoin(noteTranslation, eq(noteTranslation.noteId, note.id))
    .orderBy(note.createdAt);

  // Group rows by noteId so the table shows one row per note with lang badges
  const noteMap = new Map<
    number,
    {
      noteId: number;
      highlighted: boolean;
      createdAt: Date;
      translations: Array<{
        lang: string;
        slug: string;
        title: string;
        status: string;
        readingTimeMinutes: number;
        publishedAt: Date | null;
      }>;
    }
  >();

  for (const row of rows) {
    if (!noteMap.has(row.noteId)) {
      noteMap.set(row.noteId, {
        noteId: row.noteId,
        highlighted: row.highlighted,
        createdAt: row.createdAt,
        translations: [],
      });
    }
    if (row.lang) {
      noteMap.get(row.noteId)!.translations.push({
        lang: row.lang,
        slug: row.slug!,
        title: row.title!,
        status: row.status!,
        readingTimeMinutes: row.readingTimeMinutes!,
        publishedAt: row.publishedAt ?? null,
      });
    }
  }

  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  return {
    notes: Array.from(noteMap.values()),
    languages,
  };
};

export const actions: Actions = {
  delete: async ({ request }) => {
    const data = await request.formData();
    const noteId = Number(data.get('note_id'));
    if (!Number.isInteger(noteId) || noteId <= 0) {
      return fail(400, { error: 'Invalid note ID' });
    }
    // Cascade in DB handles translations, categories, tags, media rows.
    // R2 cleanup for media is a follow-up (see deferred section).
    await db.delete(note).where(eq(note.id, noteId));
    return { success: true };
  },
};
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/dashboard/notes/+page.server.ts
git commit -m "feat: add dashboard notes list server load + delete action"
```

---

### Task 3: Note list page UI

**Files:**
- Rewrite: `src/routes/dashboard/notes/+page.svelte`

Client-side filters (status, lang, search) drive `$derived` — no round-trips.

- [ ] **Step 1: Rewrite the file**

```svelte
<!-- src/routes/dashboard/notes/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let statusFilter = $state<'all' | 'draft' | 'published' | 'unlisted'>('all');
  let langFilter = $state('all');
  let searchQuery = $state('');

  let filteredNotes = $derived(
    data.notes.filter((n) => {
      // Language filter: note must have at least one translation in the selected lang
      if (langFilter !== 'all' && !n.translations.some((t) => t.lang === langFilter)) return false;
      // Status filter: any translation matches
      if (statusFilter !== 'all' && !n.translations.some((t) => t.status === statusFilter)) return false;
      // Search: any translation title contains the query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!n.translations.some((t) => t.title.toLowerCase().includes(q))) return false;
      }
      return true;
    }),
  );

  // The "display title" for a note: prefer current lang filter, else first translation
  function displayTitle(translations: typeof data.notes[0]['translations']): string {
    if (langFilter !== 'all') {
      const t = translations.find((t) => t.lang === langFilter);
      if (t) return t.title;
    }
    return translations[0]?.title ?? '(untitled)';
  }

  function primaryStatus(translations: typeof data.notes[0]['translations']): string {
    if (langFilter !== 'all') {
      return translations.find((t) => t.lang === langFilter)?.status ?? '—';
    }
    // If multiple, prefer published > unlisted > draft
    if (translations.some((t) => t.status === 'published')) return 'published';
    if (translations.some((t) => t.status === 'unlisted')) return 'unlisted';
    return 'draft';
  }

  const statusColors: Record<string, string> = {
    published: '#16a34a',
    unlisted: '#d97706',
    draft: '#6b7280',
    '—': '#6b7280',
  };

  let deletingId = $state<number | null>(null);
</script>

<svelte:head><title>Notes — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Notes" actionLabel="New note" actionHref="/dashboard/notes/new" />

<!-- Filters -->
<div class="filters">
  <input
    class="filter-search"
    type="search"
    placeholder="Search notes…"
    bind:value={searchQuery}
    aria-label="Search notes"
  />
  <select class="filter-select" bind:value={statusFilter} aria-label="Filter by status">
    <option value="all">All statuses</option>
    <option value="draft">Draft</option>
    <option value="published">Published</option>
    <option value="unlisted">Unlisted</option>
  </select>
  <select class="filter-select" bind:value={langFilter} aria-label="Filter by language">
    <option value="all">All languages</option>
    {#each data.languages as lang (lang.code)}
      <option value={lang.code}>{lang.name}</option>
    {/each}
  </select>
</div>

<!-- Table -->
{#if filteredNotes.length === 0}
  <p class="empty">No notes match the current filters.</p>
{:else}
  <table class="notes-table">
    <thead>
      <tr>
        <th>Title</th>
        <th>Languages</th>
        <th>Status</th>
        <th>Date</th>
        <th>Read</th>
        <th></th>
      </tr>
    </thead>
    <tbody>
      {#each filteredNotes as n (n.noteId)}
        <tr class:row--highlighted={n.highlighted}>
          <td>
            <a class="note-link" href="/dashboard/notes/{n.noteId}">
              {displayTitle(n.translations)}
            </a>
          </td>
          <td>
            <div class="lang-badges">
              {#each data.languages as lang (lang.code)}
                {@const has = n.translations.some((t) => t.lang === lang.code)}
                <span class="lang-badge" class:lang-badge--missing={!has}>
                  {lang.code.toUpperCase()}
                </span>
              {/each}
            </div>
          </td>
          <td>
            <span class="status-badge" style="color: {statusColors[primaryStatus(n.translations)]}">
              {primaryStatus(n.translations)}
            </span>
          </td>
          <td class="muted">
            {n.translations[0]?.publishedAt
              ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(
                  new Date(n.translations[0].publishedAt),
                )
              : '—'}
          </td>
          <td class="muted">
            {n.translations[0]?.readingTimeMinutes
              ? `${n.translations[0].readingTimeMinutes} min`
              : '—'}
          </td>
          <td>
            <div class="row-actions">
              <a class="btn-sm" href="/dashboard/notes/{n.noteId}">Edit</a>
              <form
                method="POST"
                action="?/delete"
                use:enhance={({ cancel }) => {
                  if (!confirm('Delete this note and all its translations?')) cancel();
                  deletingId = n.noteId;
                  return async ({ update }) => {
                    deletingId = null;
                    update();
                  };
                }}
              >
                <input type="hidden" name="note_id" value={n.noteId} />
                <button
                  class="btn-sm btn-sm--danger"
                  type="submit"
                  disabled={deletingId === n.noteId}
                >
                  {deletingId === n.noteId ? '…' : 'Delete'}
                </button>
              </form>
            </div>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
{/if}

<style>
  .filters {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
    flex-wrap: wrap;
  }
  .filter-search {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    padding: 6px 10px;
    flex: 1;
    min-width: 160px;
    background: rgba(255,255,255,0.8);
  }
  .filter-select {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    padding: 6px 10px;
    background: rgba(255,255,255,0.8);
  }
  .empty {
    font-family: Lexend, sans-serif;
    font-size: 14px;
    color: rgba(0,0,0,0.4);
    margin-top: 32px;
  }
  .notes-table {
    width: 100%;
    border-collapse: collapse;
    font-family: Lexend, sans-serif;
    font-size: 13px;
  }
  .notes-table th {
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: rgba(0,0,0,0.4);
    padding: 6px 12px;
    border-bottom: 1px solid rgba(0,0,0,0.1);
  }
  .notes-table td {
    padding: 10px 12px;
    border-bottom: 1px solid rgba(0,0,0,0.06);
    vertical-align: middle;
  }
  .row--highlighted td:first-child { border-left: 3px solid #000; }
  .note-link {
    color: #111;
    text-decoration: none;
    font-weight: 500;
  }
  .note-link:hover { text-decoration: underline; }
  .lang-badges { display: flex; gap: 4px; }
  .lang-badge {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.05em;
    background: #000;
    color: #fff;
    border-radius: 3px;
    padding: 1px 5px;
  }
  .lang-badge--missing { background: rgba(0,0,0,0.12); color: rgba(0,0,0,0.35); }
  .status-badge { font-size: 12px; font-weight: 500; }
  .muted { color: rgba(0,0,0,0.45); }
  .row-actions { display: flex; gap: 6px; align-items: center; }
  .btn-sm {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 5px;
    background: rgba(0,0,0,0.07);
    color: #111;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: background 0.1s;
  }
  .btn-sm:hover { background: rgba(0,0,0,0.13); }
  .btn-sm--danger { color: #b91c1c; }
  .btn-sm--danger:hover { background: #fee2e2; }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/dashboard/notes/+page.svelte
git commit -m "feat: replace dashboard notes stub with filterable table"
```

---

### Task 4: `TiptapEditor.svelte` component

**Files:**
- Create: `src/lib/components/notes/editor/TiptapEditor.svelte`

Tiptap is browser-only. The component uses `onMount` to create the editor and `onDestroy` to clean up. It exposes `getMarkdown()` and `setMarkdown(md)` methods via `$bindable` or a returned instance — here we use a simple `bind:this` pattern so the parent can call methods.

- [ ] **Step 1: Create the component**

```svelte
<!-- src/lib/components/notes/editor/TiptapEditor.svelte -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { Editor } from '@tiptap/core';

  let {
    initialContent = '',
    onUpdate,
  }: {
    initialContent?: string;
    onUpdate?: (markdown: string) => void;
  } = $props();

  let editorEl: HTMLDivElement;
  let editor: Editor | null = null;

  // Expose methods via $state so parent can bind to this component and call them
  export function getMarkdown(): string {
    if (!editor) return '';
    // @ts-expect-error tiptap-markdown adds .storage.markdown
    return editor.storage.markdown.getMarkdown();
  }

  export function setMarkdown(md: string): void {
    if (!editor) return;
    // @ts-expect-error tiptap-markdown adds .commands.setContent
    editor.commands.setContent(md);
  }

  onMount(async () => {
    // Dynamic imports — Tiptap must not run on the server
    const { Editor } = await import('@tiptap/core');
    const { default: StarterKit } = await import('@tiptap/starter-kit');
    const { default: TaskList } = await import('@tiptap/extension-task-list');
    const { default: TaskItem } = await import('@tiptap/extension-task-item');
    const { default: Table } = await import('@tiptap/extension-table');
    const { default: TableRow } = await import('@tiptap/extension-table-row');
    const { default: TableHeader } = await import('@tiptap/extension-table-header');
    const { default: TableCell } = await import('@tiptap/extension-table-cell');
    const { default: Link } = await import('@tiptap/extension-link');
    const { default: Image } = await import('@tiptap/extension-image');
    const { default: CodeBlockLowlight } = await import('@tiptap/extension-code-block-lowlight');
    const { default: Typography } = await import('@tiptap/extension-typography');
    const { default: CharacterCount } = await import('@tiptap/extension-character-count');
    const { Markdown } = await import('tiptap-markdown');
    const { common, createLowlight } = await import('lowlight');

    const lowlight = createLowlight(common);

    editor = new Editor({
      element: editorEl,
      extensions: [
        StarterKit.configure({ codeBlock: false }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Table.configure({ resizable: false }),
        TableRow,
        TableHeader,
        TableCell,
        Link.configure({ openOnClick: false }),
        Image,
        CodeBlockLowlight.configure({ lowlight }),
        Typography,
        CharacterCount,
        Markdown.configure({ transformPastedText: true }),
      ],
      content: initialContent,
      editorProps: {
        attributes: {
          class: 'tiptap-content',
          spellcheck: 'true',
        },
      },
      onUpdate: ({ editor: e }) => {
        if (onUpdate) {
          // @ts-expect-error tiptap-markdown adds storage.markdown
          onUpdate(e.storage.markdown.getMarkdown());
        }
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });
</script>

<div class="tiptap-wrap">
  <div bind:this={editorEl} class="tiptap-editor"></div>
</div>

<style>
  .tiptap-wrap {
    flex: 1;
    overflow-y: auto;
    padding: 32px 40px;
    background: rgba(255, 255, 255, 0.6);
  }
  :global(.tiptap-content) {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    line-height: 1.75;
    color: #111;
    min-height: 400px;
    outline: none;
  }
  :global(.tiptap-content h1) { font-size: 26px; font-weight: 600; margin: 1.5em 0 0.5em; }
  :global(.tiptap-content h2) { font-size: 20px; font-weight: 600; margin: 1.5em 0 0.5em; }
  :global(.tiptap-content h3) { font-size: 17px; font-weight: 600; margin: 1.2em 0 0.4em; }
  :global(.tiptap-content p) { margin-bottom: 0.9em; }
  :global(.tiptap-content ul, .tiptap-content ol) { padding-left: 1.4em; margin-bottom: 0.9em; }
  :global(.tiptap-content code) {
    font-size: 0.87em;
    background: rgba(0,0,0,0.06);
    border-radius: 3px;
    padding: 2px 5px;
  }
  :global(.tiptap-content pre) {
    background: #f6f8fa;
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    margin-bottom: 1.2em;
  }
  :global(.tiptap-content pre code) { background: none; padding: 0; font-size: 14px; }
  :global(.tiptap-content blockquote) {
    border-left: 3px solid rgba(0,0,0,0.15);
    padding-left: 1em;
    color: rgba(0,0,0,0.55);
    margin: 1.2em 0;
  }
  :global(.tiptap-content table) {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 1.2em;
    font-size: 14px;
  }
  :global(.tiptap-content th, .tiptap-content td) {
    border: 1px solid rgba(0,0,0,0.15);
    padding: 6px 12px;
  }
  :global(.tiptap-content th) { background: rgba(0,0,0,0.04); font-weight: 600; }
  /* ProseMirror placeholder */
  :global(.tiptap-content p.is-editor-empty:first-child::before) {
    content: 'Start writing…';
    color: rgba(0,0,0,0.25);
    pointer-events: none;
    float: left;
    height: 0;
  }
</style>
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors (the `@ts-expect-error` comments suppress the dynamic-import typing gaps).

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/notes/editor/TiptapEditor.svelte
git commit -m "feat: add TiptapEditor Svelte component (browser-only, onMount)"
```

---

### Task 5: Editor server load and actions

**Files:**
- Create: `src/routes/dashboard/notes/[id]/+page.server.ts`

Handles: load existing note, `?/autosave`, `?/checkSlug`, `?/updateStatus`, `?/delete`.

- [ ] **Step 1: Create the file**

```typescript
// src/routes/dashboard/notes/[id]/+page.server.ts
import { error, fail } from '@sveltejs/kit';
import { eq, and, ne } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import {
  note,
  noteTranslation,
  siteLanguage,
  category,
  categoryTranslation,
  noteCategory,
  tag,
  tagTranslation,
  noteTag,
} from '$lib/server/db/schema';
import { slugify, generateUntitledSlug, computeReadingTime } from '$lib/server/slugify';

export const load: PageServerLoad = async ({ params }) => {
  const noteId = Number(params.id);
  if (!Number.isInteger(noteId) || noteId <= 0) throw error(404, 'Note not found');

  const [noteRow] = await db
    .select({ id: note.id, highlighted: note.highlighted, createdAt: note.createdAt })
    .from(note)
    .where(eq(note.id, noteId));

  if (!noteRow) throw error(404, 'Note not found');

  const translations = await db
    .select({
      id: noteTranslation.id,
      lang: noteTranslation.lang,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      status: noteTranslation.status,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
    })
    .from(noteTranslation)
    .where(eq(noteTranslation.noteId, noteId));

  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  // Categories assigned to this note
  const assignedCategories = await db
    .select({
      catId: category.id,
      catSlug: category.slug,
      position: noteCategory.position,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .where(eq(noteCategory.noteId, noteId));

  // All categories for the multi-select (with default lang name)
  const allCategories = await db
    .select({
      id: category.id,
      slug: category.slug,
      parentId: category.parentId,
      name: categoryTranslation.name,
    })
    .from(category)
    .leftJoin(
      categoryTranslation,
      and(
        eq(categoryTranslation.categoryId, category.id),
        eq(categoryTranslation.lang, languages[0]?.code ?? 'en'),
      ),
    )
    .orderBy(category.position);

  // Tags assigned to this note
  const assignedTagIds = (
    await db.select({ tagId: noteTag.tagId }).from(noteTag).where(eq(noteTag.noteId, noteId))
  ).map((r) => r.tagId);

  // All tags for the tag input
  const allTags = await db
    .select({
      id: tag.id,
      slug: tag.slug,
      name: tagTranslation.name,
    })
    .from(tag)
    .leftJoin(
      tagTranslation,
      and(
        eq(tagTranslation.tagId, tag.id),
        eq(tagTranslation.lang, languages[0]?.code ?? 'en'),
      ),
    );

  return {
    note: noteRow,
    translations,
    languages,
    assignedCategories: assignedCategories.map((c) => ({ id: c.catId, slug: c.catSlug, position: c.position })),
    allCategories: allCategories.map((c) => ({
      id: c.id,
      slug: c.slug,
      parentId: c.parentId ?? null,
      name: c.name ?? c.slug,
    })),
    assignedTagIds,
    allTags: allTags.map((t) => ({ id: t.id, slug: t.slug, name: t.name ?? t.slug })),
  };
};

export const actions: Actions = {
  /**
   * Auto-save: create or update a note+translation.
   * Returns { note_id, translation_id, slug } on creation.
   */
  autosave: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const lang = String(data.get('lang') ?? '');
    const title = String(data.get('title') ?? 'Untitled Note');
    const content = String(data.get('content') ?? '');
    const description = data.get('description') ? String(data.get('description')) : null;
    const highlighted = data.get('highlighted') === 'true';

    if (!lang) return fail(400, { error: 'lang required' });

    const readingTimeMinutes = computeReadingTime(content);

    // Check if translation exists
    const [existing] = await db
      .select({ id: noteTranslation.id, slug: noteTranslation.slug, publishedAt: noteTranslation.publishedAt })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.noteId, noteId), eq(noteTranslation.lang, lang)));

    if (existing) {
      await db
        .update(noteTranslation)
        .set({
          title,
          content,
          description,
          readingTimeMinutes,
          updatedAt: new Date(),
        })
        .where(eq(noteTranslation.id, existing.id));

      await db.update(note).set({ highlighted, updatedAt: new Date() }).where(eq(note.id, noteId));

      return { note_id: noteId, translation_id: existing.id, slug: existing.slug };
    } else {
      // New translation
      const slug =
        title && title !== 'Untitled Note' ? slugify(title) : generateUntitledSlug();

      const [newTranslation] = await db
        .insert(noteTranslation)
        .values({
          noteId,
          lang,
          slug,
          title,
          content,
          description,
          status: 'draft',
          readingTimeMinutes,
        })
        .returning({ id: noteTranslation.id, slug: noteTranslation.slug });

      await db.update(note).set({ highlighted, updatedAt: new Date() }).where(eq(note.id, noteId));

      return { note_id: noteId, translation_id: newTranslation.id, slug: newTranslation.slug };
    }
  },

  /**
   * Check if a slug is available for this note.
   * Returns { available: true } or fail(409).
   */
  checkSlug: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const slug = String(data.get('slug') ?? '');
    const lang = String(data.get('lang') ?? '');

    const [conflict] = await db
      .select({ id: noteTranslation.id })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.slug, slug), ne(noteTranslation.noteId, noteId)));

    if (conflict) return fail(409, { error: 'Slug already in use' });
    return { available: true };
  },

  /**
   * Update note status (draft/published/unlisted).
   * Sets publishedAt once on first publish.
   */
  updateStatus: async ({ params, request }) => {
    const noteId = Number(params.id);
    const data = await request.formData();
    const lang = String(data.get('lang') ?? '');
    const status = String(data.get('status') ?? '');

    if (!['draft', 'published', 'unlisted'].includes(status)) {
      return fail(400, { error: 'Invalid status' });
    }

    const [existing] = await db
      .select({ id: noteTranslation.id, publishedAt: noteTranslation.publishedAt })
      .from(noteTranslation)
      .where(and(eq(noteTranslation.noteId, noteId), eq(noteTranslation.lang, lang)));

    if (!existing) return fail(404, { error: 'Translation not found' });

    const publishedAt =
      status === 'published' && !existing.publishedAt ? new Date() : existing.publishedAt;

    await db
      .update(noteTranslation)
      .set({ status, publishedAt, updatedAt: new Date() })
      .where(eq(noteTranslation.id, existing.id));

    return { success: true };
  },

  /**
   * Delete this note (DB cascade handles all child rows).
   */
  delete: async ({ params }) => {
    const noteId = Number(params.id);
    if (!Number.isInteger(noteId) || noteId <= 0) return fail(400, { error: 'Invalid ID' });
    await db.delete(note).where(eq(note.id, noteId));
    // Redirect handled client-side after action returns success
    return { success: true };
  },
};
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/dashboard/notes/[id]/+page.server.ts
git commit -m "feat: add editor server load + autosave + checkSlug + updateStatus + delete actions"
```

---

### Task 6: New note route

**Files:**
- Create: `src/routes/dashboard/notes/new/+page.server.ts`
- Create: `src/routes/dashboard/notes/new/+page.svelte`

`/dashboard/notes/new` creates a bare `note` row on load and immediately redirects to the editor. This means the editor always has a real `noteId` from the start — no "new" state to manage in the editor.

- [ ] **Step 1: Create the server load**

```typescript
// src/routes/dashboard/notes/new/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { note } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
  // Create a bare note row; translations are created by auto-save
  const [newNote] = await db.insert(note).values({}).returning({ id: note.id });
  throw redirect(302, `/dashboard/notes/${newNote.id}`);
};
```

- [ ] **Step 2: Create a placeholder page (never rendered — redirect fires first)**

```svelte
<!-- src/routes/dashboard/notes/new/+page.svelte -->
<script lang="ts"></script>
```

- [ ] **Step 3: Commit**

```bash
git add src/routes/dashboard/notes/new/+page.server.ts src/routes/dashboard/notes/new/+page.svelte
git commit -m "feat: /dashboard/notes/new creates bare note row and redirects to editor"
```

---

### Task 7: Editor page

**Files:**
- Create: `src/routes/dashboard/notes/[id]/+page.svelte`

Toolbar (← Back · language tabs · status dropdown · Save · auto-save indicator) + 280px metadata panel + editor fills remaining width.

- [ ] **Step 1: Create the file**

```svelte
<!-- src/routes/dashboard/notes/[id]/+page.svelte -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import TiptapEditor from '$lib/components/notes/editor/TiptapEditor.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // Active language tab
  let activeLang = $state(data.languages[0]?.code ?? 'en');

  // Derived: translation for the active lang (may be undefined if not yet created)
  let activeTranslation = $derived(
    data.translations.find((t) => t.lang === activeLang) ?? null,
  );

  // Metadata fields (bound to inputs)
  let title = $state(activeTranslation?.title ?? '');
  let description = $state(activeTranslation?.description ?? '');
  let slug = $state(activeTranslation?.slug ?? '');
  let status = $state(activeTranslation?.status ?? 'draft');
  let highlighted = $state(data.note.highlighted);
  let slugManuallyEdited = $state(false);
  let slugConflict = $state(false);

  // When language tab changes, update metadata fields
  $effect(() => {
    const t = data.translations.find((tr) => tr.lang === activeLang) ?? null;
    title = t?.title ?? '';
    description = t?.description ?? '';
    slug = t?.slug ?? '';
    status = t?.status ?? 'draft';
    slugManuallyEdited = false;
    slugConflict = false;
  });

  // Auto-save state
  let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let lastSavedAt: Date | null = $state(null);
  let autoSaveLabel = $derived(
    lastSavedAt
      ? `Auto-saved ${Math.round((Date.now() - lastSavedAt.getTime()) / 1000)}s ago`
      : '',
  );

  let editorRef: TiptapEditor | null = $state(null);

  function scheduleAutoSave(markdownContent: string) {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => doAutoSave(markdownContent), 3000);
  }

  async function doAutoSave(markdownContent: string) {
    const body = new FormData();
    body.set('lang', activeLang);
    body.set('title', title);
    body.set('content', markdownContent);
    body.set('description', description);
    body.set('highlighted', String(highlighted));

    const res = await fetch(`?/autosave`, { method: 'POST', body });
    if (res.ok) {
      lastSavedAt = new Date();
    }
  }

  async function handleSave() {
    if (!editorRef) return;
    const md = editorRef.getMarkdown();
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    await doAutoSave(md);
  }

  async function handleStatusChange(newStatus: string) {
    status = newStatus;
    const body = new FormData();
    body.set('lang', activeLang);
    body.set('status', newStatus);
    await fetch(`?/updateStatus`, { method: 'POST', body });
  }

  async function checkSlugAvailability() {
    if (!slug) return;
    const body = new FormData();
    body.set('slug', slug);
    body.set('lang', activeLang);
    const res = await fetch(`?/checkSlug`, { method: 'POST', body });
    slugConflict = res.status === 409;
  }

  async function handleDelete() {
    if (!confirm('Delete this note and all its translations? This cannot be undone.')) return;
    const body = new FormData();
    await fetch(`?/delete`, { method: 'POST', body });
    goto('/dashboard/notes');
  }
</script>

<svelte:head>
  <title>{title || 'New Note'} — Editor — ceza.ro</title>
</svelte:head>

<div class="editor-shell">
  <!-- TOOLBAR -->
  <header class="toolbar">
    <a class="back-btn" href="/dashboard/notes">← Back</a>

    <div class="lang-tabs">
      {#each data.languages as lang (lang.code)}
        <button
          class="lang-tab"
          class:lang-tab--active={activeLang === lang.code}
          onclick={() => (activeLang = lang.code)}
        >
          {lang.code.toUpperCase()}
          {#if !data.translations.some((t) => t.lang === lang.code)}
            <span class="lang-tab__new">+</span>
          {/if}
        </button>
      {/each}
    </div>

    <div class="toolbar-right">
      {#if lastSavedAt}
        <span class="save-indicator">{autoSaveLabel}</span>
      {/if}

      <select
        class="status-select"
        value={status}
        onchange={(e) => handleStatusChange((e.target as HTMLSelectElement).value)}
        aria-label="Note status"
      >
        <option value="draft">Draft</option>
        <option value="published">Published</option>
        <option value="unlisted">Unlisted</option>
      </select>

      <button class="save-btn" onclick={handleSave}>Save</button>

      <button class="danger-btn" onclick={handleDelete} title="Delete note">🗑</button>
    </div>
  </header>

  <!-- BODY: metadata panel + editor -->
  <div class="editor-body">
    <!-- METADATA PANEL -->
    <aside class="metadata-panel">
      <label class="field-label" for="field-title">Title</label>
      <input
        id="field-title"
        class="field-input"
        type="text"
        bind:value={title}
        placeholder="Note title"
        oninput={() => {
          if (!slugManuallyEdited && editorRef) {
            // Auto-regenerate slug from title (via slugify on blur of title)
          }
        }}
      />

      <label class="field-label" for="field-slug">Slug</label>
      <input
        id="field-slug"
        class="field-input"
        class:field-input--error={slugConflict}
        type="text"
        bind:value={slug}
        placeholder="url-slug"
        oninput={() => (slugManuallyEdited = true)}
        onblur={checkSlugAvailability}
      />
      {#if slugConflict}
        <p class="field-error">Slug already in use by another note.</p>
      {/if}
      <p class="field-hint">ceza.ro/notes/{activeLang}/{slug || '…'}</p>

      <label class="field-label" for="field-desc">SEO description</label>
      <textarea
        id="field-desc"
        class="field-textarea"
        bind:value={description}
        placeholder="Short description for search engines"
        rows="3"
      ></textarea>

      <label class="field-label checkbox-label">
        <input type="checkbox" bind:checked={highlighted} />
        Highlighted
      </label>
    </aside>

    <!-- EDITOR PANEL -->
    <div class="editor-panel">
      <TiptapEditor
        bind:this={editorRef}
        initialContent={activeTranslation?.content ?? ''}
        onUpdate={scheduleAutoSave}
      />
    </div>
  </div>
</div>

<style>
  .editor-shell {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    font-family: Lexend, sans-serif;
  }

  /* Toolbar */
  .toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    height: 52px;
    border-bottom: 1px solid rgba(0,0,0,0.1);
    background: rgba(255,255,255,0.7);
    flex-shrink: 0;
  }
  .back-btn {
    font-size: 13px;
    color: rgba(0,0,0,0.55);
    text-decoration: none;
    white-space: nowrap;
  }
  .back-btn:hover { color: #000; }
  .lang-tabs { display: flex; gap: 4px; }
  .lang-tab {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid rgba(0,0,0,0.12);
    background: none;
    cursor: pointer;
    color: rgba(0,0,0,0.5);
    transition: background 0.1s;
  }
  .lang-tab:hover { background: rgba(0,0,0,0.06); }
  .lang-tab--active { background: #000; color: #fff; border-color: #000; }
  .lang-tab__new { font-size: 10px; opacity: 0.6; margin-left: 2px; }
  .toolbar-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
  .save-indicator { font-size: 12px; color: rgba(0,0,0,0.4); white-space: nowrap; }
  .status-select {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    padding: 5px 8px;
    background: rgba(255,255,255,0.8);
  }
  .save-btn {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    font-weight: 600;
    padding: 6px 16px;
    background: #000;
    color: #fff;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: opacity 0.1s;
  }
  .save-btn:hover { opacity: 0.8; }
  .danger-btn {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: rgba(0,0,0,0.4);
    padding: 4px 6px;
    border-radius: 4px;
    transition: background 0.1s;
  }
  .danger-btn:hover { background: #fee2e2; color: #b91c1c; }

  /* Body */
  .editor-body {
    display: grid;
    grid-template-columns: 280px 1fr;
    flex: 1;
    overflow: hidden;
  }

  /* Metadata panel */
  .metadata-panel {
    border-right: 1px solid rgba(0,0,0,0.1);
    overflow-y: auto;
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: rgba(255,255,255,0.5);
  }
  .field-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: rgba(0,0,0,0.4);
    margin-top: 12px;
    display: block;
  }
  .field-label:first-child { margin-top: 0; }
  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    font-size: 13px;
    color: #111;
    margin-top: 16px;
    text-transform: none;
    letter-spacing: 0;
  }
  .field-input, .field-textarea {
    width: 100%;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    padding: 7px 10px;
    background: rgba(255,255,255,0.8);
    box-sizing: border-box;
    margin-top: 4px;
    resize: vertical;
  }
  .field-input--error { border-color: #dc2626; }
  .field-error { font-size: 11px; color: #dc2626; margin: 2px 0 0; }
  .field-hint { font-size: 11px; color: rgba(0,0,0,0.35); margin: 2px 0 0; word-break: break-all; }

  /* Editor panel */
  .editor-panel {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
</style>
```

- [ ] **Step 2: Type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/dashboard/notes/[id]/+page.svelte
git commit -m "feat: implement dashboard note editor page (toolbar + metadata + Tiptap)"
```

---

### Task 8: Preview endpoint

**Files:**
- Create: `src/routes/dashboard/notes/preview/+server.ts`

Auth-gated POST that runs the markdown pipeline and returns `{ html, toc }`. Used by the editor for a live preview panel (future) and the Atom feed generation uses `renderMarkdown` directly — this endpoint is for the dashboard only.

- [ ] **Step 1: Create the endpoint**

```typescript
// src/routes/dashboard/notes/preview/+server.ts
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { renderMarkdown } from '$lib/server/markdown';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) throw error(401, 'Unauthorized');

  const body = await request.json().catch(() => null);
  if (!body || typeof body.content !== 'string') {
    throw error(400, 'content string required');
  }

  const { html, toc } = await renderMarkdown(body.content as string);
  return json({ html, toc });
};
```

- [ ] **Step 2: Verify type-check**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | grep -E "error" | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Run the full test suite**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: all tests pass (slugify + notes-queries + feed tests from Plans 1–5).

- [ ] **Step 4: Build the full project**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -15
```

Expected: build succeeds. All routes compile.

- [ ] **Step 5: Commit**

```bash
git add src/routes/dashboard/notes/preview/+server.ts
git commit -m "feat: add /dashboard/notes/preview auth-gated POST preview endpoint"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered |
|---|---|
| §6 Note list table at `/dashboard/notes` | Tasks 2 + 3 |
| §6 Columns: Title, Languages (badges), Status badge, Date, Reading Time, Actions | Task 3 |
| §6 Filters: Status, Language, text search (client-side) | Task 3 |
| §6 Delete with cascade | Task 2 (`?/delete`), Task 3 (`confirm` dialog via `enhance`) |
| §6 "New note" button navigates to `/dashboard/notes/new` | Task 3 (DashSectionHeader) |
| §7.1 Toolbar: ← Back, language tabs, status dropdown, Save, Delete | Task 7 |
| §7.1 Language tab shows `+` when translation doesn't exist yet | Task 7 |
| §7.1 Auto-save indicator (`Auto-saved Ns ago`) | Task 7 |
| §7.1 Metadata panel: slug + URL preview + conflict check | Task 7 + Task 5 (`?/checkSlug`) |
| §7.1 Metadata panel: title, description, highlighted | Task 7 |
| §7.2 Tiptap extensions: StarterKit, TaskList, Table, Link, Image, CodeBlockLowlight, Typography, CharacterCount, Markdown | Task 4 (TiptapEditor) |
| §7.3 Auto-save: `onUpdate` debounced 3s → `?/autosave` | Task 7 |
| §7.3 Auto-save: creates note_translation on first save for that lang | Task 5 (`?/autosave`) |
| §7.3 Auto-save does NOT change status | Task 5 (`?/autosave` — status field absent) |
| §7.3 Status change sets `publishedAt` once on first publish | Task 5 (`?/updateStatus`) |
| §2 `/dashboard/notes/preview` POST endpoint, auth-gated | Task 8 |
| §2 `/dashboard/notes/new` creates note and redirects to editor | Task 6 |

### Explicitly deferred (not in this plan)

- **CodeMirror raw mode toggle** — Requires `@codemirror/view`, `@codemirror/state`, `@codemirror/lang-markdown`. Add a `mode: 'visual' | 'raw'` toggle in the toolbar; when `raw`, swap TiptapEditor for a CodeMirror instance. Round-trip via `tiptap-markdown`.
- **Media upload + R2 presign** — `POST /dashboard/notes/media/presign` + `PATCH /dashboard/notes/media/[id]/confirm`. Add Upload button to Tiptap toolbar.
- **Download block Tiptap extension** — Custom `NodeView` in `src/lib/extensions/DownloadBlock.ts`. Serializes to `<download url="…" filename="…" label="…" />`.
- **AI translation** — `?/aiTranslate` action, Anthropic SDK, translate button in metadata panel.
- **R2 cleanup on note delete** — Load `note_media` rows before deleting the `note` row, call `deleteFromR2` in `Promise.all`.
- **Categories/tags inline create in metadata panel** — Multi-select with search + inline form for new category/tag.
