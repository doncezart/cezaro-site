# Notes — Plan 1: Foundation (Schema, Languages, Utilities)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old `post` table with the normalized multi-language notes schema, add a Vitest unit-test harness, implement the `slugify` utility, seed languages, expose languages to all SvelteKit layouts, and deliver a working language-management page in the dashboard.

**Architecture:** The Drizzle schema in `src/lib/server/db/schema.ts` is the single source of truth. All new tables (`note`, `note_translation`, `category`, `category_translation`, `tag`, `tag_translation`, `note_category`, `note_tag`, `note_media`, `site_language`) are added in one migration. Utility functions live in `src/lib/server/` and are covered by Vitest unit tests. The root layout server loads enabled languages once and passes them to every page.

**Tech Stack:** SvelteKit 2, Drizzle ORM (postgres-js), Vitest 3, `@paralleldrive/cuid2`

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `src/lib/server/db/schema.ts` | Drop `post`, add all new tables + type exports |
| Create | `src/lib/server/slugify.ts` | `slugify()`, `generateUntitledSlug()`, `computeReadingTime()` |
| Create | `src/lib/server/slugify.test.ts` | Vitest unit tests for slugify |
| Create | `scripts/seed-languages.js` | Insert `en`/`ro` into `site_language` |
| Modify | `src/routes/+layout.server.ts` | Add `languages` query, pass to all pages |
| Modify | `src/routes/dashboard/+page.server.ts` | Use `note` count instead of `post` count |
| Modify | `src/lib/components/dashboard/DashboardSidebar.svelte` | Add Settings section with Languages nav item |
| Create | `static/icons/settings.svg` | Gear icon for the Settings nav item |
| Create | `src/routes/dashboard/settings/languages/+page.server.ts` | Language CRUD actions |
| Create | `src/routes/dashboard/settings/languages/+page.svelte` | Language management UI |
| Modify | `vite.config.ts` | Add Vitest config |
| Modify | `package.json` | Add `test` and `test:watch` scripts |

---

## Task 1: Install dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1.1: Install runtime dependency**

```bash
cd /home/cezar/ceza.ro-site
pnpm add @paralleldrive/cuid2
```

Expected output ends with: `dependencies: + @paralleldrive/cuid2`

- [ ] **Step 1.2: Install dev dependency**

```bash
pnpm add -D vitest
```

Expected output ends with: `devDependencies: + vitest`

- [ ] **Step 1.3: Verify install**

```bash
pnpm list @paralleldrive/cuid2 vitest
```

Expected: both packages listed with version numbers.

---

## Task 2: Set up Vitest

**Files:**
- Modify: `vite.config.ts`
- Modify: `package.json`

- [ ] **Step 2.1: Update vite.config.ts**

Replace the entire contents of `vite.config.ts`:

```typescript
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit()],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
```

> **Why:** `defineConfig` from `vitest/config` (not `vite`) is required for Vitest to recognize the `test` key. The `sveltekit()` plugin still works here.

- [ ] **Step 2.2: Add test scripts to package.json**

In `package.json`, in the `"scripts"` object, add after the existing `"lint"` line:

```json
"test": "vitest run",
"test:watch": "vitest",
```

- [ ] **Step 2.3: Verify Vitest finds no tests yet**

```bash
pnpm test
```

Expected output contains: `No test files found` or `0 tests` (not an error — just nothing to run yet).

- [ ] **Step 2.4: Commit**

```bash
git add vite.config.ts package.json pnpm-lock.yaml
git commit -m "chore: add vitest + cuid2 dependencies"
```

---

## Task 3: Write slugify utility + tests

**Files:**
- Create: `src/lib/server/slugify.ts`
- Create: `src/lib/server/slugify.test.ts`

- [ ] **Step 3.1: Write the failing tests**

