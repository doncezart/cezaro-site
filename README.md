# ceza.ro

Personal site of Cezar Gabriel. SvelteKit 2 + Svelte 5, Drizzle ORM on Postgres, Cloudflare R2 for media.

## Stack

- **SvelteKit** 2 / **Svelte** 5 (runes mode)
- **Postgres 17** via Docker Compose (port `5437`)
- **Drizzle ORM** with `postgres-js`
- **Cloudflare R2** for image/video/audio storage (S3-compatible API)
- **ffmpeg / ffprobe** for video previews and audio snippets
- **sharp** for image thumbnails
- **unified** / remark / rehype for Markdown rendering
- **pnpm** as package manager

## Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9
- Docker + Docker Compose (for Postgres)
- `ffmpeg` and `ffprobe` on `$PATH` (for media uploads to work)
  - macOS: `brew install ffmpeg`
  - Debian/Ubuntu: `sudo apt install ffmpeg`

## Setup

```bash
pnpm install
cp .env.example .env       # then fill in real values
docker compose up -d       # starts Postgres on :5437
pnpm db:push               # apply Drizzle schema to the DB
pnpm seed-user             # creates an admin user (uses SEED_PASSWORD)
pnpm dev
```

Open http://localhost:5173

## Scripts

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `pnpm dev`             | Start dev server                              |
| `pnpm build`           | Build for production                          |
| `pnpm preview`         | Preview the production build                  |
| `pnpm check`           | `svelte-check` (TypeScript + Svelte)          |
| `pnpm lint`            | Prettier + ESLint                             |
| `pnpm format`          | Prettier write                                |
| `pnpm test`            | Run unit + integration tests                  |
| `pnpm db:push`         | Push Drizzle schema (dev only)                |
| `pnpm db:migrate`      | Apply committed migrations                    |
| `pnpm db:studio`       | Drizzle Studio                                |

## Environment

See `.env.example` for the full list. Important:

- **`R2_*`**: use **separate buckets** for dev and prod. The R2 token secret is high-value; rotate it if it ever leaves your machine.
- **`PUBLIC_SITE_URL`**: must point at the actual deployed origin — drives `sitemap.xml`, `atom.xml`, OG tags.

## Security model

- Request middleware (`src/hooks.server.ts`) enforces:
  - session lookup on every request
  - `/dashboard/*` and `/api/*` require an authenticated session (401/302)
  - global security headers: CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy
  - dynamic `<html lang>` from route param
- Sessions: 192-bit base64url tokens, SHA-256 hashed at rest, 30-day sliding expiry, `httpOnly + sameSite=lax + secure` cookies.
- Media URLs handed to `ffmpeg`, `ffprobe`, or server-side `fetch` are validated against `R2_PUBLIC_URL` to defeat SSRF.
- Presigned R2 uploads require `contentLength` and are bounded server-side.

## Repository conventions

- New code: prefer Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`).
- Server-only modules live in `src/lib/server/`. Never import from there in `.svelte` components without going through a `+page.server.ts` / `+server.ts`.
- No GET-mutates: any state change uses a form action (`POST`).
- SQL goes through Drizzle; raw `sql\`\`` is allowed but must be parameterized.

## Deployment

Currently uses `@sveltejs/adapter-auto`. Switching to `adapter-node` + a Dockerfile is planned.

## License

Personal site — code is provided as-is. No reuse license granted by default.
