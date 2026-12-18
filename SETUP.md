# SETUP — operations runbook

This file is the canonical local + production setup checklist.
For the high-level intro, see `README.md`.

## 1. System dependencies

| Tool          | Min version | Why                                  |
| ------------- | ----------- | ------------------------------------ |
| Node.js       | 20.x        | SvelteKit + Vite                     |
| pnpm          | 9.x         | Package manager (lockfile is pnpm)   |
| Docker        | 24+         | Postgres container                   |
| Docker Compose| v2          | `docker compose` plugin              |
| ffmpeg        | 6+          | Video previews + audio snippets      |
| ffprobe       | 6+          | Audio duration probing               |
| openssl       | any         | For minting secrets / TLS dev certs  |

Verify with: `node -v && pnpm -v && docker compose version && ffmpeg -version && ffprobe -version`

## 2. Postgres

Local dev runs Postgres in Docker on port **5437** (chosen to avoid conflicting with a default 5432).

```bash
docker compose up -d
docker compose ps        # confirm "postgres" is Up
```

Apply schema:

```bash
pnpm db:push     # dev only — fast iteration, no migration files
# OR
pnpm db:migrate  # apply committed migrations (production)
```

## 3. R2 (Cloudflare object storage)

**Use two buckets**, never the same one for dev and prod:

| Purpose | Suggested bucket   | Public URL                       |
| ------- | ------------------ | -------------------------------- |
| dev     | `ceza-ro-media-dev`| `https://media-dev.ceza.ro`      |
| prod    | `ceza-ro-media-prod`| `https://media.ceza.ro`         |

R2 token scope: **Object Read & Write**, restricted to the specific bucket.

If a token is leaked:

1. Cloudflare dashboard → R2 → Manage API tokens → revoke immediately.
2. Mint a new token, restricted to the same bucket only.
3. Update the deployment secret AND `.env` locally.
4. Audit recent uploads in that bucket for anything unexpected.

The `R2_*` values in this repo's `.env` are **secrets**. They must never be committed.

## 4. Seeding an admin user

```bash
SEED_PASSWORD='replace-me-with-a-strong-passphrase' pnpm seed-user
```

The script uses `argon2id` for hashing. The password is read from the env var so it doesn't enter shell history.

## 5. Running

```bash
pnpm dev               # http://localhost:5173
pnpm build && pnpm preview
```

## 6. Common issues

| Symptom                                         | Cause / fix                                                                 |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| `ECONNREFUSED 127.0.0.1:5437`                   | Postgres container isn't up. `docker compose up -d`.                        |
| Media upload returns 400 "Invalid contentLength"| Client didn't send `contentLength`. Re-pull latest `MediaUploader.svelte`.  |
| `Refusing media URL outside R2 public host`     | A non-R2 URL was passed to a media job. Check `R2_PUBLIC_URL` is correct.   |
| `ffmpeg: command not found`                     | Install `ffmpeg` system-wide (see §1).                                      |
| CSP blocks an inline script                     | Either add a hash/nonce or move the script to a module.                     |

## 7. Production deploy (planned)

Migration to `@sveltejs/adapter-node` + a Dockerfile is pending. Once done:

- `pnpm build` produces `build/`
- `node build` serves on `PORT` (default 3000)
- Reverse proxy (Caddy / nginx / Cloudflare Tunnel) terminates TLS