Create `src/lib/server/slugify.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { slugify, generateUntitledSlug, computeReadingTime } from './slugify';

describe('slugify', () => {
	it('lowercases the title', () => {
		expect(slugify('Hello World')).toBe('hello-world');
	});

	it('strips Romanian diacritics', () => {
		expect(slugify('Îngrijire și Bine')).toBe('ingrijire-si-bine');
	});

	it('replaces non-alphanumeric runs with a single hyphen', () => {
		expect(slugify('Hello, World!')).toBe('hello-world');
	});

	it('strips leading and trailing hyphens', () => {
		expect(slugify('!hello!')).toBe('hello');
	});

	it('deduplicates consecutive hyphens', () => {
		expect(slugify('a  b')).toBe('a-b');
	});

	it('truncates to 80 chars', () => {
		const long = 'a'.repeat(100);
		expect(slugify(long).length).toBeLessThanOrEqual(80);
	});

	it('returns empty string for blank input', () => {
		expect(slugify('   ')).toBe('');
	});
});

describe('generateUntitledSlug', () => {
	it('returns a string starting with "untitled-"', () => {
		expect(generateUntitledSlug()).toMatch(/^untitled-/);
	});

	it('generates unique values on consecutive calls', () => {
		const a = generateUntitledSlug();
		const b = generateUntitledSlug();
		expect(a).not.toBe(b);
	});
});

describe('computeReadingTime', () => {
	it('returns at least 1 minute', () => {
		expect(computeReadingTime('')).toBe(1);
		expect(computeReadingTime('one')).toBe(1);
	});

	it('computes ceil(wordCount / 200)', () => {
		const words = Array(200).fill('word').join(' ');
		expect(computeReadingTime(words)).toBe(1);
		const words201 = words + ' extra';
		expect(computeReadingTime(words201)).toBe(2);
	});
});
```

- [ ] **Step 3.2: Run tests — verify they fail**

```bash
pnpm test
```

Expected: `FAIL src/lib/server/slugify.test.ts` — "Cannot find module './slugify'"

- [ ] **Step 3.3: Implement slugify.ts**

Create `src/lib/server/slugify.ts`:

```typescript
import { createId } from '@paralleldrive/cuid2';

/**
 * Converts a title string to a URL-safe slug.
 * lowercase → strip diacritics → non-alphanumeric → hyphen → deduplicate → truncate 80
 */
export function slugify(title: string): string {
	return title
		.normalize('NFD')                      // decompose diacritics (ă → a + combining)
		.replace(/[\u0300-\u036f]/g, '')        // strip combining diacritic marks
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')            // non-alphanumeric runs → single hyphen
		.replace(/^-+|-+$/g, '')               // strip leading/trailing hyphens
		.replace(/-{2,}/g, '-')                // deduplicate hyphens (safety pass)
		.slice(0, 80);
}

/**
 * Generates a unique slug for an "Untitled Note".
 * Uses cuid2 to guarantee uniqueness across concurrent saves.
 */
export function generateUntitledSlug(): string {
	return `untitled-${createId()}`;
}

/**
 * Estimates reading time in minutes from markdown content.
 * Assumes 200 words/minute. Minimum 1 minute.
 */
export function computeReadingTime(content: string): number {
	const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(wordCount / 200));
}
```

- [ ] **Step 3.4: Run tests — verify they pass**

```bash
pnpm test
```

Expected: `PASS src/lib/server/slugify.test.ts` — all 8 tests green.

- [ ] **Step 3.5: Commit**

```bash
git add src/lib/server/slugify.ts src/lib/server/slugify.test.ts
git commit -m "feat: add slugify utility with vitest tests"
```

---

## Task 4: Rewrite database schema

**Files:**
- Modify: `src/lib/server/db/schema.ts`

> **Context:** The existing schema has `user`, `session`, `photoAlbum`, `photoItem`, `photoTag`, `photoItemTag`, `song` tables. These are all kept unchanged. The `post` table is dropped and replaced by the new normalized notes schema. Do not run `db:push` in this task — that comes in Task 6 after Task 5 fixes the dashboard that still imports `post`.

- [ ] **Step 4.1: Replace schema.ts entirely**

Replace the full contents of `src/lib/server/db/schema.ts`:

```typescript
import {
	pgTable,
	text,
	integer,
	serial,
	boolean,
	timestamp,
	uniqueIndex,
	primaryKey
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

// ── Auth ──────────────────────────────────────────────────────────────────────

export const user = pgTable('user', {
	id: text('id').primaryKey(),
	username: text('username').notNull().unique(),
	passwordHash: text('password_hash').notNull()
});

export const session = pgTable('session', {
	id: text('id').primaryKey(),
	userId: text('user_id').notNull().references(() => user.id),
	expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull()
});

// ── Languages ─────────────────────────────────────────────────────────────────

export const siteLanguage = pgTable('site_language', {
	code: text('code').primaryKey(),           // "en", "ro", …
	name: text('name').notNull(),              // "English", "Romanian", …
	enabled: boolean('enabled').notNull().default(true),
	position: integer('position').notNull().default(0)
});

// ── Notes ─────────────────────────────────────────────────────────────────────

export const note = pgTable('note', {
	id: serial('id').primaryKey(),
	highlighted: boolean('highlighted').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const noteTranslation = pgTable(
	'note_translation',
	{
		id: serial('id').primaryKey(),
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull().default('Untitled Note'),
		description: text('description'),          // SEO / card only — never shown in reader
		content: text('content').notNull().default(''),
		status: text('status').notNull().default('draft'), // 'draft' | 'published' | 'unlisted'
		readingTimeMinutes: integer('reading_time_minutes').notNull().default(0),
		publishedAt: timestamp('published_at', { withTimezone: true, mode: 'date' }),
		updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
	},
	(t) => [uniqueIndex('note_translation_note_id_lang_idx').on(t.noteId, t.lang)]
);

// ── Categories ────────────────────────────────────────────────────────────────

export const category = pgTable('category', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique(),
	parentId: integer('parent_id').references((): AnyPgColumn => category.id), // one level deep
	position: integer('position').notNull().default(0)
});

export const categoryTranslation = pgTable(
	'category_translation',
	{
		id: serial('id').primaryKey(),
		categoryId: integer('category_id').notNull().references(() => category.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		name: text('name').notNull()
	},
	(t) => [uniqueIndex('category_translation_category_id_lang_idx').on(t.categoryId, t.lang)]
);

// ── Tags ──────────────────────────────────────────────────────────────────────

export const tag = pgTable('tag', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique()
});

export const tagTranslation = pgTable(
	'tag_translation',
	{
		id: serial('id').primaryKey(),
		tagId: integer('tag_id').notNull().references(() => tag.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		name: text('name').notNull()
	},
	(t) => [uniqueIndex('tag_translation_tag_id_lang_idx').on(t.tagId, t.lang)]
);

// ── Note Relations ────────────────────────────────────────────────────────────

export const noteCategory = pgTable(
	'note_category',
	{
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		categoryId: integer('category_id').notNull().references(() => category.id, { onDelete: 'cascade' }),
		position: integer('position').notNull().default(0) // 0 = primary category
	},
	(t) => [primaryKey({ columns: [t.noteId, t.categoryId] })]
);

export const noteTag = pgTable(
	'note_tag',
	{
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id').notNull().references(() => tag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.noteId, t.tagId] })]
);

// ── Note Media ────────────────────────────────────────────────────────────────

export const noteMedia = pgTable('note_media', {
	id: serial('id').primaryKey(),
	noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
	lang: text('lang').references(() => siteLanguage.code), // null = shared across all langs
	url: text('url').notNull(),
	filename: text('filename').notNull(),
	mediaType: text('media_type').notNull(),   // 'image' | 'video' | 'file'
	sizeBytes: integer('size_bytes'),
	downloadable: boolean('downloadable').notNull().default(false),
	downloadLabel: text('download_label'),      // shown on download button; defaults to filename
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

// ── Photos (unchanged) ────────────────────────────────────────────────────────

export const photoAlbum = pgTable('photo_album', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	description: text('description'),
	coverUrl: text('cover_url'),
	blurDataUrl: text('blur_data_url'),
	position: integer('position').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const photoItem = pgTable('photo_item', {
	id: serial('id').primaryKey(),
	albumId: integer('album_id').notNull().references(() => photoAlbum.id, { onDelete: 'cascade' }),
	title: text('title'),
	description: text('description'),
	mediaUrl: text('media_url').notNull(),
	thumbnailUrl: text('thumbnail_url'),
	blurDataUrl: text('blur_data_url'),
	mediaType: text('media_type').notNull().default('image'),
	previewUrl: text('preview_url'),
	position: integer('position').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const photoTag = pgTable('photo_tag', {
	id: serial('id').primaryKey(),
	name: text('name').notNull().unique(),
	slug: text('slug').notNull().unique()
});

export const photoItemTag = pgTable('photo_item_tag', {
	itemId: integer('item_id').notNull().references(() => photoItem.id, { onDelete: 'cascade' }),
	tagId: integer('tag_id').notNull().references(() => photoTag.id, { onDelete: 'cascade' })
});

// ── Music (unchanged) ─────────────────────────────────────────────────────────

export const song = pgTable('song', {
	id: serial('id').primaryKey(),
	title: text('title').notNull(),
	artist: text('artist').notNull(),
	album: text('album'),
	year: integer('year'),
	moods: text('moods').array().notNull().default([]),
	genres: text('genres').array().notNull().default([]),
	previewUrl: text('preview_url').notNull(),
	externalUrl: text('external_url'),
	thumbnailUrl: text('thumbnail_url'),
	blurDataUrl: text('blur_data_url'),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

// ── Type exports ──────────────────────────────────────────────────────────────

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type SiteLanguage = typeof siteLanguage.$inferSelect;
export type Note = typeof note.$inferSelect;
export type NoteTranslation = typeof noteTranslation.$inferSelect;
export type Category = typeof category.$inferSelect;
export type CategoryTranslation = typeof categoryTranslation.$inferSelect;
export type Tag = typeof tag.$inferSelect;
export type TagTranslation = typeof tagTranslation.$inferSelect;
export type NoteCategory = typeof noteCategory.$inferSelect;
export type NoteTag = typeof noteTag.$inferSelect;
export type NoteMedia = typeof noteMedia.$inferSelect;
export type PhotoAlbum = typeof photoAlbum.$inferSelect;
export type PhotoItem = typeof photoItem.$inferSelect;
export type Song = typeof song.$inferSelect;
```

