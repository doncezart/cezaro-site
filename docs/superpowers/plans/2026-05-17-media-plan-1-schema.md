# Media App — Plan 1: Schema

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `photo_*` tables in the Drizzle schema with the `media_*` tables defined in the spec, update `app.d.ts`, and push the migration to the database.

**Architecture:** Direct schema replacement — the site is not in production so no data migration is needed. Drop `photo_album`, `photo_item`, `photo_tag`, `photo_item_tag` from the Drizzle schema file and add five new `media_*` tables. Update the one dashboard page that currently references `photoItem`. Run `drizzle-kit push` to apply.

**Tech Stack:** Drizzle ORM, PostgreSQL, TypeScript

---

## File Map

| File | Action | What changes |
|---|---|---|
| `src/lib/server/db/schema.ts` | Modify | Remove 4 photo_* tables + types; add 5 media_* tables + types |
| `src/app.d.ts` | Modify | `photoId?: number` → `mediaItemId?: number` |
| `src/routes/dashboard/+page.server.ts` | Modify | Import `mediaItem` instead of `photoItem` |

---

### Task 1: Replace photo_* tables with media_* tables in schema.ts

**Files:**
- Modify: `src/lib/server/db/schema.ts`

- [ ] **Step 1: Remove the `// ── Photos` section and all four photo_* tables from `schema.ts`**

Open `src/lib/server/db/schema.ts`. Delete lines from the `// ── Photos (unchanged)` comment block all the way through the `photoItemTag` table definition and down to (but not including) the `// ── Music` comment. That is, remove this entire block:

```typescript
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
```

- [ ] **Step 2: Add the `// ── Media` section in its place (between `noteMedia` and `// ── Music`)**

Insert this block immediately before the `// ── Music (unchanged)` comment:

```typescript
// ── Media ─────────────────────────────────────────────────────────────────────

export const mediaAlbum = pgTable('media_album', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	description: text('description'),
	coverUrl: text('cover_url'),
	blurDataUrl: text('blur_data_url'),
	position: integer('position').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const mediaItem = pgTable('media_item', {
	id: serial('id').primaryKey(),
	albumId: integer('album_id').references(() => mediaAlbum.id, { onDelete: 'set null' }),
	title: text('title').notNull(),
	description: text('description'),
	notes: text('notes'),
	mediaType: text('media_type').notNull(),
	mediaUrl: text('media_url'),
	thumbnailUrl: text('thumbnail_url'),
	blurDataUrl: text('blur_data_url'),
	previewUrl: text('preview_url'),
	youtubeId: text('youtube_id'),
	sourceUrl: text('source_url'),
	creatorName: text('creator_name'),
	creatorUrl: text('creator_url'),
	position: integer('position').notNull().default(0),
	visible: boolean('visible').notNull().default(true),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const mediaItemImage = pgTable('media_item_image', {
	id: serial('id').primaryKey(),
	itemId: integer('item_id').notNull().references(() => mediaItem.id, { onDelete: 'cascade' }),
	mediaUrl: text('media_url').notNull(),
	thumbnailUrl: text('thumbnail_url'),
	position: integer('position').notNull().default(0)
});

export const mediaTag = pgTable('media_tag', {
	id: serial('id').primaryKey(),
	name: text('name').notNull().unique(),
	slug: text('slug').notNull().unique()
});

export const mediaItemTag = pgTable(
	'media_item_tag',
	{
		itemId: integer('item_id').notNull().references(() => mediaItem.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id').notNull().references(() => mediaTag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.itemId, t.tagId] })]
);
```

- [ ] **Step 3: Replace the photo_* type exports at the bottom of `schema.ts` with media_* types**

Find and remove these lines near the bottom of the file:

```typescript
export type PhotoAlbum = typeof photoAlbum.$inferSelect;
export type PhotoItem = typeof photoItem.$inferSelect;
```

Add these lines in their place:

```typescript
export type MediaAlbum = typeof mediaAlbum.$inferSelect;
export type MediaItem = typeof mediaItem.$inferSelect;
export type MediaItemImage = typeof mediaItemImage.$inferSelect;
export type MediaTag = typeof mediaTag.$inferSelect;
export type MediaItemTag = typeof mediaItemTag.$inferSelect;
```

- [ ] **Step 4: Verify TypeScript compiles with no errors**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -30
```

Expected: no output (zero errors). If you see errors about `photoAlbum`, `photoItem`, etc. still being referenced somewhere, fix those references before continuing.

---

### Task 2: Update `app.d.ts`

**Files:**
- Modify: `src/app.d.ts`

- [ ] **Step 1: Replace `photoId` with `mediaItemId` in `App.PageState`**

The file currently contains:

```typescript
    interface PageState {
      openFolder?: string;   // desktop icon id of open folder overlay
      photoId?: number;      // photo_item id for lightbox
    }
```

Replace it with:

```typescript
    interface PageState {
      openFolder?: string;   // desktop icon id of open folder overlay
      mediaItemId?: number;  // media_item id for lightbox
    }
```

---

### Task 3: Update the dashboard overview page

**Files:**
- Modify: `src/routes/dashboard/+page.server.ts`

This file still imports `photoItem` and queries it for the media count. Replace it with `mediaItem`.

- [ ] **Step 1: Update the import and query**

Replace the entire file content with:

```typescript
import { db } from '$lib/server/db';
import { note, mediaItem, song } from '$lib/server/db/schema';
import { count } from 'drizzle-orm';
import wallpapers from '$lib/data/wallpapers.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [[{ noteCount }], [{ mediaCount }], [{ songCount }]] = await Promise.all([
		db.select({ noteCount: count() }).from(note),
		db.select({ mediaCount: count() }).from(mediaItem),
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

- [ ] **Step 2: Verify TypeScript still compiles cleanly**

```bash
cd /home/cezar/ceza.ro-site && pnpm exec tsc --noEmit 2>&1 | head -30
```

Expected: no output.

---

### Task 4: Push the schema to the database

- [ ] **Step 1: Run drizzle-kit push**

```bash
cd /home/cezar/ceza.ro-site && pnpm drizzle-kit push
```

Drizzle will show a diff. It will propose to:
- Drop tables: `photo_album`, `photo_item`, `photo_tag`, `photo_item_tag`
- Create tables: `media_album`, `media_item`, `media_item_image`, `media_tag`, `media_item_tag`

Type `yes` when prompted to confirm. Expected final output: `All changes applied`.

- [ ] **Step 2: Verify tables exist in the database**

```bash
cd /home/cezar/ceza.ro-site && source .env && psql "$DATABASE_URL" -c "\dt media_*"
```

Expected output: a table listing showing all five `media_*` tables.

---

### Task 5: Commit

- [ ] **Step 1: Commit the schema changes**

```bash
cd /home/cezar/ceza.ro-site && git add src/lib/server/db/schema.ts src/app.d.ts src/routes/dashboard/+page.server.ts && git commit -m "feat(media): replace photo_* schema with media_* tables"
```
