# Foundation & Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete OS-aesthetic shell for ceza.ro — wallpaper system, taskbar, AppWindow animation wrapper, desktop icon system, home page, login page, and stub routes — so every subsequent plan (Notes, Photos, Music, Dashboard) can be implemented independently on top of a working foundation.

**Architecture:** A three-layer fixed stacking context (wallpaper z-0, content z-10, taskbar z-100) defined in the root layout. The home page renders desktop icons directly over the wallpaper. All other routes wrap their content in `<AppWindow>`, which provides the glass frame and iOS-style spring animation. Folder overlays on the home page use SvelteKit shallow routing (`pushState`) so the back button works like a real OS.

**Tech Stack:** SvelteKit 2.59 + Svelte 5.55 (runes), TypeScript strict, Drizzle ORM + PostgreSQL, shadcn-svelte (primitives only), @iconify/svelte 5, Lexend + ClashDisplay fonts, custom CSS (no Tailwind)

---

## File Map

Files created or replaced in this plan:

```
src/
  app.d.ts                              ← App.Locals + App.PageState
  app.html                              ← clean base HTML
  hooks.server.ts                       ← auth session middleware
  lib/
    types/
      desktop.ts                        ← DesktopIcon union type
    data/
      wallpapers.json                   ← 3 carry-over wallpaper entries + blurDataUrl field
      desktop_icons.json                ← initial icon layout (socials folder, app icons)
      tools.json                        ← empty stub (populated in Plan 5)
    server/
      db/
        schema.ts                       ← fresh schema: user, session, post, photo_*, song
        index.ts                        ← drizzle client (unchanged)
      auth.ts                           ← session token logic (unchanged from current)
    utils.ts                            ← formatDate (unchanged)
    components/
      Wallpaper.svelte                  ← 3-pass progressive wallpaper
      Taskbar.svelte                    ← fixed bottom bar with clock + app icons
      AppWindow.svelte                  ← glass frame + spring animation
      DesktopIcon.svelte                ← renders all 3 icon types
      GridFolderOverlay.svelte          ← 2×N grid overlay panel
      ListFolderOverlay.svelte          ← 1-col list overlay panel
  routes/
    +layout.svelte                      ← 3-layer shell
    +layout.server.ts                   ← pass locals.user to layout
    +page.svelte                        ← home desktop icon grid
    login/
      +page.svelte                      ← login form
      +page.server.ts                   ← login/logout actions
    notes/
      +page.server.ts                   ← redirect → /notes/en (unchanged)
      [lang]/
        +layout.server.ts               ← STUB (Plan 2)
        +layout.svelte                  ← STUB (Plan 2)
        +page.server.ts                 ← STUB (Plan 2)
        +page.svelte                    ← STUB wrapping AppWindow
        [slug]/
          +page.server.ts               ← STUB (Plan 2)
          +page.svelte                  ← STUB wrapping AppWindow
    photos/
      +page.svelte                      ← STUB wrapping AppWindow
    music/
      +page.svelte                      ← STUB wrapping AppWindow
    tools/
      +page.svelte                      ← STUB wrapping AppWindow
    dashboard/
      +layout.server.ts                 ← auth guard redirect
      +layout.svelte                    ← opaque admin shell STUB
      +page.svelte                      ← STUB (Plan 5)
static/
  css/
    tokens.css                          ← CSS custom properties
  fonts/                                ← ClashDisplay-Variable (already present)
  icons/                                ← app SVG icons
scripts/
  generate-blur-hashes.js              ← generates blurDataUrl for wallpapers.json
```

Files deleted in Task 1:
- `src/routes/api/` (entire directory)
- `src/routes/demo/` (entire directory)
- `src/routes/no-css/` (entire directory)
- `src/routes/dashboard/+page.server.ts` (old, replaced)
- `src/routes/dashboard/+page.svelte` (old, replaced)
- `src/lib/socials.json` (migrated into desktop_icons.json)
- `src/lib/config.ts` (stale starter template file)
- `src/lib/index.ts` (empty re-export)
- `src/lib/components/NavBar.svelte` (replaced by Taskbar.svelte)
- `src/app.css` (replaced by tokens.css + scoped styles)
- `src/buttons.css` (replaced)
- `src/clash-display.css` (font-face moved into tokens.css)

---

## Task 1: Project Cleanup

**Files:**
- Delete: `src/routes/api/`, `src/routes/demo/`, `src/routes/no-css/`
- Delete: `src/routes/dashboard/+page.server.ts`, `src/routes/dashboard/+page.svelte`
- Delete: `src/lib/socials.json`, `src/lib/config.ts`, `src/lib/index.ts`
- Delete: `src/lib/components/NavBar.svelte`
- Delete: `src/app.css`, `src/buttons.css`, `src/clash-display.css`
- Modify: `src/routes/+layout.svelte` (gutted — rewritten in Task 9)
- Modify: `src/routes/+page.svelte` (gutted — rewritten in Task 13)

- [ ] **Step 1: Remove old directories and files**

```bash
cd /home/cezar/ceza.ro-site
rm -rf src/routes/api src/routes/demo src/routes/no-css
rm -f src/routes/dashboard/+page.server.ts src/routes/dashboard/+page.svelte
rm -f src/lib/socials.json src/lib/config.ts src/lib/index.ts
rm -f src/lib/components/NavBar.svelte
rm -f src/app.css src/buttons.css src/clash-display.css
```

Expected: no output, no errors.

- [ ] **Step 2: Gut the root layout to a bare minimum so the project still compiles**

Replace `src/routes/+layout.svelte` with a temporary stub:

```svelte
<script lang="ts">
  let { children } = $props();
</script>

{@render children()}
```

- [ ] **Step 3: Gut the home page to a bare minimum**

Replace `src/routes/+page.svelte` with:

```svelte
<h1>stub</h1>
```

- [ ] **Step 4: Verify project compiles**

```bash
cd /home/cezar/ceza.ro-site && pnpm check
```

Expected: 0 errors. (Some warnings about unused CSS or missing routes are acceptable, errors are not.)

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore: remove old routes, components, and css files"
```

---

## Task 2: Fresh Database Schema

**Files:**
- Modify: `src/lib/server/db/schema.ts`
- Modify: `drizzle.config.ts`

- [ ] **Step 1: Write the new schema**

Replace `src/lib/server/db/schema.ts` entirely:

```typescript
import {
  pgTable, text, integer, serial, boolean, timestamp
} from 'drizzle-orm/pg-core';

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

// ── Notes ─────────────────────────────────────────────────────────────────────

export const post = pgTable('post', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  thumbnail: text('thumbnail'),
  lang: text('lang').notNull(),
  category: text('category').notNull(),
  subcategory: text('subcategory'),           // nullable — no longer forced
  content: text('content').notNull(),
  date: timestamp('date', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  highlighted: boolean('highlighted').notNull().default(false)
});

// ── Photos ────────────────────────────────────────────────────────────────────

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
  mediaType: text('media_type').notNull().default('image'), // 'image' | 'video'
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

// ── Music ─────────────────────────────────────────────────────────────────────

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
export type Post = typeof post.$inferSelect;
export type PhotoAlbum = typeof photoAlbum.$inferSelect;
export type PhotoItem = typeof photoItem.$inferSelect;
export type Song = typeof song.$inferSelect;
```

- [ ] **Step 2: Run drizzle-kit push to apply schema to the database**

```bash
cd /home/cezar/ceza.ro-site && pnpm db:push
```

Expected output includes lines like `table post created`, `table photo_album created`, etc. If the old `posts` table exists it will be dropped/replaced — this is expected since the site is not in production.

- [ ] **Step 3: Verify TypeScript compiles with the new schema**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: fresh drizzle schema — user, session, post, photo_*, song"
```