- [ ] **Step 4.2: Commit the schema (before migration)**

```bash
git add src/lib/server/db/schema.ts
git commit -m "feat: normalize notes schema (drop post, add note/translation/category/tag tables)"
```

---

## Task 5: Fix dashboard overview to use `note` count

**Files:**
- Modify: `src/routes/dashboard/+page.server.ts`

> **Context:** The existing file imports `post` from the schema (which no longer exists). Fix this now, before running `db:push`, so `pnpm check` passes against the new schema.

- [ ] **Step 5.1: Update the dashboard overview server**

Replace the full contents of `src/routes/dashboard/+page.server.ts`:

```typescript
import { db } from '$lib/server/db';
import { note, photoItem, song } from '$lib/server/db/schema';
import { count } from 'drizzle-orm';
import wallpapers from '$lib/data/wallpapers.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [[{ noteCount }], [{ mediaCount }], [{ songCount }]] = await Promise.all([
		db.select({ noteCount: count() }).from(note),
		db.select({ mediaCount: count() }).from(photoItem),
		db.select({ songCount: count() }).from(song)
	]);

	return {
		counts: {
			posts: noteCount,
			media: mediaCount,
			songs: songCount,
			wallpapers: wallpapers.length
		}
	};
};
```

> **Note:** The `counts.posts` key name is kept as-is so `+page.svelte` doesn't need to change — the label "Posts" in the UI still makes sense for now.

- [ ] **Step 5.2: Run TypeScript check**

```bash
cd /home/cezar/ceza.ro-site
pnpm check
```

Expected: `svelte-check` output with **0 errors**. If you see errors about `post` not being exported from schema, double-check Task 4 Step 1.

- [ ] **Step 5.3: Commit**

```bash
git add src/routes/dashboard/+page.server.ts
git commit -m "fix: update dashboard overview to use note count after schema change"
```

---

## Task 6: Run the database migration

**Files:** (no source files — DB only)

> **Context:** `pnpm db:push` will detect the old `post` table in the DB and prompt to drop it. Type `y` when prompted. All new tables will be created.

- [ ] **Step 6.1: Make sure Docker DB is running**

```bash
cd /home/cezar/ceza.ro-site
pnpm db:start
```

Expected: `Container ceza.ro-site-db-1 Running` (or similar, already running is fine).

- [ ] **Step 6.2: Push the schema**

```bash
pnpm db:push
```

Drizzle will show a diff. It will list tables to create and may ask about dropping `post`. When prompted, type `y` and press Enter.

Expected end of output:
```
[✓] Changes applied
```

Or:
```
All changes applied successfully
```

- [ ] **Step 6.3: Verify tables exist**

```bash
pnpm db:studio
```

This opens Drizzle Studio in the browser. Confirm these tables are visible: `site_language`, `note`, `note_translation`, `category`, `category_translation`, `tag`, `tag_translation`, `note_category`, `note_tag`, `note_media`. Press `Ctrl+C` to stop Studio when done.

---

## Task 7: Seed languages

**Files:**
- Create: `scripts/seed-languages.js`
- Modify: `package.json`

- [ ] **Step 7.1: Create the seed script**

Create `scripts/seed-languages.js`:

```javascript
// scripts/seed-languages.js
// Run with: node --env-file=.env scripts/seed-languages.js
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set in environment');

const sql = postgres(url);

await sql`
  INSERT INTO site_language (code, name, enabled, position)
  VALUES ('en', 'English', true, 0),
         ('ro', 'Romanian', true, 1)
  ON CONFLICT (code) DO NOTHING
`;

console.log('✓ Seeded site_language: en, ro');
await sql.end();
```

- [ ] **Step 7.2: Add npm script**

In `package.json`, in the `"scripts"` object, add:

```json
"seed:languages": "node --env-file=.env scripts/seed-languages.js",
```

- [ ] **Step 7.3: Run the seed**

```bash
pnpm seed:languages
```

Expected:
```
✓ Seeded site_language: en, ro
```

- [ ] **Step 7.4: Commit**

```bash
git add scripts/seed-languages.js package.json
git commit -m "feat: add seed-languages script (en, ro)"
```

---

## Task 8: Pass languages through root layout

**Files:**
- Modify: `src/routes/+layout.server.ts`

> **Context:** Every page in the app needs access to enabled languages (for the language switcher on the Notes pages and the editor tabs). Loading it in the root layout server passes it automatically to all child layouts and pages via `data.languages`.

- [ ] **Step 8.1: Update root layout server**

Replace the full contents of `src/routes/+layout.server.ts`:

```typescript
import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { siteLanguage } from '$lib/server/db/schema';
import { eq, asc } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ locals }) => {
	const languages = await db
		.select()
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true))
		.orderBy(asc(siteLanguage.position));

	return {
		user: locals.user,
		languages
	};
};
```

- [ ] **Step 8.2: Run TypeScript check**

```bash
pnpm check
```

Expected: 0 errors. SvelteKit will regenerate `$types` to include `languages: SiteLanguage[]` in `LayoutData`, which flows through to all child pages.

- [ ] **Step 8.3: Commit**

```bash
git add src/routes/+layout.server.ts
git commit -m "feat: load enabled languages in root layout, pass to all pages"
```

---

## Task 9: Add settings.svg icon

**Files:**
- Create: `static/icons/settings.svg`

- [ ] **Step 9.1: Create the gear icon**

Create `static/icons/settings.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="3"/>
  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
</svg>
```

- [ ] **Step 9.2: Commit**

```bash
git add static/icons/settings.svg
git commit -m "feat: add settings gear icon"
```

---

## Task 10: Add Settings section to DashboardSidebar

**Files:**
- Modify: `src/lib/components/dashboard/DashboardSidebar.svelte`

- [ ] **Step 10.1: Update the sidebar**

Open `src/lib/components/dashboard/DashboardSidebar.svelte`. The current file has a `navItems` array and a `.bottom` div with only the logout button. Make the following changes:

**In the `<script>` block**, add `settingsItems` after the `navItems` array:

```typescript
  const settingsItems = [
    { href: '/dashboard/settings/languages', label: 'Languages', icon: '/icons/settings.svg' }
  ];
```

**In the markup**, add a settings section between the main nav list and the `.bottom` div. Find the closing `</ul>` of the `.nav-list` and the `<div class="bottom">` that follows it, and insert:

```svelte
  <div class="settings-section">
    <span class="settings-label">Settings</span>
    <ul class="nav-list" role="list">
      {#each settingsItems as item}
        <li>
          <a
            href={item.href}
            class="nav-item"
            class:active={isActive(item)}
            onclick={onclose}
          >
            <img src={item.icon} alt="" class="nav-icon" width="18" height="18" aria-hidden="true" />
            <span>{item.label}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>
```

**In the `<style>` block**, add:

```css
  .settings-section {
    margin-top: auto;
    padding: 8px 0 0;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
  }

  .settings-label {
    display: block;
    padding: 8px 16px 4px;
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.35);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
```

> **Note:** The `isActive` function already handles startsWith matching, so `/dashboard/settings/languages` will be highlighted when on that page.

- [ ] **Step 10.2: Run check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 10.3: Commit**

```bash
git add src/lib/components/dashboard/DashboardSidebar.svelte
git commit -m "feat: add Settings section to dashboard sidebar"
```

---

## Task 11: Language management page

**Files:**
- Create: `src/routes/dashboard/settings/languages/+page.server.ts`
- Create: `src/routes/dashboard/settings/languages/+page.svelte`

- [ ] **Step 11.1: Create the server file**

