# ceza.ro Dashboard — Design Spec
**Date:** 2026-05-14
**Status:** Approved for implementation

---

## Overview

A full content-management dashboard for ceza.ro, living at `/dashboard`. It is the single admin interface for every data-driven section of the site: notes, media, music, desktop icons, and wallpapers. It uses the same `<AppWindow>` shell as all public routes — title bar at the top, floating taskbar below, wallpaper visible behind — with a two-column split layout inside: a persistent sidebar on the left and a scrollable content panel on the right.

Auth is enforced by SvelteKit's layout server guard. Unauthenticated users are redirected to `/login`. Credentials are stored in the database (never hardcoded). A Docker Compose file provides the local Postgres instance on port `5437`.

---

## 1. Infrastructure

### Docker Compose

A `compose.yml` at the repository root provides the local development database. It replaces the current `db:start` script target (which points to an external IP).

```yaml
services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: cezarosite
      POSTGRES_PASSWORD: cezarosite
      POSTGRES_DB: cezarosite
    ports:
      - "5437:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

`DATABASE_URL` in `.env` becomes:
```
DATABASE_URL="postgres://cezarosite:cezarosite@localhost:5437/cezarosite"
```

The `db:start` script in `package.json` is updated to `docker compose up -d`.

`.env` is git-ignored. `.env.example` is committed with placeholder values only.

### R2 File Storage

All user-uploaded files (wallpaper images, media photos/videos, song thumbnails) go to a Cloudflare R2 bucket. The server-side upload flow uses a **presigned URL** pattern:

1. Client requests a presigned PUT URL from a SvelteKit server action, providing the filename and content-type.
2. Server validates the request, generates the presigned URL via the R2 S3-compatible API using `@aws-sdk/s3-request-presigner`.
3. Client uploads directly to R2 using the presigned URL (no file bytes touch the SvelteKit server).
4. Client sends the resulting public URL back to the server to persist in the database.

Required environment variables (all in `.env`, documented in `.env.example`):
```
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=   # e.g. https://pub-xxx.r2.dev
```

No R2 credentials are ever sent to the client.

---

## 2. Auth

### Route Protection

`src/routes/dashboard/+layout.server.ts` remains the single auth guard:

```typescript
import { redirect } from '@sveltejs/kit';
export const load: LayoutServerLoad = ({ locals }) => {
  if (!locals.user) throw redirect(302, '/login');
  return { user: locals.user };
};
```

All sub-routes under `/dashboard/**` inherit this protection automatically.

### Login Route (`/login`)

Unchanged from current implementation. Form actions:
- `?/login` — validates username/password against the `user` table (argon2 hash comparison via `@node-rs/argon2`, matching current auth implementation), creates a session, sets the cookie, redirects to `/dashboard`.
- `?/logout` — invalidates the session, deletes the cookie, redirects to `/login`.

The logout action lives on `/login/+page.server.ts` and is called from the dashboard sidebar via a `<form method="POST" action="/login?/logout">` button.

### User Seeding

No UI for creating users — single-user system. A `scripts/seed-user.js` script creates the admin account:

```
node scripts/seed-user.js --username <name> --password <secret>
```

The script hashes the password with `@node-rs/argon2` (same library as `login/+page.server.ts`), generates a random user id with `crypto.randomUUID()`, inserts into the `user` table, and exits. Running it a second time with the same username updates the password hash. Documented in README.

---

## 3. AppWindow Shell

```svelte
<AppWindow title="Dashboard" icon="/icons/profile.svg">
  <!-- two-column layout here -->
</AppWindow>
```

The AppWindow is unchanged. The dashboard uses its `body` slot for its own internal layout.

### Internal Layout

```
┌──────────────────────────────────────────────────┐
│ [👤] Dashboard                               [✕] │  44px title bar
├──────────┬───────────────────────────────────────┤
│          │                                       │
│ Sidebar  │  Content panel                        │
│  200px   │  rgba(255,255,255,0.65)               │
│  fixed   │  scrollable                           │
│          │                                       │
└──────────┴───────────────────────────────────────┘
```

**Sidebar** (`200px`, `flex-shrink: 0`):
- Background: `rgba(0, 0, 0, 0.04)` — barely tinted, reads as light grey against the white-ish content panel
- Right border: `1px solid rgba(0, 0, 0, 0.08)`
- Top section: site label `ceza.ro` + logged-in username (small, muted)
- Nav items: icon (20px, from `/icons/`) + label, active item highlighted with `background: rgba(0,0,0,0.07)`
- Bottom: logout button (red label, `color: #cc2200`)
- Font: Lexend, 13px

**Content panel** (fills remaining width):
- Background: `rgba(255, 255, 255, 0.65)` — same as Notes inner panel
- `overflow-y: auto` — scrolls independently
- Padding: `32px` desktop, `20px` mobile
- Dark text (`color: #1a1a1a`)

### Mobile (< 640px)

Sidebar hides. A `☰` hamburger icon appears at the left of the AppWindow title bar (injected via a `showMenu` prop on a wrapper component, not inside AppWindow itself). Tapping it opens the sidebar as a slide-in overlay (`position: absolute; left: 0; top: 0; height: 100%; width: 240px; z-index: 20`) with a semi-transparent backdrop. Tapping a nav item or the backdrop closes it.

The hamburger uses `$state` in the dashboard `+layout.svelte` — no separate store needed.

---

## 4. Sidebar Navigation

| Icon | Label | Route |
|---|---|---|
| `/icons/notes.svg` | Notes | `/dashboard/notes` |
| `/icons/photos.svg` | Media | `/dashboard/media` |
| `/icons/music.svg` | Music | `/dashboard/music` |
| `/icons/home.svg` | Desktop | `/dashboard/desktop` |
| `/icons/star-true.svg` | Overview | `/dashboard` |

Active route detection: `page.url.pathname.startsWith(item.href)` (except `/dashboard` which matches exactly).

---

## 5. Overview Page (`/dashboard`)

A summary page. Two rows:

**Stats row** — four cards in a flex row (wrap on mobile):
- Total posts (count from `post` table)
- Total media items (count from `photo_item` table)
- Total songs (count from `song` table)
- Total wallpapers (count from `wallpapers.json` length)

Each card: label + large number, `background: rgba(0,0,0,0.04)`, `border-radius: 10px`, `padding: 16px 20px`.

**Quick actions row** — three buttons:
- "New post" → navigates to `/dashboard/notes/new`
- "Upload media" → navigates to `/dashboard/media`
- "Add song" → navigates to `/dashboard/music/new`

The overview loads counts in `+page.server.ts` via a single Drizzle query per table using `count()`.

---

## 6. Notes Section (`/dashboard/notes`)

### Route Structure

```
/dashboard/notes              → post list
/dashboard/notes/new          → create post
/dashboard/notes/[slug]       → edit post
```

### Post List (`/dashboard/notes`)

A table with columns: Title, Language, Category, Date, Highlighted (boolean badge), Actions (Edit / Delete). Rows are sorted by date descending. Delete is a `<form method="POST" action="?/delete">` with a `slug` hidden input — no JavaScript required, but a `use:enhance` progressive enhancement adds a confirmation dialog.

Filtering row above the table: language segmented control (EN / RO / all), category dropdown, search input (client-side filter on title). These are purely `$state` driven — no server round-trip on filter change.

### Post Editor (`/dashboard/notes/new` and `/dashboard/notes/[slug]`)

A full-page two-panel split:

```
┌─────────────────────────────────────────────────┐
│ ← Back to posts          [Raw] [Preview] [Save] │  editor toolbar (44px)
├──────────────┬──────────────────────────────────┤
│              │                                  │
│  Metadata    │  Editor / Preview                │
│  panel       │                                  │
│  (280px)     │                                  │
│              │                                  │
└──────────────┴──────────────────────────────────┘
```

**Metadata panel** (left, `280px`, scrollable):
- Slug (auto-generated from title, editable)
- Language (select: `en` / `ro`)
- Category (text input with datalist of existing categories)
- Subcategory (optional text input)
- Description (textarea, ~3 lines)
- Thumbnail URL (text input + small preview image if set)
- Date (date picker, defaults to now)
- Highlighted toggle (checkbox styled as a toggle)

**Editor / Preview panel** (right, fills remaining width):

Toggle between two modes via the toolbar buttons:

- **Raw mode** — a `<textarea>` with `font-family: monospace`, `font-size: 14px`, `line-height: 1.6`, no border, fills the panel. Tab key inserts two spaces (prevented default + manual insertion via `selectionStart`/`selectionEnd`).
- **Preview mode** — rendered HTML from the markdown content. Same typography as the public Notes view (Lexend / Funnel Display, dark text, prose widths).

**Extended Markdown** — parsed server-side (in the `?/save` action and on the preview endpoint) using `unified` + `remark` + `rehype` pipeline:

| Extension | Plugin |
|---|---|
| CommonMark base | `remark-parse` |
| GitHub Flavored Markdown (tables, strikethrough, task lists, footnotes) | `remark-gfm` v4+ |
| Frontmatter stripping | `remark-frontmatter` |
| Smart typography (quotes, dashes, ellipses) | `@silvenon/remark-smartypants` |
| Syntax highlighting | `rehype-highlight` (highlight.js) |
| External link `target=_blank` | `rehype-external-links` |
| Sanitization | `rehype-sanitize` |

Preview is fetched via a SvelteKit `+server.ts` POST endpoint at `src/routes/dashboard/notes/preview/+server.ts`. It accepts `{ content: string }` as JSON and returns `{ html: string }`. Called on a 400ms debounce when in Preview mode after any content change. The endpoint checks `locals.user` and returns 401 if unauthenticated.

**Save** — `<form method="POST" action="?/save" use:enhance>`. On success: slug redirect (if slug changed, navigate to the new URL). On failure: inline field errors.

**Mobile** — metadata panel collapses below the editor (stacked vertically). Toolbar becomes a bottom bar.

---

## 7. Media Section (`/dashboard/media`)

### Route Structure

```
/dashboard/media              → album list
/dashboard/media/new          → create album
/dashboard/media/[slug]       → album detail + item grid
```

### Album List

Cards in a responsive grid (`repeat(auto-fill, minmax(200px, 1fr))`). Each card: cover image (blur placeholder while loading), album name, item count, edit icon. A "New album" button in the section header.

### Album Detail (`/dashboard/media/[slug]`)

Two areas:
1. **Album header** — editable inline: name, description, cover image (click to change). Save button.
2. **Item grid** — masonry or uniform grid of thumbnails. Each item: thumbnail, drag handle for reordering, edit (pencil) and delete (trash) icon buttons on hover.

**Upload flow** (same presigned URL pattern described in §1):
- A drag-and-drop upload zone at the top of the item grid. Also accepts click-to-browse.
- Accepts `image/*` and `video/*`.
- Client requests presigned URL → uploads to R2 → sends resulting URL to `?/addItem` action → item appears in grid.
- Multiple files can be queued; each uploads independently with a progress indicator.

**Item edit** — clicking the pencil opens an inline edit panel (slide-in from the right on desktop, bottom sheet on mobile): title, description, media type override, position.

**Reorder** — drag-and-drop using the HTML5 Drag and Drop API (no library). On drop, calls `?/reorder` with the new `position` array. Optimistic update on client, server confirms.

---

## 8. Music Section (`/dashboard/music`)

### Route Structure

```
/dashboard/music              → song list
/dashboard/music/new          → add song
/dashboard/music/[id]         → edit song
```

### Song List

A compact table: thumbnail (40px square), Title, Artist, Album, Year, Moods (pill tags), Actions. Sorted by `createdAt` desc. Delete uses the same progressive-enhancement form pattern as notes.

### Song Editor

A single-page form (no split panel needed — no long-form content):

- Title, Artist, Album, Year — text / number inputs
- Preview URL — URL input (links to an audio preview, e.g. Spotify 30s clip)
- External URL — URL input (full streaming link)
- Thumbnail URL — text input + presigned upload button (same R2 flow, single file)
- Moods — tag input (type and press Enter to add, click pill to remove), stored as `text[]`
- Genres — same tag input pattern

Save via `?/save` action. Back button returns to the list.

---

## 9. Desktop Section (`/dashboard/desktop`)

Manages both `desktop_icons.json` and `wallpapers.json`. Split into two tabs at the top of the content panel.

### Tab 1: Desktop Icons

A visual representation of the current icon grid (read from `desktop_icons.json`) — icons rendered exactly as they appear on the live desktop, in a non-interactive preview grid on the left.

On the right: a sortable list of all icon entries with controls:
- Drag handle to reorder
- Type badge (simple / grid-folder / list-folder)
- Edit button → opens an inline form for that icon's fields
- Delete button

"Add icon" button opens a form to create a new entry. Fields shown depend on the selected type:
- **simple** — id, icon (file picker from `/icons/` files), label, target URL, external toggle
- **grid-folder** — id, icon, label, then a sub-list of child simple icons (add/remove/reorder)
- **list-folder** — id, icon, label, then a sub-list of list items (icon, title, subtitle, URL)

On save, the server action writes the updated JSON back to `src/lib/data/desktop_icons.json` via `fs.writeFileSync`. The path is resolved with `new URL('../../../lib/data/desktop_icons.json', import.meta.url).pathname` — no user-controlled path input. No database table — the JSON file is the source of truth. Server actions always `fs.readFileSync` fresh on every load, never using the module import cache, so changes are reflected immediately without a restart.

### Tab 2: Wallpapers

A grid of current wallpaper entries (thumbnail + title + author credit). Each card has an edit (pencil) and delete (trash) button.

"Add wallpaper" form:
- Title, Author, Credit URL
- Image upload — presigned R2 upload (single file, `image/*`). The uploaded URL is stored as the `src` field.
- After upload, the blur hash is auto-generated server-side: the server fetches the image from R2, pipes it through `sharp` to produce the `blurDataUrl`, and writes it directly into `wallpapers.json`.

The wallpapers JSON file (`src/lib/data/wallpapers.json`) is the source of truth, same as desktop icons — server actions read and write it with `fs.readFileSync` / `fs.writeFileSync`. Path resolved the same way as desktop icons via `import.meta.url`.

---

## 10. Component Inventory

New components created for the dashboard (all in `src/lib/components/dashboard/`):

| Component | Purpose |
|---|---|
| `DashboardSidebar.svelte` | Sidebar nav with mobile hamburger state |
| `DashSectionHeader.svelte` | Consistent section title + primary action button |
| `StatCard.svelte` | Overview stat card |
| `PostTable.svelte` | Notes list table with filter controls |
| `PostEditor.svelte` | Raw/preview markdown editor with metadata panel |
| `TagInput.svelte` | Reusable tag chip input (moods, genres) |
| `AlbumGrid.svelte` | Album card grid |
| `MediaItemGrid.svelte` | Item grid with upload zone and drag-reorder |
| `SongTable.svelte` | Song list table |
| `SongEditor.svelte` | Song metadata form |
| `DesktopIconEditor.svelte` | JSON-backed icon list editor |
| `WallpaperGrid.svelte` | Wallpaper card grid with upload |
| `FileUpload.svelte` | Generic presigned-URL upload widget (progress, drag-and-drop) |
| `ConfirmDialog.svelte` | Accessible confirmation dialog for destructive actions |

---

## 11. Data Flow Summary

| Section | Source of truth | Read | Write |
|---|---|---|---|
| Notes | `post` DB table | `+page.server.ts` load | `?/save`, `?/delete` actions |
| Media | `photo_album` / `photo_item` DB tables | `+page.server.ts` load | `?/save`, `?/addItem`, `?/reorder`, `?/delete` actions |
| Music | `song` DB table | `+page.server.ts` load | `?/save`, `?/delete` actions |
| Desktop icons | `desktop_icons.json` | `fs.readFileSync` in load | `?/save` writes JSON file |
| Wallpapers | `wallpapers.json` | `fs.readFileSync` in load | `?/save` writes JSON file + generates blurDataUrl |

---

## 12. Security Rules

- All dashboard routes behind the layout server auth guard — no exceptions.
- The presigned URL server action validates: authenticated user, file content-type is in an allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`, `video/webm`), file size limit enforced at the presigned URL level via `ContentLengthRange` condition.
- The markdown preview endpoint (`/dashboard/notes/preview`) requires authentication. Rendered HTML is sanitized via `rehype-sanitize` before being sent to the client.
- `fs.writeFileSync` calls for JSON files are restricted to the two known paths (`desktop_icons.json`, `wallpapers.json`) — no user-controlled path input.
- Delete actions require a `slug` / `id` submitted via form POST, cross-referenced against the authenticated user's session (single-user system, so any valid session is sufficient).
- CSRF protection is provided by SvelteKit's built-in origin check on all form actions.
- R2 credentials are server-only env vars — never passed to the client.

---

## 13. Out of Scope for This Plan

- User management UI (handled by `scripts/seed-user.js`)
- Multi-language post translation tooling
- Scheduled/draft post publishing
- Comment moderation
- Analytics / visitor stats