---

## Task 3: Auth Infrastructure & App Types

**Files:**
- Modify: `src/lib/server/auth.ts` (carry over, verify unchanged)
- Modify: `src/app.d.ts`
- Modify: `src/hooks.server.ts`

- [ ] **Step 1: Update `src/app.d.ts`**

Replace entirely:

```typescript
import type { User, Session } from '$lib/server/db/schema';

declare global {
  namespace App {
    interface Locals {
      user: User | null;
      session: Session | null;
    }
    interface PageState {
      openFolder?: string;   // desktop icon id of open folder overlay
      photoId?: number;      // photo_item id for lightbox (Plan 3)
    }
  }
}

export {};
```

- [ ] **Step 2: Verify auth.ts still compiles against new User/Session types**

The existing `src/lib/server/auth.ts` references `table.user` and `table.session`. Since those table names are unchanged in the new schema, it should compile. Run:

```bash
pnpm check
```

Expected: 0 errors. If there are type errors in `auth.ts`, they will reference the `user` or `session` table shape — fix by aligning field names (the new schema has `passwordHash` same as before, so no changes should be needed).

- [ ] **Step 3: Rewrite `src/hooks.server.ts`**

```typescript
import type { Handle } from '@sveltejs/kit';
import * as auth from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
  const sessionToken = event.cookies.get(auth.sessionCookieName);

  if (!sessionToken) {
    event.locals.user = null;
    event.locals.session = null;
    return resolve(event);
  }

  const { session, user } = await auth.validateSessionToken(sessionToken);

  if (session) {
    auth.setSessionTokenCookie(event, sessionToken, session.expiresAt);
  } else {
    auth.deleteSessionTokenCookie(event);
  }

  event.locals.user = user;
  event.locals.session = session;
  return resolve(event);
};
```

- [ ] **Step 4: Add root layout server file to pass user to the page**

Create `src/routes/+layout.server.ts`:

```typescript
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
  return {
    user: locals.user
  };
};
```

- [ ] **Step 5: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: auth infrastructure and App types with PageState"
```

---

## Task 4: CSS Design Tokens & Global Styles

**Files:**
- Create: `static/css/tokens.css`
- Modify: `src/app.html`

- [ ] **Step 1: Create `static/css/tokens.css`**

```css
/* ── Font faces ─────────────────────────────────────────────────────────── */

@font-face {
  font-family: 'ClashDisplay';
  src: url('/fonts/ClashDisplay-Variable.woff2') format('woff2'),
       url('/fonts/ClashDisplay-Variable.woff') format('woff'),
       url('/fonts/ClashDisplay-Variable.ttf') format('truetype');
  font-weight: 200 700;
  font-display: swap;
  font-style: normal;
}

/* ── Design tokens ──────────────────────────────────────────────────────── */

:root {
  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* Taskbar */
  --taskbar-height: 56px;
  --taskbar-margin: 8px;
  --taskbar-radius: 14px;

  /* AppWindow */
  --window-radius: 16px;
  --window-bg: rgba(255, 255, 255, 0.12);
  --window-blur: 24px;
  --window-border: rgba(255, 255, 255, 0.25);
  --window-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
  --window-titlebar-height: 44px;

  /* Glass */
  --glass-bg: rgba(0, 0, 0, 0.35);
  --glass-blur: 20px;
  --glass-border: rgba(255, 255, 255, 0.18);

  /* Text */
  --color-white: #ffffff;
  --color-text-muted: rgba(255, 255, 255, 0.6);

  /* Notes app (light panel) */
  --notes-bg: rgba(255, 255, 255, 0.65);
  --notes-text: #1a1a1a;
  --notes-text-muted: #595959;
  --notes-card-bg: #f3f5f7;

  /* Z-index layers */
  --z-wallpaper: 0;
  --z-content: 10;
  --z-overlay: 50;
  --z-taskbar: 100;

  /* Animation */
  --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}

@media (max-width: 640px) {
  :root {
    --taskbar-height: 48px;
  }
}

/* ── CSS Reset ──────────────────────────────────────────────────────────── */

*, *::before, *::after {
  box-sizing: border-box;
}

* {
  margin: 0;
}

html, body {
  height: 100%;
}

body {
  -webkit-font-smoothing: antialiased;
  font-family: 'Lexend', system-ui, sans-serif;
  overflow: hidden; /* prevent body scroll — content scrolls inside AppWindow */
}

a {
  color: inherit;
  text-decoration: none;
}

input, button, textarea, select {
  font: inherit;
}

p, h1, h2, h3, h4, h5, h6 {
  overflow-wrap: break-word;
}
```

- [ ] **Step 2: Update `src/app.html` to load the token stylesheet and Google Fonts**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="%sveltekit.assets%/favicon.png" />

    <!-- Design tokens & reset (loaded before any component styles) -->
    <link rel="stylesheet" href="/css/tokens.css" />

    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Lexend:wght@100..900&family=Funnel+Display:wght@300..800&display=swap"
      rel="stylesheet"
    />

    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
```

- [ ] **Step 3: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: CSS design tokens and global reset"
```

---

## Task 5: Static Data Files & DesktopIcon Types

**Files:**
- Create: `src/lib/types/desktop.ts`
- Create: `src/lib/data/wallpapers.json`
- Create: `src/lib/data/desktop_icons.json`
- Create: `src/lib/data/tools.json`

- [ ] **Step 1: Create `src/lib/types/desktop.ts`**

```typescript
export type SimpleIcon = {
  id: string;
  type: 'simple';
  icon: string;
  label: string;
  badge?: number;
  target: string;       // internal route or external URL
  external?: boolean;   // if true, opens in _blank
};

export type GridFolderIcon = {
  id: string;
  type: 'grid-folder';
  icon: string;
  label: string;
  badge?: number;
  children: SimpleIcon[];
};

export type ListFolderItem = {
  icon: string;
  title: string;
  subtitle?: string;
  url: string;
};

export type ListFolderIcon = {
  id: string;
  type: 'list-folder';
  icon: string;
  label: string;
  badge?: number;
  children: ListFolderItem[];
};

