# Notes — Public Route Server Loads Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the three public server-side data loads (`/notes`, `/notes/[lang]`, `/notes/[lang]/[slug]`) and the pure data-shaping utilities that power them.

**Architecture:** A pure-function module `notes-queries.ts` handles sort + category-grouping logic (unit-testable without a DB). The three `+page.server.ts` files handle Drizzle queries and call those pure functions. The single-note load calls `renderMarkdown` from Plan 2. No UI is produced by this plan — just the `load()` return values that page components will consume in Plan 4.

**Tech Stack:** Drizzle ORM, postgres-js, drizzle-orm (`eq`, `and`, `ne`, `inArray`, `desc`, `asc`), Vitest (already set up from Plan 1).

**Prerequisites:** Plan 1 must be executed (schema tables exist, `pnpm test` works, `src/lib/server/db` exports `db`). Plan 2 must be executed (`renderMarkdown` exists at `src/lib/server/markdown.ts`).

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `src/routes/notes/+page.server.js` | **Delete** | Old hardcoded redirect |
| `src/routes/notes/+page.server.ts` | **Create** | DB-driven redirect to first enabled language |
| `src/lib/server/notes-queries.ts` | **Create** | Pure `sortNotes` + `groupByPrimaryCategory` + shared types |
| `src/lib/server/notes-queries.test.ts` | **Create** | Vitest tests for both pure functions |
| `src/routes/notes/[lang]/+page.server.ts` | **Rewrite** | Full index DB query — returns `{ highlighted, groups, lang, sort, languages }` |
| `src/routes/notes/[lang]/[slug]/+page.server.ts` | **Rewrite** | Single note DB query + markdown render — returns full note data |

---

### Task 1: Replace hardcoded redirect with DB-driven redirect

**Files:**
- Delete: `src/routes/notes/+page.server.js`
- Create: `src/routes/notes/+page.server.ts`

The existing file always redirects to `/notes/en/` regardless of which language is actually first in the DB. This task makes it query the `site_language` table.

- [ ] **Step 1: Delete the old JS file**

```bash
rm /home/cezar/ceza.ro-site/src/routes/notes/+page.server.js
```

- [ ] **Step 2: Create the new TS file**

```typescript
// src/routes/notes/+page.server.ts
import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { siteLanguage } from '$lib/server/db/schema';

export const load: PageServerLoad = async () => {
  const [first] = await db
    .select({ code: siteLanguage.code })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position)
    .limit(1);

  throw redirect(307, `/notes/${first?.code ?? 'en'}`);
};
```

- [ ] **Step 3: Verify the build passes**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -20
```

Expected: build succeeds. No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add src/routes/notes/+page.server.ts
git rm src/routes/notes/+page.server.js
git commit -m "feat: DB-driven redirect on /notes to first enabled language"
```

---

### Task 2: Write failing tests for pure data-shaping functions

**Files:**
- Create: `src/lib/server/notes-queries.test.ts`

These tests cover the two pure functions that will live in `notes-queries.ts`. No DB required.

- [ ] **Step 1: Create the test file**

