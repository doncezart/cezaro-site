# Media App — Design Spec
**Date:** 2026-05-17
**Status:** Approved for implementation

---

## Overview

A unified media library for ceza.ro that handles photos, videos, carousels, and YouTube embeds — organized into albums, filterable by tags, and browsable through a macOS/Windows-style file-explorer UI inside an AppWindow. The existing `/photos` concept is fully replaced; the app lives at `/media`.

Upload for large video files uses pre-signed R2 PUT URLs so the file never touches the SvelteKit server process. The public gallery page inside each album mirrors doncezart's masonry grid and video modal pattern. Dashboard CRUD mirrors doncezart's admin/discovery UI.

---

## 1. Route Map

| Route | Purpose |
|---|---|
| `/media` | File-explorer home — sidebar + album folder grid |
| `/media/[album]` | Album gallery — masonry grid inside AppWindow |
| `/dashboard/media` | Admin item list (list + mosaic toggle, filter by album) |
| `/dashboard/media/new` | Upload / create new media item |
| `/dashboard/media/[id]/edit` | Edit media item |
| `/dashboard/media/albums` | Album CRUD (inline edit, reorder) |
| `/dashboard/media/albums/new` | Create album |
| `/dashboard/media/albums/[id]/edit` | Edit album metadata + cover |
| `/dashboard/media/tags` | Tag management (inline rename, delete) |
| `/api/media/presign` | Returns a pre-signed R2 PUT URL for direct browser upload |

---

## 2. Database Schema

Replaces all `photo_album`, `photo_item`, `photo_tag`, `photo_item_tag` tables. The site is not live so these are simply replaced in the Drizzle schema with no migration needed.

```sql
media_album (
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  slug          text NOT NULL UNIQUE,
  description   text,
  cover_url     text,
  blur_data_url text,
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
)

media_item (
  id            serial PRIMARY KEY,
  album_id      integer REFERENCES media_album(id) ON DELETE SET NULL,  -- nullable: unalbummed items
  title         text NOT NULL,
  description   text,
  notes         text,                   -- public, shown in modal
  media_type    text NOT NULL,          -- 'image' | 'video' | 'carousel' | 'youtube'
  media_url     text,                   -- R2 CDN URL for uploaded file
  thumbnail_url text,
  blur_data_url text,
  preview_url   text,                   -- short 5s muted MP4 for hover preview (auto-generated async)
  youtube_id    text,                   -- set only for youtube type
  source_url    text,                   -- original source link
  creator_name  text,
  creator_url   text,
  position      integer NOT NULL DEFAULT 0,
  visible       boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
)

media_item_image (                     -- carousel slides, ordered
  id            serial PRIMARY KEY,
  item_id       integer NOT NULL REFERENCES media_item(id) ON DELETE CASCADE,
  media_url     text NOT NULL,
  thumbnail_url text,
  position      integer NOT NULL DEFAULT 0
)

media_tag (
  id   serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE
)

media_item_tag (
  item_id integer NOT NULL REFERENCES media_item(id) ON DELETE CASCADE,
  tag_id  integer NOT NULL REFERENCES media_tag(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, tag_id)
)
```

### `app.d.ts` change

`photoId?: number` → `mediaItemId?: number` in `App.PageState`.

---

## 3. Public Pages — `/media` and `/media/[album]` Shell

Both `/media` and `/media/[album]` share the same AppWindow and two-column shell. The sidebar persists across both routes, with the active album highlighted — mirroring how `/notes` keeps the sidebar while navigating into a post.

### AppWindow Config

```svelte
<AppWindow title="Media" icon="/icons/media.svg">
```

On `/media/[album]`, the AppWindow title updates to the album name. A back chevron (`‹ Media`) appears in the title bar and navigates to `/media`.

### Layout (shared)

```
┌────────────┬─────────────────────────────────┐
│  Sidebar   │  Content (folder grid or gallery)│
│  (240px)   │                                  │
└────────────┴─────────────────────────────────┘
```

### Sidebar (240px)

- Fixed width, right border `1px solid rgba(255,255,255,0.1)`
- Header: "Media" label
- List of albums: each row is a folder icon + album name. On `/media/[album]`, the current album row is highlighted.
- Footer: total item count across all albums (e.g. "47 items")
- Collapsible on desktop via toggle button in the title bar. On mobile: hides and reveals as a slide-over sheet.

### `/media` — Folder Grid (main content area)

macOS/Windows file-explorer aesthetic: large folder tiles in an `auto-fill` CSS grid with `minmax(160px, 1fr)` columns.

Each album folder tile:
- Folder icon (macOS-style, or cover image clipped to folder shape if `cover_url` is set)
- Album name below
- Item count badge (small pill, top-right corner)
- Description on hover (tooltip or revealed subtitle line)
- Click → navigates to `/media/[album]`

White-ish inner panel background (same glass tint as Notes content area): `background: rgba(255,255,255,0.65); border-radius: 0 12px 12px 0`.

Dark text on light background for readability.

---

## 4. `/media/[album]` — Album Gallery