export type DesktopIcon = SimpleIcon | GridFolderIcon | ListFolderIcon;
```

- [ ] **Step 2: Create `src/lib/data/wallpapers.json`**

Carry over the 3 existing wallpapers. The `blurDataUrl` field is added but left empty for now — it will be populated by the script in Task 6. The 1920 WebP files already exist in `/static/wallpapers/`.

```json
[
  {
    "title": "Winter Landscape",
    "author": "Weisz-Kubínčan, Arnold Peter",
    "url": "https://unsplash.com/photos/a-painting-of-a-landscape-with-mountains-in-the-background-LaUFJjDyg88",
    "blurDataUrl": "",
    "1920": "wallpapers/weisz_kubincan_winter_landscape_1920.webp",
    "2560": "wallpapers/weisz_kubincan_winter_landscape_2560.webp",
    "3840": "wallpapers/weisz_kubincan_winter_landscape_3840.webp"
  },
  {
    "title": "Snowy Mountain",
    "author": "Joshua Earle",
    "url": "https://unsplash.com/photos/a-person-standing-on-top-of-a-snow-covered-mountain-Q_4UfP04CLc",
    "blurDataUrl": "",
    "1920": "wallpapers/joshua_earle_snowy_mountain_1920.webp",
    "2560": "wallpapers/joshua_earle_snowy_mountain_2560.webp",
    "3840": "wallpapers/joshua_earle_snowy_mountain_3840.webp"
  },
  {
    "title": "Intersection in Warsaw, Poland",
    "author": "Adam Borkowski",
    "url": "https://www.pexels.com/photo/landscape-photography-of-an-intersection-in-warsaw-poland-12301613/",
    "blurDataUrl": "",
    "1920": "wallpapers/adam_borkowski_intersection_in_warsaw_poland_1920.webp",
    "2560": "wallpapers/adam_borkowski_intersection_in_warsaw_poland_2560.webp",
    "3840": "wallpapers/adam_borkowski_intersection_in_warsaw_poland_3840.webp"
  }
]
```

- [ ] **Step 3: Create `src/lib/data/desktop_icons.json`**

The old `socials.json` entries are migrated into a grid folder. App icons are simple icons pointing at routes.

```json
[
  {
    "id": "notes",
    "type": "simple",
    "icon": "/icons/notes.svg",
    "label": "Notes",
    "target": "/notes"
  },
  {
    "id": "photos",
    "type": "simple",
    "icon": "/icons/photos.svg",
    "label": "Photos",
    "target": "/photos"
  },
  {
    "id": "music",
    "type": "simple",
    "icon": "/icons/music.svg",
    "label": "Music",
    "target": "/music"
  },
  {
    "id": "tools",
    "type": "simple",
    "icon": "/icons/tools.svg",
    "label": "Tools",
    "target": "/tools"
  },
  {
    "id": "email",
    "type": "simple",
    "icon": "/icons/mail.svg",
    "label": "tiniu@ceza.ro",
    "target": "mailto:tiniu@ceza.ro",
    "external": true
  },
  {
    "id": "socials",
    "type": "grid-folder",
    "icon": "/icons/folder.svg",
    "label": "Socials",
    "badge": 10,
    "children": [
      { "id": "instagram", "type": "simple", "icon": "/icons/instagram.svg", "label": "@cezar.ique", "target": "https://instagram.com/cezar.ique", "external": true },
      { "id": "github", "type": "simple", "icon": "/icons/github.svg", "label": "@doncezart", "target": "https://github.com/doncezart", "external": true },
      { "id": "discord", "type": "simple", "icon": "/icons/discord.svg", "label": "@doncezart", "target": "https://discordapp.com/users/462052434563563522/", "external": true },
      { "id": "tiktok", "type": "simple", "icon": "/icons/tiktok.svg", "label": "@cezar.ique", "target": "https://www.tiktok.com/@cezar.ique", "external": true },
      { "id": "facebook", "type": "simple", "icon": "/icons/facebook.svg", "label": "@doncezarr", "target": "https://www.facebook.com/doncezarr", "external": true },
      { "id": "steam", "type": "simple", "icon": "/icons/steam.svg", "label": "@doncezar", "target": "https://steamcommunity.com/id/doncezar", "external": true },
      { "id": "pinterest", "type": "simple", "icon": "/icons/pinterest.svg", "label": "@goldieczr", "target": "https://pinterest.com/goldieczr", "external": true },
      { "id": "snapchat", "type": "simple", "icon": "/icons/snapchat.svg", "label": "@parfumulafemei", "target": "https://snapchat.com/add/parfumulafemei", "external": true },
      { "id": "tumblr", "type": "simple", "icon": "/icons/tumblr.svg", "label": "@fides-et-honor", "target": "https://fides-et-honor.tumblr.com", "external": true },
      { "id": "youtube-graphic", "type": "simple", "icon": "/icons/youtube.svg", "label": "@graphic_design", "target": "https://www.youtube.com/@graphic_design", "external": true }
    ]
  }
]
```

- [ ] **Step 4: Create `src/lib/data/tools.json`**

```json
[]
```

(Empty for now. Populated in Plan 5.)

- [ ] **Step 5: Verify types compile**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: DesktopIcon types and static data files"
```

---

## Task 6: Blur Hash Generator Script

**Files:**
- Create: `scripts/generate-blur-hashes.js`

- [ ] **Step 1: Install `sharp` as a dev dependency**

```bash
cd /home/cezar/ceza.ro-site && pnpm add -D sharp
```

Expected: `+ sharp 0.x.x` in output.

- [ ] **Step 2: Create `scripts/generate-blur-hashes.js`**

```javascript
// Run with: node scripts/generate-blur-hashes.js
// Reads wallpapers.json, generates blurDataUrl for each entry, writes back.

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import sharp from 'sharp';

const wallpapersPath = new URL('../src/lib/data/wallpapers.json', import.meta.url).pathname;
const staticDir = new URL('../static/', import.meta.url).pathname;

const wallpapers = JSON.parse(readFileSync(wallpapersPath, 'utf8'));

for (const wp of wallpapers) {
  const imgPath = join(staticDir, wp['1920']);
  if (!existsSync(imgPath)) {
    console.warn(`Skipping ${wp.title} — file not found: ${imgPath}`);
    continue;
  }
  const buf = await sharp(imgPath)
    .resize(8, null, { fit: 'inside' })
    .webp({ quality: 20 })
    .toBuffer();
  wp.blurDataUrl = `data:image/webp;base64,${buf.toString('base64')}`;
  console.log(`Generated blur hash for: ${wp.title}`);
}

writeFileSync(wallpapersPath, JSON.stringify(wallpapers, null, 2) + '\n');
console.log('Done. wallpapers.json updated.');
```

- [ ] **Step 3: Add a script entry to `package.json`**

In the `"scripts"` block of `package.json`, add:

```json
"wallpapers:blur": "node scripts/generate-blur-hashes.js"
```

- [ ] **Step 4: Run the script**

```bash
cd /home/cezar/ceza.ro-site && pnpm wallpapers:blur
```

Expected output:
```
Generated blur hash for: Winter Landscape
Generated blur hash for: Snowy Mountain
Generated blur hash for: Intersection in Warsaw, Poland
Done. wallpapers.json updated.
```

After running, open `src/lib/data/wallpapers.json` and verify `blurDataUrl` fields are now non-empty base64 strings.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: blur hash generator script; populate blurDataUrl in wallpapers.json"
```

---

## Task 7: Wallpaper Component

**Files:**
- Create: `src/lib/components/Wallpaper.svelte`

- [ ] **Step 1: Create `src/lib/components/Wallpaper.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import wallpapers from '$lib/data/wallpapers.json';

  type WallpaperEntry = {
    title: string;
    author: string;
    url: string;
    blurDataUrl: string;
    '1920': string;
    '2560': string;
    '3840': string;
  };

  // Pick a random wallpaper, persist for the session
  function pickWallpaper(): WallpaperEntry {
    const stored = typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('wallpaper-index')
      : null;
    const idx = stored !== null
      ? parseInt(stored, 10)
      : Math.floor(Math.random() * wallpapers.length);
    if (stored === null && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('wallpaper-index', String(idx));
    }
    return wallpapers[idx] as WallpaperEntry;
  }

  const wp = pickWallpaper();

  // Three-pass loading state
  let pass = $state<'blur' | 'fast' | 'hires'>('blur');
  let fastUrl = $state('');
  let hiresUrl = $state('');

  onMount(() => {
    const screenW = window.innerWidth;

    // Pass 2: load 1920
    const img1 = new Image();
    img1.src = wp['1920'];
    img1.onload = () => {
      fastUrl = wp['1920'];
      pass = 'fast';

      // Pass 3: load higher res if needed
      if (screenW > 1920) {
        const src = screenW > 2560 ? wp['3840'] : wp['2560'];
        const img2 = new Image();
        img2.src = src;
        img2.onload = () => {
          hiresUrl = src;
          pass = 'hires';
        };
      }
    };
  });
</script>

<!-- Blur placeholder — always present, fades behind higher-res layers -->
<div
  class="layer blur"
  style="background-image: url({wp.blurDataUrl})"
  aria-hidden="true"
></div>