Create `src/routes/dashboard/settings/languages/+page.server.ts`:

```typescript
import { db } from '$lib/server/db';
import { siteLanguage, noteTranslation } from '$lib/server/db/schema';
import { eq, asc, count, max } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	const languages = await db
		.select()
		.from(siteLanguage)
		.orderBy(asc(siteLanguage.position));
	return { languages };
};

export const actions: Actions = {
	add: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '').trim().toLowerCase();
		const name = String(data.get('name') ?? '').trim();

		if (!code || !name) {
			return fail(400, { error: 'Language code and name are required.' });
		}
		if (!/^[a-z]{2,5}$/.test(code)) {
			return fail(400, { error: 'Code must be 2–5 lowercase ASCII letters (e.g. "en", "ro", "fr").' });
		}

		const [{ maxPos }] = await db
			.select({ maxPos: max(siteLanguage.position) })
			.from(siteLanguage);

		await db
			.insert(siteLanguage)
			.values({ code, name, enabled: true, position: (maxPos ?? -1) + 1 })
			.onConflictDoNothing();

		return { success: true };
	},

	toggle: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '');
		const enabled = data.get('enabled') === 'true';

		await db.update(siteLanguage).set({ enabled }).where(eq(siteLanguage.code, code));
		return { success: true };
	},

	delete: async ({ request }) => {
		const data = await request.formData();
		const code = String(data.get('code') ?? '');

		const [{ translationCount }] = await db
			.select({ translationCount: count() })
			.from(noteTranslation)
			.where(eq(noteTranslation.lang, code));

		if (translationCount > 0) {
			return fail(409, {
				error: `Cannot delete "${code}": ${translationCount} note translation(s) exist in this language. Remove them first.`
			});
		}

		await db.delete(siteLanguage).where(eq(siteLanguage.code, code));
		return { success: true };
	}
};
```

- [ ] **Step 11.2: Create the Svelte page**

Create `src/routes/dashboard/settings/languages/+page.svelte`:

```svelte
<script lang="ts">
	import { enhance } from '$app/forms';
	import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Languages — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Languages" />

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<table class="lang-table">
	<thead>
		<tr>
			<th>Code</th>
			<th>Name</th>
			<th>Status</th>
			<th>Actions</th>
		</tr>
	</thead>
	<tbody>
		{#each data.languages as lang}
			<tr>
				<td><code class="code-badge">{lang.code}</code></td>
				<td>{lang.name}</td>
				<td>
					<form method="POST" action="?/toggle" use:enhance>
						<input type="hidden" name="code" value={lang.code} />
						<input type="hidden" name="enabled" value={String(!lang.enabled)} />
						<button type="submit" class="toggle-btn" class:active={lang.enabled}>
							{lang.enabled ? 'Enabled' : 'Disabled'}
						</button>
					</form>
				</td>
				<td>
					<form
						method="POST"
						action="?/delete"
						use:enhance={({ cancel }) => {
							if (!confirm(`Delete language "${lang.code}"? This will fail if notes exist in this language.`)) {
								cancel();
							}
						}}
					>
						<input type="hidden" name="code" value={lang.code} />
						<button type="submit" class="delete-btn">Delete</button>
					</form>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<section class="add-section">
	<h2 class="add-heading">Add Language</h2>
	<form method="POST" action="?/add" use:enhance class="add-form">
		<input
			type="text"
			name="code"
			placeholder="fr"
			maxlength="5"
			required
			aria-label="Language code"
			class="input-code"
		/>
		<input
			type="text"
			name="name"
			placeholder="French"
			required
			aria-label="Language name"
			class="input-name"
		/>
		<button type="submit" class="add-btn">Add</button>
	</form>
	<p class="hint">Code: 2–5 lowercase letters (e.g. "en", "ro", "fr"). Name: display name in English.</p>
</section>

<style>
	.lang-table {
		width: 100%;
		border-collapse: collapse;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		margin-bottom: 32px;
	}

	.lang-table th,
	.lang-table td {
		padding: 10px 12px;
		text-align: left;
		border-bottom: 1px solid rgba(0, 0, 0, 0.08);
	}

	.lang-table th {
		font-size: 11px;
		font-weight: 500;
		color: rgba(0, 0, 0, 0.4);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.code-badge {
		font-family: monospace;
		font-size: 13px;
		background: rgba(0, 0, 0, 0.05);
		border-radius: 4px;
		padding: 2px 6px;
	}

	.toggle-btn {
		padding: 4px 10px;
		border-radius: 6px;
		border: 1px solid rgba(0, 0, 0, 0.15);
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		cursor: pointer;
		background: rgba(0, 0, 0, 0.04);
		color: rgba(0, 0, 0, 0.5);
	}

	.toggle-btn.active {
		background: rgba(0, 140, 70, 0.1);
		border-color: rgba(0, 140, 70, 0.3);
		color: #006630;
	}

	.delete-btn {
		padding: 4px 10px;
		border-radius: 6px;
		border: 1px solid rgba(200, 0, 0, 0.2);
		background: transparent;
		color: #cc2200;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		cursor: pointer;
	}

	.add-section {
		margin-top: 8px;
	}

	.add-heading {
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		font-weight: 500;
		color: rgba(0, 0, 0, 0.7);
		margin-bottom: 12px;
	}

	.add-form {
		display: flex;
		gap: 8px;
		align-items: center;
		flex-wrap: wrap;
	}

	.input-code,
	.input-name {
		padding: 8px 12px;
		border: 1px solid rgba(0, 0, 0, 0.15);
		border-radius: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		background: rgba(255, 255, 255, 0.8);
		outline: none;
	}

	.input-code:focus,
	.input-name:focus {
		border-color: rgba(0, 0, 0, 0.4);
	}

	.input-code {
		width: 72px;
	}

	.input-name {
		width: 180px;
	}

	.add-btn {
		padding: 8px 16px;
		border-radius: 8px;
		border: none;
		background: rgba(0, 0, 0, 0.85);
		color: white;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		cursor: pointer;
	}

	.add-btn:hover {
		background: rgba(0, 0, 0, 1);
	}

	.hint {
		margin-top: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: rgba(0, 0, 0, 0.4);
	}

	.error {
		background: rgba(200, 0, 0, 0.06);
		border: 1px solid rgba(200, 0, 0, 0.2);
		border-radius: 8px;
		padding: 10px 14px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #cc2200;
		margin-bottom: 16px;
	}
</style>
```