### Controls Row (below title bar, inside window)

- Tag filter chips: "All" + one chip per tag present in the album. Multi-select. Active chip is filled.
- Column count slider: 1–6 columns (desktop), 1–3 (mobile). Preference persisted in `localStorage` under `media-columns`.
- Load mode toggle: infinite scroll / paginated. Persisted in `localStorage` under `media-load-mode`.

### Masonry Gallery

`<GalleryGrid>` component adapted from doncezart (CSS masonry, absolute positioning + JS layout). Each grid item:
- Thumbnail rendered with `<ProgressiveImage>` (blur → thumbnail → full)
- `media_type` indicator badge: `📷` image, `🎬` video, `▦` carousel, `▶ YouTube`
- On hover (video/preview): plays `preview_url` as a muted, looping `<video>` element in-place
- Click: opens the item modal

### Infinite Scroll

`IntersectionObserver` sentinel 300px before bottom. Batch size 24. When paginated mode is active: prev/next page buttons instead.

### Item Modal

Opens when any grid item is clicked. Uses **shallow routing**: `pushState('', { mediaItemId: item.id })`. Back button dismisses.

Modal structure (glass overlay, centered, max `900px` wide, `90vh` tall):

```
┌──────────────────────────────────────────────┐
│  [title]                                 [✕] │  ← header bar
├────────────────────────┬─────────────────────┤
│                        │  description/notes  │
│  Media area (~60%)     │  creator name + link│
│  - image: full display │  source URL         │
│  - video: <video>      │  tags               │
│  - youtube: <iframe>   │  date               │
│  - carousel: img +     │                     │
│    ‹ › arrows          │  Info area (~40%)   │
│                        │                     │
└────────────────────────┴─────────────────────┘
```

On mobile: media area stacks above info area (full width each).

Keyboard: `Escape` closes, `←` / `→` navigate carousel slides.

Body scroll locked while modal is open.

---

## 5. Upload System (Pre-signed R2)

### Flow

1. User selects file(s) in the dashboard upload form.
2. Browser POSTs to `/api/media/presign` with `{ filename, contentType, albumId }`. Server validates the session (auth guard), generates a pre-signed R2 `PutObject` URL (valid 15 minutes), returns `{ presignedUrl, key, publicUrl }`.
3. Browser uploads directly to R2 via `fetch(presignedUrl, { method: 'PUT', body: file })` with `XHR` or `fetch` + `ReadableStream` for progress tracking.
4. On upload success, browser submits a standard SvelteKit form action (`POST /dashboard/media/new`) with the metadata fields + the `key` / `publicUrl` already resolved — no file bytes in this request.
5. Server form action inserts the `media_item` row. For video items, it fires `generatePreviewAsync(itemId, publicUrl)` without awaiting.

### Pre-signed URL Endpoint

`src/routes/api/media/presign/+server.ts` — POST handler:
- Requires `locals.user` (redirect 401 if not authenticated).
- Accepts `application/json` body `{ filename: string, contentType: string }`.
- Validates `contentType` is in the allow-list (images: webp/png/jpeg/gif/avif; video: mp4/webm/mov).
- Uses `@aws-sdk/s3-request-presigner` + `createPresignedPost` or `getSignedUrl` with `PutObjectCommand`.
- Key pattern: `media/{timestamp}-{slugified-filename}`.
- Returns `{ presignedUrl, key, publicUrl }`.

### Progress

For images (typically small), a simple loading spinner suffices. For video, a `<progress>` element driven by `XMLHttpRequest.upload.onprogress` shows upload percentage.

### Thumbnail & Preview Generation

Since file bytes never pass through SvelteKit, all thumbnail/preview work happens asynchronously after the DB record is created:

- **Images:** The form action creates the DB record (with `thumbnail_url = null`), then fires `generateImageThumbnailAsync(itemId, mediaUrl)` without awaiting. The async function fetches the uploaded file from R2, runs it through `sharp` to produce a 400px-wide WebP thumb, uploads it to `media/thumbs/{itemId}.webp`, and writes the URL back to the row. Thumbnails are typically ready within 1–2 seconds.
- **Videos:** Same fire-and-forget pattern. `generateVideoPreviewAsync(itemId, mediaUrl)` fetches the video, spawns ffmpeg in a temp dir, produces a 5-second 720p muted H.264 MP4 with faststart, uploads to `media/previews/{itemId}.mp4`, writes `preview_url` back. May take 10–30 seconds depending on video length.
- **YouTube:** `thumbnail_url` is set to `https://img.youtube.com/vi/{youtubeId}/mqdefault.jpg` at creation time — no async work needed.
- **Carousels:** Each slide is uploaded via its own presign request (browser loops through files sequentially, requesting one presign per file). The form action receives all resolved `media_url` values as a repeated field, inserts the `media_item` row, then inserts one `media_item_image` row per slide. Thumbnail generation is fired for the first slide only.

---

## 6. Dashboard — Admin UI

All dashboard pages render inside `/dashboard/+layout.svelte` (opaque, no glass, existing layout).

### `/dashboard/media` — Item List