<!-- 1920 layer -->
{#if fastUrl}
  <div
    class="layer fast"
    class:visible={pass === 'fast' || pass === 'hires'}
    style="background-image: url({fastUrl})"
    aria-hidden="true"
  ></div>
{/if}

<!-- High-res layer -->
{#if hiresUrl}
  <div
    class="layer hires"
    class:visible={pass === 'hires'}
    style="background-image: url({hiresUrl})"
    aria-hidden="true"
  ></div>
{/if}

<style>
  .layer {
    position: fixed;
    inset: 0;
    z-index: var(--z-wallpaper);
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  .blur {
    filter: blur(12px);
    transform: scale(1.05); /* hide blur edge artifacts */
  }

  .fast,
  .hires {
    opacity: 0;
    transition: opacity 400ms ease;
  }

  .fast.visible,
  .hires.visible {
    opacity: 1;
  }
</style>
```

- [ ] **Step 2: Export from `$lib`**

The `src/lib/index.ts` was deleted in Task 1. Components are imported directly by path, so no barrel export is needed. Skip.

- [ ] **Step 3: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: Wallpaper component with 3-pass progressive loading"
```

---

## Task 8: Taskbar Component

**Files:**
- Create: `src/lib/components/Taskbar.svelte`

- [ ] **Step 1: Create SVG icon stubs**

The taskbar needs icon SVGs. Create minimal placeholder SVGs so the component renders. These will be replaced with real icons later — for now they're 24×24 white squares with a label path.

Create `static/icons/home.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
```

Create `static/icons/notes.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
```

Create `static/icons/photos.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
```

Create `static/icons/music.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
```

Create `static/icons/tools.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
```

Create `static/icons/bug.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8l2-2"/><path d="M8 8L6 6"/><path d="M12 4V2"/><path d="M20 12h2"/><path d="M2 12h2"/><path d="M16 16l2 2"/><path d="M8 16L6 18"/><path d="M12 20v2"/></svg>
```

- [ ] **Step 2: Create `src/lib/components/Taskbar.svelte`**

```svelte
<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';

  let { user = null }: { user: { id: string; username: string } | null } = $props();

  // Live clock
  let now = $state(new Date());
  onMount(() => {
    const id = setInterval(() => { now = new Date(); }, 1000);
    return () => clearInterval(id);
  });

  const hours = $derived(now.getHours() % 12 || 12);
  const minutes = $derived(now.getMinutes().toString().padStart(2, '0'));
  const meridiem = $derived(now.getHours() < 12 ? 'AM' : 'PM');
  const dateStr = $derived(
    now.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
  );

  // Debug mode
  let debug = $state(false);
  function toggleDebug() {
    debug = !debug;
    document.querySelectorAll<HTMLElement>('*').forEach(el => {
      if (debug) {
        el.style.setProperty('--debug-color', '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'));
      } else {
        el.style.removeProperty('--debug-color');
      }
    });
  }

  const navItems = [
    { id: 'home',   href: '/',       icon: '/icons/home.svg',   label: 'Home'   },
    { id: 'notes',  href: '/notes',  icon: '/icons/notes.svg',  label: 'Notes'  },
    { id: 'photos', href: '/photos', icon: '/icons/photos.svg', label: 'Photos' },
    { id: 'music',  href: '/music',  icon: '/icons/music.svg',  label: 'Music'  },
    { id: 'tools',  href: '/tools',  icon: '/icons/tools.svg',  label: 'Tools'  },
  ] as const;

  function isActive(href: string): boolean {
    if (href === '/') return page.url.pathname === '/';
    return page.url.pathname.startsWith(href);
  }
</script>

<nav class="taskbar glass" aria-label="App dock">
  <!-- Left: owner name -->
  <div class="side left" aria-hidden="true">
    <span>Ținiu</span>
    <span>Cezar Gabriel</span>
  </div>

  <!-- Center: app icons -->
  <div class="center" role="list">
    {#each navItems as item}
      <a
        href={item.href}
        class="app-icon"
        class:active={isActive(item.href)}
        aria-label={item.label}
        role="listitem"
      >
        <img src={item.icon} alt={item.label} width="24" height="24" />
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">{item.label}</span>
      </a>
    {/each}

    {#if user}
      <a href="/dashboard" class="app-icon" class:active={isActive('/dashboard')} aria-label="Dashboard">
        <img src="/icons/tools.svg" alt="Dashboard" width="24" height="24" />
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">Dashboard</span>
      </a>
    {/if}
  </div>

  <!-- Right: clock + debug -->
  <div class="side right" aria-hidden="true">
    <button class="debug-btn" onclick={toggleDebug} aria-label="Toggle debug mode">
      <img src="/icons/bug.svg" alt="Debug" width="16" height="16" />
    </button>
    <span>{hours}:{minutes} {meridiem}</span>
    <span>{dateStr}</span>
  </div>
</nav>

<style>
  :global(*[style*="--debug-color"]) {
    box-shadow: inset 0 0 0 2px var(--debug-color) !important;
  }

  .taskbar {
    position: fixed;
    bottom: var(--taskbar-margin);
    left: var(--taskbar-margin);
    right: var(--taskbar-margin);
    height: var(--taskbar-height);
    z-index: var(--z-taskbar);

    display: grid;
    grid-template-columns: 150px 1fr 150px;
    align-items: center;

    background: var(--glass-bg);
    backdrop-filter: blur(var(--glass-blur));
    -webkit-backdrop-filter: blur(var(--glass-blur));
    border-radius: var(--taskbar-radius);

    /* Glass edge highlight — top border gradient */
    border-top: 1px solid rgba(255, 255, 255, 0.3);

    /* Corner inner glow */
    box-shadow:
      inset 2px 2px 0 rgba(255, 255, 255, 0.08),
      inset -2px 0 0 rgba(255, 255, 255, 0.04),
      0 4px 32px rgba(0, 0, 0, 0.3);
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0 16px;
  }

  .side span {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.7);
    white-space: nowrap;
  }

  .right {
    align-items: flex-end;
    flex-direction: row;
    gap: 8px;
    justify-content: flex-end;
  }

  .center {
    display: flex;
    justify-content: center;
    gap: 4px;
    align-items: center;
  }

  .app-icon {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    transition: transform 200ms var(--ease-out), background 200ms ease;
    text-decoration: none;
  }

  .app-icon:hover {
    transform: translateY(-4px);
    background: rgba(255, 255, 255, 0.12);
  }

  .app-icon img {
    width: 24px;
    height: 24px;
  }

  /* Active dot */
  .dot {
    position: absolute;
    bottom: 3px;
    left: 50%;
    translate: -50% 0;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: white;
    opacity: 0;
    transition: opacity 200ms ease;
  }

  .app-icon.active .dot {
    opacity: 1;
  }

  /* Tooltip */
  .tooltip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    translate: -50% 0;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    padding: 4px 8px;
    border-radius: 6px;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition: opacity 150ms ease;
    border: 1px solid rgba(255, 255, 255, 0.15);
  }

  .app-icon:hover .tooltip {
    opacity: 1;
  }

  .debug-btn {
    background: none;
    border: none;
    padding: 4px;
    cursor: pointer;
    opacity: 0.5;
    transition: opacity 150ms ease;
  }

  .debug-btn:hover {
    opacity: 1;
  }

  @media (max-width: 640px) {
    .taskbar {
      display: flex;
    }

    .side.left,
    .side.right,
    .debug-btn {
      display: none;
    }

    .center {
      flex: 1;
      justify-content: space-around;
    }
  }
</style>
```

- [ ] **Step 3: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: Taskbar component with clock, app icons, hover effects, glass style"
```

---

## Task 9: Root Layout (3-Layer Shell)

**Files:**
- Modify: `src/routes/+layout.svelte`

- [ ] **Step 1: Write `src/routes/+layout.svelte`**

```svelte
<script lang="ts">
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();
</script>

<svelte:head>
  <meta name="description" content="Cezar Gabriel's personal site" />
  <meta name="robots" content="index, follow" />
  <meta name="language" content="English" />
</svelte:head>

<!-- Layer 0: Wallpaper (fixed, full-viewport) -->
<Wallpaper />

<!-- Layer 10: Page content -->
<main class="content">
  {@render children()}
</main>

<!-- Layer 100: Taskbar (always on top) -->
<Taskbar user={data.user} />

<style>
  .content {
    position: relative;
    z-index: var(--z-content);
    height: 100vh;
    /* Padding for taskbar at bottom */
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2);
  }
</style>
```

- [ ] **Step 2: Start dev server and verify visually**

```bash
cd /home/cezar/ceza.ro-site && pnpm dev
```

Navigate to `http://localhost:6969`. Expected: wallpaper visible in background (may be blurred first pass), taskbar fixed at bottom with app icon row, clock on right, name on left.

- [ ] **Step 3: Stop dev server and verify TypeScript**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: root layout 3-layer shell (wallpaper + content + taskbar)"
```

---

## Task 10: AppWindow Component

**Files:**
- Create: `src/lib/components/AppWindow.svelte`

- [ ] **Step 1: Create `src/lib/components/AppWindow.svelte`**

```svelte
<script lang="ts">
  import { goto } from '$app/navigation';
  import { onNavigate } from '$app/navigation';
  import type { Snippet } from 'svelte';

  let {
    title,
    icon,
    accentColor,
    children
  }: {
    title: string;
    icon?: string;
    accentColor?: string;
    children: Snippet;
  } = $props();

  let isClosing = $state(false);

  // Hold navigation for 200ms to let the close animation play
  onNavigate(() => {
    return new Promise<void>(resolve => {
      isClosing = true;
      setTimeout(resolve, 200);
    });
  });

  function close() {
    goto('/');
  }
</script>

<div class="window" class:closing={isClosing} aria-modal="true" role="dialog" aria-label={title}>
  <!-- Title bar -->
  <header class="titlebar" style={accentColor ? `background: ${accentColor}` : ''}>
    {#if icon}
      <img src={icon} alt="" class="titlebar-icon" width="16" height="16" aria-hidden="true" />
    {/if}
    <span class="titlebar-title">{title}</span>
    <button class="close-btn" onclick={close} aria-label="Close {title}">
      <span class="close-desktop" aria-hidden="true">✕</span>
      <span class="close-mobile" aria-hidden="true">Done</span>
    </button>
  </header>

  <!-- Scrollable content area -->
  <div class="body">
    {@render children()}
  </div>
</div>

<style>
  .window {
    position: fixed;
    left: 16px;
    right: 16px;
    top: 8px;
    bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 8px);
    z-index: var(--z-content);

    display: flex;
    flex-direction: column;
    border-radius: var(--window-radius);
    overflow: hidden;

    background: var(--window-bg);
    backdrop-filter: blur(var(--window-blur));
    -webkit-backdrop-filter: blur(var(--window-blur));
    border-top: 1px solid var(--window-border);
    box-shadow: var(--window-shadow);

    /* Mount animation */
    animation: window-in 350ms var(--spring) both;
  }

  .window.closing {
    animation: window-out 200ms var(--ease-out) both;
  }

  @keyframes window-in {
    from {
      transform: translateY(60px) scale(0.97);
      opacity: 0;
    }
    to {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
  }

  @keyframes window-out {
    from {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    to {
      transform: translateY(60px) scale(0.97);
      opacity: 0;
    }
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--window-titlebar-height);
    padding: 0 16px;
    background: rgba(0, 0, 0, 0.15);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .titlebar-icon {
    opacity: 0.8;
  }

  .titlebar-title {
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    color: white;
    flex: 1;
  }

  .close-btn {
    background: none;
    border: none;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.7);
    font-size: 14px;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.15);
    color: white;
  }

  .close-mobile {
    display: none;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    white-space: nowrap;
    width: auto;
  }

  .body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
  }

  /* Mobile: full-screen sheet */
  @media (max-width: 640px) {
    .window {
      left: 0;
      right: 0;
      top: 0;
      bottom: 0;
      border-radius: 0;
    }

    .close-desktop {
      display: none;
    }

    .close-mobile {
      display: flex;
    }

    .close-btn {
      width: auto;
      padding: 0 8px;
    }
  }
</style>
```

- [ ] **Step 2: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: AppWindow component with spring animation and onNavigate exit"
```

---

## Task 11: Desktop Icon Components

**Files:**
- Create: `src/lib/components/DesktopIcon.svelte`
- Create: `src/lib/components/GridFolderOverlay.svelte`
- Create: `src/lib/components/ListFolderOverlay.svelte`

- [ ] **Step 1: Create placeholder SVG icons needed by the socials folder**

Create these files (minimal SVG placeholders — replace with real icons later):

`static/icons/folder.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="rgba(255,255,255,0.8)" stroke="none"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
```

`static/icons/mail.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/></svg>
```

`static/icons/instagram.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="white"/></svg>
```

For the remaining social icons (`github`, `discord`, `tiktok`, `facebook`, `steam`, `pinterest`, `snapchat`, `tumblr`, `youtube`), create identical placeholder SVGs as `static/icons/<name>.svg` — a white 64×64 rounded square with the first letter of the name as a placeholder. Example for `github.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="rgba(255,255,255,0.15)"/><text x="32" y="42" text-anchor="middle" font-size="28" font-family="sans-serif" fill="white">G</text></svg>
```

Create all remaining icons using this pattern (D for discord, T for tiktok, F for facebook, S for steam, P for pinterest, Sn for snapchat, Tu for tumblr, Y for youtube).

- [ ] **Step 2: Create `src/lib/components/GridFolderOverlay.svelte`**

```svelte
<script lang="ts">
  import type { SimpleIcon } from '$lib/types/desktop';

  let {
    id,
    label,
    children,
    onclose
  }: {
    id: string;
    label: string;
    children: SimpleIcon[];
    onclose: () => void;
  } = $props();
</script>

<!-- Backdrop -->
<button class="backdrop" onclick={onclose} aria-label="Close folder" tabindex="-1"></button>

<!-- Overlay panel -->
<div class="overlay" role="dialog" aria-label="{label} folder" aria-modal="true">
  <header class="header">
    <span class="title">{label}</span>
    <button class="close" onclick={onclose} aria-label="Close">✕</button>
  </header>

  <div class="grid">
    {#each children as icon}
      {#if icon.external}
        <a
          href={icon.target}
          class="icon"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={icon.label}
        >
          <img src={icon.icon} alt={icon.label} class="icon-img" />
          <span class="icon-label">{icon.label}</span>
        </a>
      {:else}
        <a href={icon.target} class="icon" aria-label={icon.label}>
          <img src={icon.icon} alt={icon.label} class="icon-img" />
          <span class="icon-label">{icon.label}</span>
        </a>
      {/if}
    {/each}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-overlay);
    background: rgba(0, 0, 0, 0.4);
    border: none;
    cursor: default;
  }

  .overlay {
    position: fixed;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    z-index: calc(var(--z-overlay) + 1);

    background: rgba(20, 20, 20, 0.75);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 16px;
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);

    min-width: 320px;
    max-width: min(560px, calc(100vw - 48px));
    padding: 0 0 16px;

    animation: folder-in 350ms var(--spring) both;
  }

  @keyframes folder-in {
    from { transform: translateY(40px) scale(0.95); opacity: 0; }
    to   { transform: translateY(0) scale(1); opacity: 1; }
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .title {
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    color: white;
  }

  .close {
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    font-size: 14px;
    cursor: pointer;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 150ms ease;
  }

  .close:hover {
    background: rgba(255, 255, 255, 0.12);
    color: white;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 16px;
  }

  .icon {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 4px;
    border-radius: 10px;
    text-decoration: none;
    transition: background 150ms ease;
  }

  .icon:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .icon-img {
    width: 48px;
    height: 48px;
    border-radius: 10px;
  }

  .icon-label {
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.8);
    text-align: center;
    word-break: break-word;
    max-width: 60px;
    line-height: 1.3;
  }
</style>
```

- [ ] **Step 3: Create `src/lib/components/ListFolderOverlay.svelte`**

```svelte
<script lang="ts">
  import type { ListFolderItem } from '$lib/types/desktop';

  let {
    id,
    label,
    children,
    onclose
  }: {
    id: string;
    label: string;
    children: ListFolderItem[];
    onclose: () => void;
  } = $props();
</script>

<!-- Backdrop -->
<button class="backdrop" onclick={onclose} aria-label="Close folder" tabindex="-1"></button>

<!-- Overlay panel -->
<div class="overlay" role="dialog" aria-label="{label} folder" aria-modal="true">
  <header class="header">
    <span class="title">{label}</span>
    <button class="close" onclick={onclose} aria-label="Close">✕</button>
  </header>

  <ul class="list" role="list">
    {#each children as item}
      <li>
        <a
          href={item.url}
          class="row"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="{item.title} — {item.subtitle ?? ''}"
        >
          <img src={item.icon} alt="" class="row-icon" aria-hidden="true" />
          <div class="row-text">
            <span class="row-title">{item.title}</span>
            {#if item.subtitle}
              <span class="row-subtitle">{item.subtitle}</span>
            {/if}
          </div>
          <span class="arrow" aria-hidden="true">↗</span>
        </a>
      </li>
    {/each}
  </ul>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-overlay);
    background: rgba(0, 0, 0, 0.4);
    border: none;
    cursor: default;
  }

  .overlay {
    position: fixed;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    z-index: calc(var(--z-overlay) + 1);

    background: rgba(20, 20, 20, 0.75);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 16px;
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);

    width: min(400px, calc(100vw - 48px));
    max-height: 60vh;
    overflow-y: auto;

    animation: folder-in 350ms var(--spring) both;
  }

  @keyframes folder-in {
    from { transform: translateY(40px) scale(0.95); opacity: 0; }
    to   { transform: translateY(0) scale(1); opacity: 1; }
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    position: sticky;
    top: 0;
    background: rgba(20, 20, 20, 0.8);
    backdrop-filter: blur(8px);
  }

  .title {
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    color: white;
  }

  .close {
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    font-size: 14px;
    cursor: pointer;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 150ms ease;
  }

  .close:hover {
    background: rgba(255, 255, 255, 0.12);
    color: white;
  }

  .list {
    list-style: none;
    padding: 8px 0;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    text-decoration: none;
    transition: background 150ms ease;
  }

  .row:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  .row-icon {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    flex-shrink: 0;
  }

  .row-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .row-title {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 400;
    color: white;
  }

  .row-subtitle {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.5);
  }

  .arrow {
    font-size: 14px;
    color: rgba(255, 255, 255, 0.4);
  }
</style>
```

- [ ] **Step 4: Create `src/lib/components/DesktopIcon.svelte`**

```svelte
<script lang="ts">
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import type { DesktopIcon } from '$lib/types/desktop';
  import GridFolderOverlay from './GridFolderOverlay.svelte';
  import ListFolderOverlay from './ListFolderOverlay.svelte';

  let { icon }: { icon: DesktopIcon } = $props();

  function openFolder() {
    pushState('', { openFolder: icon.id });
  }

  function closeFolder() {
    history.back();
  }

  const isOpen = $derived(page.state.openFolder === icon.id);
</script>

<!-- Simple icon -->
{#if icon.type === 'simple'}
  {#if icon.external}
    <a
      href={icon.target}
      class="cell"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={icon.label}
    >
      <div class="icon-wrap">
        <img src={icon.icon} alt={icon.label} class="icon-img" />
        {#if icon.badge !== undefined}
          <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
        {/if}
      </div>
      <span class="label">{icon.label}</span>
    </a>
  {:else}
    <a href={icon.target} class="cell" aria-label={icon.label}>
      <div class="icon-wrap">
        <img src={icon.icon} alt={icon.label} class="icon-img" />
        {#if icon.badge !== undefined}
          <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
        {/if}
      </div>
      <span class="label">{icon.label}</span>
    </a>
  {/if}

<!-- Grid folder -->
{:else if icon.type === 'grid-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label} folder" aria-expanded={isOpen}>
    <div class="icon-wrap">
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      {#if icon.badge !== undefined}
        <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
      {/if}
    </div>
    <span class="label">{icon.label}</span>
  </button>

  {#if isOpen}
    <GridFolderOverlay
      id={icon.id}
      label={icon.label}
      children={icon.children}
      onclose={closeFolder}
    />
  {/if}

<!-- List folder -->
{:else if icon.type === 'list-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label} folder" aria-expanded={isOpen}>
    <div class="icon-wrap">
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      {#if icon.badge !== undefined}
        <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
      {/if}
    </div>
    <span class="label">{icon.label}</span>
  </button>

  {#if isOpen}
    <ListFolderOverlay
      id={icon.id}
      label={icon.label}
      children={icon.children}
      onclose={closeFolder}
    />
  {/if}
{/if}

<style>
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 80px;
    padding: 8px 4px;
    border-radius: 12px;
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: background 150ms ease;
    -webkit-tap-highlight-color: transparent;
  }

  .cell:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .cell:active {
    background: rgba(255, 255, 255, 0.2);
    transform: scale(0.95);
  }

  .icon-wrap {
    position: relative;
    width: 64px;
    height: 64px;
  }

  .icon-img {
    width: 64px;
    height: 64px;
    border-radius: 14px;
    display: block;
  }

  .badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #ff3b30;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 600;
    min-width: 18px;
    height: 18px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    border: 2px solid rgba(0, 0, 0, 0.3);
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: white;
    text-align: center;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
    line-height: 1.3;
    word-break: break-word;
    max-width: 72px;
  }
</style>
```

- [ ] **Step 5: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: DesktopIcon, GridFolderOverlay, ListFolderOverlay with shallow routing"
```

---

## Task 12: Home Page

**Files:**
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Write `src/routes/+page.svelte`**

```svelte
<script lang="ts">
  import DesktopIcon from '$lib/components/DesktopIcon.svelte';
  import type { LayoutData } from '../.svelte-kit/types/src/routes/$types';
  import icons from '$lib/data/desktop_icons.json';
  import wallpapers from '$lib/data/wallpapers.json';
  import type { DesktopIcon as DesktopIconType } from '$lib/types/desktop';

  // The wallpaper index is set in Wallpaper.svelte via sessionStorage.
  // We read it here to show credits.
  function getCurrentWallpaper() {
    if (typeof sessionStorage === 'undefined') return wallpapers[0];
    const idx = parseInt(sessionStorage.getItem('wallpaper-index') ?? '0', 10);
    return wallpapers[idx] ?? wallpapers[0];
  }

  const wp = getCurrentWallpaper();
  const desktopIcons = icons as DesktopIconType[];
</script>

<svelte:head>
  <title>Cezar Gabriel</title>
  <meta name="title" content="ceza.ro — Cezar Gabriel" />
</svelte:head>

<div class="desktop">
  <!-- Desktop icon grid -->
  <section class="icon-grid" aria-label="Desktop">
    {#each desktopIcons as icon}
      <DesktopIcon {icon} />
    {/each}
  </section>

  <!-- Wallpaper credits -->
  <footer class="credits">
    <a href={wp.url} target="_blank" rel="noopener noreferrer" class="credits-link">
      '{wp.title}' by {wp.author}
    </a>
  </footer>
</div>

<style>
  .desktop {
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 16px;
  }

  .icon-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, 80px);
    gap: 8px;
    width: fit-content;
    max-width: calc(100vw - 32px);
  }

  .credits {
    position: absolute;
    bottom: 8px;
    right: 8px;
  }

  .credits-link {
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.5);
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
    text-decoration: none;
  }

  .credits-link:hover {
    color: rgba(255, 255, 255, 0.8);
  }

  /* Mobile: icon grid fills screen like iOS launcher */
  @media (max-width: 640px) {
    .icon-grid {
      grid-template-columns: repeat(4, 1fr);
      width: 100%;
      max-width: 100%;
    }
  }