```typescript
// src/lib/server/notes-queries.test.ts
import { describe, it, expect } from 'vitest';
import { sortNotes, groupByPrimaryCategory, type NoteCard } from './notes-queries.js';

/** Factory that builds a NoteCard with sensible defaults. */
const makeNote = (overrides: Partial<NoteCard> = {}): NoteCard => ({
  noteId: 1,
  slug: 'test-note',
  title: 'Test Note',
  description: null,
  readingTimeMinutes: 5,
  publishedAt: new Date('2024-01-01'),
  highlighted: false,
  primaryCategory: null,
  tags: [],
  ...overrides,
});

const cat = (id: number, name: string) => ({
  id,
  slug: name.toLowerCase(),
  name,
  parentId: null,
  parentSlug: null,
  parentName: null,
});

// ── sortNotes ─────────────────────────────────────────────────────────────────

describe('sortNotes', () => {
  it('sorts by date descending (newest first)', () => {
    const notes = [
      makeNote({ noteId: 1, publishedAt: new Date('2024-01-01') }),
      makeNote({ noteId: 2, publishedAt: new Date('2024-06-01') }),
    ];
    const result = sortNotes(notes, 'date');
    expect(result[0].noteId).toBe(2);
    expect(result[1].noteId).toBe(1);
  });

  it('sorts alphabetically by title (A→Z)', () => {
    const notes = [
      makeNote({ noteId: 1, title: 'Zebra' }),
      makeNote({ noteId: 2, title: 'Apple' }),
    ];
    const result = sortNotes(notes, 'alpha');
    expect(result[0].title).toBe('Apple');
    expect(result[1].title).toBe('Zebra');
  });

  it('sorts by reading time ascending (shortest first)', () => {
    const notes = [
      makeNote({ noteId: 1, readingTimeMinutes: 10 }),
      makeNote({ noteId: 2, readingTimeMinutes: 2 }),
    ];
    const result = sortNotes(notes, 'time');
    expect(result[0].noteId).toBe(2);
    expect(result[1].noteId).toBe(1);
  });

  it('does not mutate the original array', () => {
    const notes = [
      makeNote({ noteId: 1, title: 'Zebra' }),
      makeNote({ noteId: 2, title: 'Apple' }),
    ];
    sortNotes(notes, 'alpha');
    expect(notes[0].title).toBe('Zebra'); // unchanged
  });

  it('handles notes with null publishedAt (treats as epoch 0, sorts to end)', () => {
    const notes = [
      makeNote({ noteId: 1, publishedAt: null }),
      makeNote({ noteId: 2, publishedAt: new Date('2024-06-01') }),
    ];
    const result = sortNotes(notes, 'date');
    expect(result[0].noteId).toBe(2);
    expect(result[1].noteId).toBe(1);
  });
});

// ── groupByPrimaryCategory ────────────────────────────────────────────────────

describe('groupByPrimaryCategory', () => {
  it('groups notes with the same primary category together', () => {
    const design = cat(1, 'Design');
    const notes = [
      makeNote({ noteId: 1, primaryCategory: design }),
      makeNote({ noteId: 2, primaryCategory: design }),
    ];
    const groups = groupByPrimaryCategory(notes);
    expect(groups).toHaveLength(1);
    expect(groups[0].categorySlug).toBe('design');
    expect(groups[0].notes).toHaveLength(2);
  });

  it('creates separate groups for different categories', () => {
    const notes = [
      makeNote({ noteId: 1, primaryCategory: cat(1, 'Design') }),
      makeNote({ noteId: 2, primaryCategory: cat(2, 'Code') }),
    ];
    const groups = groupByPrimaryCategory(notes);
    expect(groups).toHaveLength(2);
  });

  it('puts uncategorized notes in the last group', () => {
    const notes = [
      makeNote({ noteId: 1, primaryCategory: null }),
      makeNote({ noteId: 2, primaryCategory: cat(1, 'Design') }),
    ];
    const groups = groupByPrimaryCategory(notes);
    expect(groups[groups.length - 1].categoryId).toBeNull();
  });

  it('labels the uncategorized group "Uncategorized"', () => {
    const notes = [makeNote({ noteId: 1, primaryCategory: null })];
    const groups = groupByPrimaryCategory(notes);
    expect(groups[0].categoryName).toBe('Uncategorized');
  });

  it('returns an empty array for an empty note list', () => {
    expect(groupByPrimaryCategory([])).toEqual([]);
  });

  it('sorts categorized groups alphabetically by categoryName', () => {
    const notes = [
      makeNote({ noteId: 1, primaryCategory: cat(1, 'Zebra') }),
      makeNote({ noteId: 2, primaryCategory: cat(2, 'Apple') }),
    ];
    const groups = groupByPrimaryCategory(notes);
    expect(groups[0].categoryName).toBe('Apple');
    expect(groups[1].categoryName).toBe('Zebra');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **FAIL** — `Cannot find module './notes-queries.js'`. All 11 tests failing.

---

### Task 3: Implement `notes-queries.ts`

**Files:**
- Create: `src/lib/server/notes-queries.ts`

- [ ] **Step 1: Write the implementation**

```typescript
// src/lib/server/notes-queries.ts