Two-column header: title left, actions right (`+ New Item`, album filter `<select>`, view toggle list/mosaic).

**List view:** Each row: thumbnail (50×50), title, album name, media type icon, visible toggle, edit link, delete button.

**Mosaic view:** Thumbnail grid (same as doncezart admin mosaic). Click card → edit.

Visible toggle is an inline form POST (`?/toggleVisible`) — no page reload via `use:enhance`.

Delete confirms with `window.confirm` before submitting. Server action also deletes the R2 object(s) for the item.

### `/dashboard/media/new` — Create Item

Split layout: metadata fields left, media upload right.

**Left column fields:**
- Title (required)
- Album (select, optional)
- Visible checkbox
- Description (textarea)
- Notes (textarea, "shown in modal")
- Creator Name
- Creator URL
- Source URL
- Tags (multi-select checkbox list)

**Right column — media input:**

Toggle switch: "Upload file" / "YouTube URL"

**Upload mode:**
- Drag-and-drop zone + file picker
- Detects type automatically: single image → `image`; multiple images → `carousel`; video file → `video`
- Shows file list with remove buttons
- Upload progress bar (for video)

**YouTube mode:**
- Single URL/ID input
- Shows thumbnail preview on paste

Submit button at top-right. During upload: spinner + "Uploading… X%". After upload completes: "Create Item" enabled.

### `/dashboard/media/[id]/edit` — Edit Item

Same layout as new. Pre-fills all fields. Allows replacing media (re-upload or change YouTube URL). Shows current thumbnail. For videos: "Regenerate preview" button → fires `?/regenPreview` action which re-runs `generatePreviewAsync`.

### `/dashboard/media/albums` — Album Management

Simple list: each row has album name, slug, item count, description, move up/down buttons (position reorder), edit link, delete button.

Create form at top: name input, description input, "Add Album" button.

Inline edit: clicking edit in the row replaces the row with an edit form (name + description inputs, save/cancel).

### `/dashboard/media/albums/new` and `/albums/[id]/edit`

Full-page form: name, slug (auto-generated, editable), description, cover image upload (single image, same presign flow), blur_data_url (auto-generated from cover thumbnail using `sharp`).

### `/dashboard/media/tags` — Tag Management

Same pattern as doncezart admin/discovery/tags: list of tags, inline rename form, delete button. Create form at top.

---

## 7. Component Inventory

New components in `src/lib/components/`:

| Component | Description |
|---|---|
| `<MediaFolderGrid>` | Album folder tiles in macOS file-explorer style |
| `<MediaSidebar>` | Left sidebar for `/media` — album list nav |
| `<MediaGalleryGrid>` | Masonry grid for `/media/[album]` (adapted from `GalleryGrid`) |
| `<MediaItemModal>` | Item detail overlay — image/video/youtube/carousel player + info |
| `<MediaUploader>` | Drag-drop zone + pre-signed upload + progress bar |

Existing components reused as-is:
- `<ProgressiveImage>` — thumbnail rendering in the grid
- `<AppWindow>` — window frame for both `/media` and `/media/[album]`

---

## 8. Server Utilities

New files in `src/lib/server/`:

| File | Purpose |
|---|---|
| `media-queries.ts` | DB query helpers: fetch albums, fetch items by album, fetch item + tags |
| `media-upload.ts` | Pre-sign helper (wraps `@aws-sdk/s3-request-presigner`), thumbnail generation via `sharp`, key utilities |
| `media-preview.ts` | Async ffmpeg preview MP4 generation — port of doncezart's `generatePreview.js` to TS |

The existing `r2.ts` (`uploadToR2`, `deleteFromR2`, `r2PublicUrl`) is reused without changes.

---

## 9. Tech Notes

- **`@aws-sdk/s3-request-presigner`:** Already a dependency of `@aws-sdk/client-s3` in the project. `getSignedUrl` + `PutObjectCommand` produces the presigned URL.
- **`sharp`:** Already available (used for wallpaper blur hash generation). Used for image thumbnail resizing and `blur_data_url` generation.
- **ffmpeg:** Available on the host. Video preview generation is identical to doncezart's approach: `execFileSync` in a temp dir, first 5 seconds, 720p, muted, H.264, faststart.
- **Progress tracking:** `XMLHttpRequest.upload.onprogress` in the browser for the presigned PUT. Svelte `$state` drives the `<progress>` element value.
- **Carousel type detection:** Uploading multiple images → `carousel`. Uploading a single video → `video`. Single image → `image`. YouTube URL → `youtube`. Auto-detected client-side from selected files, confirmed server-side on form action.

---

## 10. Removed / Replaced

- `photo_album`, `photo_item`, `photo_tag`, `photo_item_tag` tables: removed from schema
- `App.PageState.photoId` → replaced with `mediaItemId`
- `/photos` route: not present in current codebase, not added

---

## 11. Out of Scope

- Public album sharing URLs (with password)
- Video transcoding to multiple bitrates (HLS)
- Bulk import / ZIP upload
- Drag-and-drop item reorder within an album
- Comments or likes on items