</style>
```

- [ ] **Step 2: Start dev server and verify the home page**

```bash
pnpm dev
```

Navigate to `http://localhost:6969`. Expected:
- Wallpaper visible
- Taskbar at bottom
- Desktop icons visible (notes, photos, music, tools, email, socials folder)
- Clicking the Socials folder opens the glass overlay with social icons
- Back button closes the folder
- Wallpaper credits in bottom-right corner

- [ ] **Step 3: Verify TypeScript**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: home page desktop icon grid with wallpaper credits"
```

---

## Task 13: Login Page & Auth Actions

**Files:**
- Create: `src/routes/login/+page.svelte`
- Create: `src/routes/login/+page.server.ts`

- [ ] **Step 1: Create `src/routes/login/+page.server.ts`**

```typescript
import { fail, redirect } from '@sveltejs/kit';
import * as auth from '$lib/server/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verify } from '@node-rs/argon2';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  if (locals.user) throw redirect(302, '/dashboard');
  return {};
};

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const data = await request.formData();
    const username = data.get('username');
    const password = data.get('password');

    if (typeof username !== 'string' || typeof password !== 'string') {
      return fail(400, { error: 'Invalid input' });
    }

    const [found] = await db.select().from(user).where(eq(user.username, username)).limit(1);

    if (!found) {
      return fail(400, { error: 'Invalid username or password' });
    }

    const valid = await verify(found.passwordHash, password);
    if (!valid) {
      return fail(400, { error: 'Invalid username or password' });
    }

    const token = auth.generateSessionToken();
    await auth.createSession(token, found.id);
    auth.setSessionTokenCookie({ cookies } as any, token, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30));

    throw redirect(302, '/dashboard');
  }
};
```

- [ ] **Step 2: Create `src/routes/login/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import { enhance } from '$app/forms';
  import type { ActionData } from './$types';

  let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
  <title>Login — ceza.ro</title>