export type NoteCard = {
  noteId: number;
  slug: string;
  title: string;
  description: string | null;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  highlighted: boolean;
  primaryCategory: {
    id: number;
    slug: string;
    name: string;
    parentId: number | null;
    parentSlug: string | null;
    parentName: string | null;
  } | null;
  tags: Array<{ id: number; slug: string; name: string }>;
};

export type CategoryGroup = {
  categoryId: number | null;
  categorySlug: string | null;
  categoryName: string;
  parentId: number | null;
  parentSlug: string | null;
  parentName: string | null;
  notes: NoteCard[];
};

/**
 * Sort a list of NoteCards by the given strategy.
 * Returns a new array — does not mutate the input.
 */
export function sortNotes(notes: NoteCard[], sort: 'date' | 'alpha' | 'time'): NoteCard[] {
  const sorted = [...notes];
  if (sort === 'alpha') {
    return sorted.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sort === 'time') {
    return sorted.sort((a, b) => a.readingTimeMinutes - b.readingTimeMinutes);
  }
  // 'date': newest first (null publishedAt treated as epoch 0 → sorts to end)
  return sorted.sort((a, b) => {
    const da = a.publishedAt?.getTime() ?? 0;
    const db = b.publishedAt?.getTime() ?? 0;
    return db - da;
  });
}

/**
 * Group notes by their primary category (the one with position=0 in note_category).
 * Notes with no primary category are placed in an "Uncategorized" group at the end.
 * Categorized groups are sorted alphabetically by categoryName.
 */
export function groupByPrimaryCategory(notes: NoteCard[]): CategoryGroup[] {
  const groups = new Map<number | null, CategoryGroup>();

  for (const note of notes) {
    const cat = note.primaryCategory;
    const key = cat?.id ?? null;

    if (!groups.has(key)) {
      groups.set(key, {
        categoryId: cat?.id ?? null,
        categorySlug: cat?.slug ?? null,
        categoryName: cat?.name ?? 'Uncategorized',
        parentId: cat?.parentId ?? null,
        parentSlug: cat?.parentSlug ?? null,
        parentName: cat?.parentName ?? null,
        notes: [],
      });
    }
    groups.get(key)!.notes.push(note);
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (a.categoryId === null) return 1;   // uncategorized always last
    if (b.categoryId === null) return -1;
    return a.categoryName.localeCompare(b.categoryName);
  });
}
```

- [ ] **Step 2: Run the tests**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **11 tests pass, 0 failures.** (Plan 1 slugify tests continue to pass too.)

- [ ] **Step 3: Commit**

```bash
git add src/lib/server/notes-queries.ts src/lib/server/notes-queries.test.ts
git commit -m "feat: add notes-queries — sortNotes + groupByPrimaryCategory with tests"
```

---

### Task 4: Implement the index page server load

**Files:**
- Rewrite: `src/routes/notes/[lang]/+page.server.ts`

This is the most complex load. It runs 4 DB queries (translations, primary categories, parent category names, tags), merges them in JS, then calls `sortNotes` + `groupByPrimaryCategory`.

- [ ] **Step 1: Rewrite the file**

```typescript
// src/routes/notes/[lang]/+page.server.ts
import { error } from '@sveltejs/kit';
import { eq, and, inArray } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import {
  note,
  noteTranslation,
  siteLanguage,
  category,
  categoryTranslation,
  tag,
  tagTranslation,
  noteCategory,
  noteTag,
} from '$lib/server/db/schema';
import { sortNotes, groupByPrimaryCategory, type NoteCard } from '$lib/server/notes-queries';