- [ ] **Step 11.3: Run check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 11.4: Commit**

```bash
git add src/routes/dashboard/settings/languages/
git commit -m "feat: add language management page to dashboard settings"
```

---

## Task 12: Final verification

- [ ] **Step 12.1: Run all unit tests**

```bash
pnpm test
```

Expected: `PASS src/lib/server/slugify.test.ts` — 8 tests, all green. 0 failures.

- [ ] **Step 12.2: Run TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 12.3: Build**

```bash
pnpm build 2>&1 | tail -20
```

Expected: ends with something like `✓ built in Xs` — no errors. If you see "post is not exported from schema", re-check Task 5.

- [ ] **Step 12.4: Smoke test in browser**

```bash
pnpm dev &
```

Open `http://localhost:6969` and verify:
1. Home page loads, wallpaper visible, taskbar visible.
2. Navigate to `/dashboard` — overview loads, "Posts: 0" displayed.
3. Navigate to `/dashboard/settings/languages` — table shows "en" and "ro".
4. Add a language: type `fr` / `French`, click Add — new row appears.
5. Toggle "fr" enabled/disabled — button label changes.
6. Delete "fr" (confirm dialog appears, click OK) — row disappears.
7. Try to delete "en" — the `en` language has 0 translations so it should succeed; if you want to keep it, cancel.
8. Notes redirect: `http://localhost:6969/notes` → redirects to `/notes/en/` (placeholder page, that's fine — full notes UI is Plan 2).

Stop the dev server (`kill %1` or `Ctrl+C`).

- [ ] **Step 12.5: Final commit if any loose changes**

```bash
git status
# If anything uncommitted:
git add -A
git commit -m "chore: plan 1 complete — schema, slugify, language foundation"
```

---

## Plan 1 Complete

**What was built:**
- Vitest unit test harness
- `slugify()`, `generateUntitledSlug()`, `computeReadingTime()` with full test coverage
- Normalized notes DB schema (10 new tables, `post` dropped)
- `site_language` table with `en`/`ro` seeds
- Languages available on every SvelteKit page via root layout
- Dashboard sidebar Settings section
- `/dashboard/settings/languages` — full CRUD (add, toggle enabled, delete with guard)

**Next:** Plan 2 — Markdown pipeline + Public reading experience (`/notes/[lang]` and `/notes/[lang]/[slug]`)