</svelte:head>

<AppWindow title="Login" icon="/icons/tools.svg">
  <div class="login-body">
    <form method="POST" use:enhance>
      <h1>Sign in</h1>

      {#if form?.error}
        <p class="error" role="alert">{form.error}</p>
      {/if}

      <label>
        <span>Username</span>
        <input
          type="text"
          name="username"
          autocomplete="username"
          required
          aria-required="true"
        />
      </label>

      <label>
        <span>Password</span>
        <input
          type="password"
          name="password"
          autocomplete="current-password"
          required
          aria-required="true"
        />
      </label>

      <button type="submit">Sign in</button>
    </form>
  </div>
</AppWindow>

<style>
  .login-body {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 32px;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    max-width: 320px;
  }

  h1 {
    font-family: 'Lexend', sans-serif;
    font-size: 20px;
    font-weight: 400;
    color: white;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  label span {
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.7);
  }

  input {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 8px;
    padding: 10px 12px;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    outline: none;
    transition: border-color 150ms ease;
  }

  input:focus {
    border-color: rgba(255, 255, 255, 0.5);
  }

  button[type="submit"] {
    background: white;
    color: black;
    border: none;
    border-radius: 8px;
    padding: 10px 16px;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 150ms ease;
    margin-top: 8px;
  }

  button[type="submit"]:hover {
    opacity: 0.85;
  }

  .error {
    background: rgba(255, 59, 48, 0.15);
    border: 1px solid rgba(255, 59, 48, 0.4);
    border-radius: 8px;
    padding: 8px 12px;
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: #ff6b6b;
  }
</style>
```

- [ ] **Step 3: Verify the `setSessionTokenCookie` signature in `auth.ts`**

Open `src/lib/server/auth.ts` and check the signature of `setSessionTokenCookie`. If it takes a full `RequestEvent` rather than `{ cookies }`, update the login action call:

```typescript
// If auth.ts signature is setSessionTokenCookie(event: RequestEvent, token: string, expiresAt: Date)
// change the call in +page.server.ts to:
auth.setSessionTokenCookie(event, token, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30));
// where event is the full event object passed to the action:
// export const actions: Actions = { default: async (event) => { ... } }
```

Adjust accordingly so it compiles.

- [ ] **Step 4: Verify**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: login page and auth actions"
```