export const load: PageServerLoad = async ({ params, url }) => {
  const lang = params.lang;
  const sort = (url.searchParams.get('sort') ?? 'date') as 'date' | 'alpha' | 'time';

  // Validate lang
  const [langRow] = await db
    .select({ code: siteLanguage.code })
    .from(siteLanguage)
    .where(and(eq(siteLanguage.code, lang), eq(siteLanguage.enabled, true)));

  if (!langRow) throw error(404, 'Language not found');

  // 1. All published translations for this lang
  const translations = await db
    .select({
      noteId: noteTranslation.noteId,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
      highlighted: note.highlighted,
    })
    .from(noteTranslation)
    .innerJoin(note, eq(noteTranslation.noteId, note.id))
    .where(and(eq(noteTranslation.lang, lang), eq(noteTranslation.status, 'published')));

  if (translations.length === 0) {
    const languages = await db
      .select({ code: siteLanguage.code, name: siteLanguage.name })
      .from(siteLanguage)
      .where(eq(siteLanguage.enabled, true))
      .orderBy(siteLanguage.position);
    return { highlighted: [], groups: [], lang, sort, languages };
  }

  const noteIds = translations.map((t) => t.noteId);

  // 2. Primary categories (position = 0) for these notes
  const primaryCatRows = await db
    .select({
      noteId: noteCategory.noteId,
      catId: category.id,
      catSlug: category.slug,
      catParentId: category.parentId,
      catName: categoryTranslation.name,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .leftJoin(
      categoryTranslation,
      and(
        eq(categoryTranslation.categoryId, category.id),
        eq(categoryTranslation.lang, lang),
      ),
    )
    .where(and(inArray(noteCategory.noteId, noteIds), eq(noteCategory.position, 0)));

  // 3. Parent category names (one extra query for subcategories)
  const parentIds = [
    ...new Set(
      primaryCatRows
        .filter((c) => c.catParentId != null)
        .map((c) => c.catParentId as number),
    ),
  ];

  const parentRows =
    parentIds.length > 0
      ? await db
          .select({
            id: category.id,
            slug: category.slug,
            name: categoryTranslation.name,
          })
          .from(category)
          .leftJoin(
            categoryTranslation,
            and(
              eq(categoryTranslation.categoryId, category.id),
              eq(categoryTranslation.lang, lang),
            ),
          )
          .where(inArray(category.id, parentIds))
      : [];

  const parentMap = new Map(parentRows.map((p) => [p.id, p]));

  const catByNoteId = new Map(
    primaryCatRows.map((c) => {
      const parent = c.catParentId ? parentMap.get(c.catParentId) : null;
      return [
        c.noteId,
        {
          id: c.catId,
          slug: c.catSlug,
          name: c.catName ?? c.catSlug,
          parentId: c.catParentId ?? null,
          parentSlug: parent?.slug ?? null,
          parentName: parent?.name ?? null,
        },
      ];
    }),
  );

  // 4. Tags for these notes
  const tagRows = await db
    .select({
      noteId: noteTag.noteId,
      tagId: tag.id,
      tagSlug: tag.slug,
      tagName: tagTranslation.name,
    })
    .from(noteTag)
    .innerJoin(tag, eq(noteTag.tagId, tag.id))
    .leftJoin(
      tagTranslation,
      and(eq(tagTranslation.tagId, tag.id), eq(tagTranslation.lang, lang)),
    )
    .where(inArray(noteTag.noteId, noteIds));

  const tagsByNoteId = new Map<number, Array<{ id: number; slug: string; name: string }>>();
  for (const nt of tagRows) {
    if (!tagsByNoteId.has(nt.noteId)) tagsByNoteId.set(nt.noteId, []);
    tagsByNoteId.get(nt.noteId)!.push({
      id: nt.tagId,
      slug: nt.tagSlug,
      name: nt.tagName ?? nt.tagSlug,
    });
  }

  // 5. Build NoteCard array
  const notes: NoteCard[] = translations.map((t) => ({
    noteId: t.noteId,
    slug: t.slug,
    title: t.title,
    description: t.description,
    readingTimeMinutes: t.readingTimeMinutes,
    publishedAt: t.publishedAt,
    highlighted: t.highlighted,
    primaryCategory: catByNoteId.get(t.noteId) ?? null,
    tags: tagsByNoteId.get(t.noteId) ?? [],
  }));

  const highlighted = notes.filter((n) => n.highlighted);
  const regular = notes.filter((n) => !n.highlighted);
  const groups = groupByPrimaryCategory(sortNotes(regular, sort));

  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  return { highlighted, groups, lang, sort, languages };
};
```

- [ ] **Step 2: Verify it type-checks**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | tail -30
```

Expected: 0 errors for `src/routes/notes/[lang]/+page.server.ts`. (The corresponding `+page.svelte` may produce warnings about unused props — that is expected and will be fixed in Plan 4.)

- [ ] **Step 3: Commit**

```bash
git add src/routes/notes/[lang]/+page.server.ts
git commit -m "feat: implement /notes/[lang] index server load with sort + grouping"
```

---

### Task 5: Implement the single-note server load

**Files:**
- Rewrite: `src/routes/notes/[lang]/[slug]/+page.server.ts`

- [ ] **Step 1: Rewrite the file**

```typescript
// src/routes/notes/[lang]/[slug]/+page.server.ts
import { error } from '@sveltejs/kit';
import { eq, and, ne, desc } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import {
  note,
  noteTranslation,
  siteLanguage,
  category,
  categoryTranslation,
  tag,
  tagTranslation,
  noteCategory,
  noteTag,
} from '$lib/server/db/schema';
import { renderMarkdown } from '$lib/server/markdown';

export const load: PageServerLoad = async ({ params, locals }) => {
  const { lang, slug } = params;

  // 1. Load the translation (+ note.highlighted)
  const [translation] = await db
    .select({
      id: noteTranslation.id,
      noteId: noteTranslation.noteId,
      lang: noteTranslation.lang,
      slug: noteTranslation.slug,
      title: noteTranslation.title,
      description: noteTranslation.description,
      content: noteTranslation.content,
      status: noteTranslation.status,
      readingTimeMinutes: noteTranslation.readingTimeMinutes,
      publishedAt: noteTranslation.publishedAt,
      updatedAt: noteTranslation.updatedAt,
      highlighted: note.highlighted,
    })
    .from(noteTranslation)
    .innerJoin(note, eq(noteTranslation.noteId, note.id))
    .where(and(eq(noteTranslation.slug, slug), eq(noteTranslation.lang, lang)));

  if (!translation) throw error(404, 'Note not found');
  // Drafts are only visible to authenticated users
  if (translation.status === 'draft' && !locals.user) throw error(404, 'Note not found');

  // 2. Render markdown → HTML + TOC
  const { html, toc } = await renderMarkdown(translation.content);

  // 3. Categories for this note (ordered by position so primary is first)
  const categoryRows = await db
    .select({
      catId: category.id,
      catSlug: category.slug,
      catName: categoryTranslation.name,
      catParentId: category.parentId,
      position: noteCategory.position,
    })
    .from(noteCategory)
    .innerJoin(category, eq(noteCategory.categoryId, category.id))
    .leftJoin(
      categoryTranslation,
      and(
        eq(categoryTranslation.categoryId, category.id),
        eq(categoryTranslation.lang, lang),
      ),
    )
    .where(eq(noteCategory.noteId, translation.noteId))
    .orderBy(noteCategory.position);

  // 4. Tags for this note
  const tagRows = await db
    .select({
      tagId: tag.id,
      tagSlug: tag.slug,
      tagName: tagTranslation.name,
    })
    .from(noteTag)
    .innerJoin(tag, eq(noteTag.tagId, tag.id))
    .leftJoin(
      tagTranslation,
      and(eq(tagTranslation.tagId, tag.id), eq(tagTranslation.lang, lang)),
    )
    .where(eq(noteTag.noteId, translation.noteId));

  // 5. Other-language translations (for language switcher)
  const otherTranslations = await db
    .select({ lang: noteTranslation.lang, slug: noteTranslation.slug })
    .from(noteTranslation)
    .where(
      and(
        eq(noteTranslation.noteId, translation.noteId),
        ne(noteTranslation.lang, lang),
      ),
    );

  // 6. Suggested next read (same primary category, published, not this note, most recent first)
  const primaryCat = categoryRows.find((c) => c.position === 0);
  let suggestedNext: {
    slug: string;
    title: string;
    readingTimeMinutes: number;
    publishedAt: Date | null;
  } | null = null;

  if (primaryCat) {
    const [suggested] = await db
      .select({
        slug: noteTranslation.slug,
        title: noteTranslation.title,
        readingTimeMinutes: noteTranslation.readingTimeMinutes,
        publishedAt: noteTranslation.publishedAt,
      })
      .from(noteCategory)
      .innerJoin(
        noteTranslation,
        and(
          eq(noteTranslation.noteId, noteCategory.noteId),
          eq(noteTranslation.lang, lang),
          eq(noteTranslation.status, 'published'),
        ),
      )
      .where(
        and(
          eq(noteCategory.categoryId, primaryCat.catId),
          ne(noteCategory.noteId, translation.noteId),
          eq(noteCategory.position, 0),
        ),
      )
      .orderBy(desc(noteTranslation.publishedAt))
      .limit(1);

    suggestedNext = suggested ?? null;
  }

  // 7. Enabled languages for the sidebar language switcher
  const languages = await db
    .select({ code: siteLanguage.code, name: siteLanguage.name })
    .from(siteLanguage)
    .where(eq(siteLanguage.enabled, true))
    .orderBy(siteLanguage.position);

  return {
    translation: { ...translation, html, toc },
    categories: categoryRows.map((c) => ({
      id: c.catId,
      slug: c.catSlug,
      name: c.catName ?? c.catSlug,
      parentId: c.catParentId ?? null,
      position: c.position,
    })),
    tags: tagRows.map((t) => ({
      id: t.tagId,
      slug: t.tagSlug,
      name: t.tagName ?? t.tagSlug,
    })),
    otherTranslations,
    suggestedNext,
    languages,
    lang,
  };
};
```

- [ ] **Step 2: Verify it type-checks**

```bash
cd /home/cezar/ceza.ro-site && pnpm check 2>&1 | tail -30
```

Expected: 0 errors for `src/routes/notes/[lang]/[slug]/+page.server.ts`. (The `+page.svelte` stub at that route will still throw 501 at runtime — that's expected and fixed in Plan 4.)

- [ ] **Step 3: Run tests to confirm nothing regressed**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **11 tests pass** (slugify tests from Plan 1 + notes-queries tests from Task 3).

- [ ] **Step 4: Commit**

```bash
git add src/routes/notes/[lang]/[slug]/+page.server.ts
git commit -m "feat: implement /notes/[lang]/[slug] single-note server load"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered |
|---|---|
| §2: `/notes` redirects to first enabled lang from DB | Task 1 |
| §3.1: Server load queries published notes for `lang` | Task 4 |
| §3.1: Notes only appear under primary category (position=0) | Task 4 (`eq(noteCategory.position, 0)`) |
| §3.1: `?sort=date\|alpha\|time` applied | Task 4 (`sortNotes`) |
| §3.1: Highlighted notes separated from regular | Task 4 |
| §3.1: Notes grouped by primary category | Task 4 (`groupByPrimaryCategory`) |
| §3.1: Tag list per note | Task 4 |
| §4.1: Single note load — slug + lang lookup | Task 5 |
| §4.1: `draft` → 404 for unauthenticated users | Task 5 (`locals.user` check) |
| §4.1: Markdown rendered → HTML + TOC | Task 5 (`renderMarkdown`) |
| §4.1: Categories ordered by position | Task 5 (`orderBy(noteCategory.position)`) |
| §4.1: Language switcher data (other translations) | Task 5 (`otherTranslations`) |
| §4.1: Suggested next read (same primary category, published, most recent first) | Task 5 (`suggestedNext`) |
| §4.1: Enabled languages for sidebar | Tasks 4 + 5 |

### Not in this plan (deferred)

- All Svelte page/component UI → Plan 4
- SEO `<svelte:head>` tags → Plan 5
- RSS + Atom feed endpoints → Plan 5
- Dashboard note list + editor → Plan 6