---

## Task 14: Dashboard Auth Guard & Stub

**Files:**
- Create: `src/routes/dashboard/+layout.server.ts`
- Create: `src/routes/dashboard/+layout.svelte`
- Create: `src/routes/dashboard/+page.svelte`

- [ ] **Step 1: Create `src/routes/dashboard/+layout.server.ts`**

```typescript
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
  if (!locals.user) throw redirect(302, '/login');
  return { user: locals.user };
};
```

- [ ] **Step 2: Create `src/routes/dashboard/+layout.svelte`**

```svelte
<script lang="ts">
  import type { LayoutData } from './$types';
  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();
</script>

<div class="dashboard">
  <nav class="sidebar">
    <div class="sidebar-header">
      <span class="site-name">ceza.ro admin</span>
      <span class="user">{data.user.username}</span>
    </div>
    <ul class="nav-list" role="list">
      <li><a href="/dashboard/posts">Posts</a></li>
      <li><a href="/dashboard/photos">Photos</a></li>
      <li><a href="/dashboard/music">Music</a></li>
      <li><a href="/login" class="logout">Log out</a></li>
    </ul>
  </nav>
  <main class="content">
    {@render children()}
  </main>
</div>

<style>
  .dashboard {
    position: relative;
    z-index: var(--z-content);
    display: flex;
    height: 100vh;
    background: #f5f5f5;
  }

  .sidebar {
    width: 200px;
    background: white;
    border-right: 1px solid #e5e5e5;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    padding: 16px 0;
  }

  .sidebar-header {
    padding: 0 16px 16px;
    border-bottom: 1px solid #e5e5e5;
    margin-bottom: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .site-name {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 500;
    color: #111;
  }

  .user {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    color: #888;
  }

  .nav-list {
    list-style: none;
    padding: 0;
    flex: 1;
  }

  .nav-list a {
    display: block;
    padding: 8px 16px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: #333;
    text-decoration: none;
    transition: background 150ms ease;
    border-radius: 6px;
    margin: 2px 8px;
  }

  .nav-list a:hover {
    background: #f0f0f0;
  }

  .logout {
    color: #cc0000 !important;
  }

  .content {
    flex: 1;
    overflow-y: auto;
    padding: 32px;
  }
</style>
```

- [ ] **Step 3: Create `src/routes/dashboard/+page.svelte`**

```svelte
<p style="font-family: Lexend; color: #333">Select a section from the sidebar.</p>
```

- [ ] **Step 4: Verify the auth guard works**

```bash
pnpm dev
```

Navigate to `http://localhost:6969/dashboard` in an unauthenticated browser session. Expected: redirect to `/login`. Navigate to `/login`, enter any credentials (will fail since no users exist yet — that's expected).

- [ ] **Step 5: Verify TypeScript**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: dashboard auth guard and layout stub"
```

---

## Task 15: App Stub Routes (Notes, Photos, Music, Tools)

These stubs ensure the taskbar links and desktop icons work end-to-end. Full content is added in Plans 2–5.

**Files:**
- Modify: `src/routes/notes/+page.server.ts` (redirect only, already exists)
- Create: `src/routes/notes/[lang]/+layout.server.ts` (stub)
- Create: `src/routes/notes/[lang]/+layout.svelte` (stub)
- Create: `src/routes/notes/[lang]/+page.server.ts` (stub)
- Create: `src/routes/notes/[lang]/+page.svelte`
- Create: `src/routes/notes/[lang]/[slug]/+page.server.ts` (stub)
- Create: `src/routes/notes/[lang]/[slug]/+page.svelte`
- Create: `src/routes/photos/+page.svelte`
- Create: `src/routes/music/+page.svelte`
- Create: `src/routes/tools/+page.svelte`

- [ ] **Step 1: Notes redirect (verify unchanged)**

`src/routes/notes/+page.server.ts` should already contain:

```typescript
import { redirect } from '@sveltejs/kit';

export const load = () => {
  throw redirect(307, '/notes/en/');
};
```

Verify and create/update if missing.

- [ ] **Step 2: Create `src/routes/notes/[lang]/+layout.server.ts`**

```typescript
import type { LayoutServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: LayoutServerLoad = ({ params }) => {
  return { lang: params.lang };
};
```

- [ ] **Step 3: Create `src/routes/notes/[lang]/+layout.svelte`**

```svelte
<script lang="ts">
  let { children } = $props();
</script>
{@render children()}
```

- [ ] **Step 4: Create `src/routes/notes/[lang]/+page.server.ts`**

```typescript
import type { PageServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: PageServerLoad = ({ params }) => {
  return { posts: [], lang: params.lang };
};
```

- [ ] **Step 5: Create `src/routes/notes/[lang]/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<svelte:head><title>Notes — ceza.ro</title></svelte:head>
<AppWindow title="Notes" icon="/icons/notes.svg">
  <div style="padding: 32px; color: white; font-family: Lexend">Notes coming in Plan 2.</div>
</AppWindow>
```

- [ ] **Step 6: Create `src/routes/notes/[lang]/[slug]/+page.server.ts`**

```typescript
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: PageServerLoad = () => {
  throw error(501, 'Not implemented yet');
};
```

- [ ] **Step 7: Create `src/routes/notes/[lang]/[slug]/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<AppWindow title="Note" icon="/icons/notes.svg">
  <div style="padding: 32px; color: white; font-family: Lexend">Note view coming in Plan 2.</div>
</AppWindow>
```

- [ ] **Step 8: Create `src/routes/photos/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<svelte:head><title>Photos — ceza.ro</title></svelte:head>
<AppWindow title="Photos" icon="/icons/photos.svg">
  <div style="padding: 32px; color: white; font-family: Lexend">Photos coming in Plan 3.</div>
</AppWindow>
```

- [ ] **Step 9: Create `src/routes/music/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<svelte:head><title>Music — ceza.ro</title></svelte:head>
<AppWindow title="Music" icon="/icons/music.svg">
  <div style="padding: 32px; color: white; font-family: Lexend">Music coming in Plan 4.</div>
</AppWindow>
```

- [ ] **Step 10: Create `src/routes/tools/+page.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<svelte:head><title>Tools — ceza.ro</title></svelte:head>
<AppWindow title="Tools" icon="/icons/tools.svg">
  <div style="padding: 32px; color: white; font-family: Lexend">Tools coming in Plan 5.</div>
</AppWindow>
```

- [ ] **Step 11: Full end-to-end smoke test**

```bash
pnpm dev
```

Verify each of these works:
1. `/` — home with icons, wallpaper, taskbar
2. Click Notes icon on desktop → navigates to `/notes/en`, sees AppWindow animate in, close button returns to `/`
3. Click Photos icon → `/photos`, AppWindow visible
4. Click Music icon → `/music`, AppWindow visible
5. Click Tools icon → `/tools`, AppWindow visible
6. Click Socials folder icon → overlay opens with social icons, back button closes
7. Taskbar clock is ticking
8. `/dashboard` redirects to `/login`

- [ ] **Step 12: Final TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 13: Commit**

```bash
git add -A && git commit -m "feat: stub routes for notes, photos, music, tools — AppWindow end-to-end working"
```

---

## Self-Review

**Spec coverage check:**

| Spec section | Covered? |
|---|---|
| Shell 3-layer stack | ✅ Task 9 |
| App.PageState (`openFolder`, `photoId`) | ✅ Task 3 |
| Route map (all routes) | ✅ Task 15 (stubs for plans 2-5) |
| Wallpaper progressive 3-pass | ✅ Task 7 |
| Wallpaper sessionStorage persistence | ✅ Task 7 |
| Wallpaper blur hash script | ✅ Task 6 |
| Wallpaper credits | ✅ Task 12 |
| Taskbar glass + edge highlight + corner glow | ✅ Task 8 |
| Taskbar icon hover (lift + dot + tooltip) | ✅ Task 8 |
| Taskbar clock 12h | ✅ Task 8 |
| Taskbar debug mode | ✅ Task 8 |
| Taskbar mobile collapse | ✅ Task 8 |
| Desktop icon types (simple, grid-folder, list-folder) | ✅ Task 11 |
| Desktop icon shallow routing for folders | ✅ Task 11 |
| Desktop icon badges | ✅ Task 11 |
| Desktop mobile 4×N grid | ✅ Task 12 |
| Socials migrated to grid folder | ✅ Task 5 (desktop_icons.json) |
| `desktop_icons.json` config | ✅ Task 5 |
| `wallpapers.json` with blurDataUrl | ✅ Task 5 + Task 6 |
| `tools.json` stub | ✅ Task 5 |
| DesktopIcon TS types | ✅ Task 5 |
| AppWindow glass + border + shadow | ✅ Task 10 |
| AppWindow spring mount animation | ✅ Task 10 |
| AppWindow onNavigate unmount | ✅ Task 10 |
| AppWindow mobile full-screen sheet | ✅ Task 10 |
| AppWindow "Done" close label on mobile | ✅ Task 10 |
| Fresh DB schema (all tables) | ✅ Task 2 |
| Auth infrastructure (hooks, session) | ✅ Task 3 |
| Login page with AppWindow | ✅ Task 13 |
| Dashboard auth guard | ✅ Task 14 |
| Dashboard opaque background | ✅ Task 14 |
| Dashboard sidebar nav | ✅ Task 14 |
| CSS tokens (all variables) | ✅ Task 4 |
| No `// @ts-nocheck` | ✅ All files written with proper TS |
| `$app/state` not `$app/stores` | ✅ All files use `$app/state` |
| Notes (full) | 🔲 Plan 2 |
| Photos (full) | 🔲 Plan 3 |
| Music (full) | 🔲 Plan 4 |
| Tools + Dashboard CRUD | 🔲 Plan 5 |

No placeholder patterns found. Type names are consistent throughout (`DesktopIcon`, `SimpleIcon`, `GridFolderIcon`, `ListFolderIcon`, `ListFolderItem`).

One thing to fix before running: `setSessionTokenCookie` in `auth.ts` needs verification of its exact signature in Task 13 Step 3 — this is explicitly called out, not a silent placeholder.
