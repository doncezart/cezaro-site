# Dashboard — Infrastructure & Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete dashboard foundation — Docker Compose database, seed-user script, AppWindow-based shell with sidebar, mobile-responsive layout, overview stats page, and stub routes for all five sections — so Plans 2–5 (Notes, Media, Music, Desktop) can be implemented independently on top of a working admin shell.

**Architecture:** The dashboard lives inside the standard `<AppWindow>` used by every other route. AppWindow gains a `scrollable` prop (default `true`; `false` disables body scroll so the dashboard can manage its own two-column scroll). Inside the AppWindow body, a flex row splits into a `DashboardSidebar` (200 px, fixed) and a scrollable content panel. Mobile: sidebar hides; a hamburger button opens a slide-over overlay. All section sub-routes are stubs that say "coming in Plan N" — real content added in later plans.

**Tech Stack:** SvelteKit 2 + Svelte 5 (runes), TypeScript strict, Drizzle ORM + PostgreSQL 17 (Docker, port 5437), `@node-rs/argon2` (password hashing), `postgres` (JS client), custom CSS (no Tailwind)

---

## File Map

Files created or modified in this plan:

```
compose.yml                                     ← NEW  Postgres 17 on port 5437
.env.example                                    ← NEW  Documented env vars (DB + R2)
package.json                                    ← MODIFY  db:start → docker compose up -d
scripts/seed-user.js                            ← NEW  Create/update admin user
src/
  lib/
    components/
      AppWindow.svelte                          ← MODIFY  Add scrollable prop
      dashboard/
        DashboardSidebar.svelte                 ← NEW  Sidebar nav + logout
        StatCard.svelte                         ← NEW  Overview stat card
        DashSectionHeader.svelte                ← NEW  Section title + action button
  routes/
    dashboard/
      +layout.svelte                            ← MODIFY  Full shell rewrite
      +layout.server.ts                         ← unchanged (auth guard already correct)
      +page.svelte                              ← MODIFY  Overview page
      +page.server.ts                           ← NEW  Load stats counts
      notes/
        +page.svelte                            ← NEW  Stub
      media/
        +page.svelte                            ← NEW  Stub
      music/
        +page.svelte                            ← NEW  Stub
      desktop/
        +page.svelte                            ← NEW  Stub
```

---

## Task 1: Docker Compose & Environment Setup

**Files:**
- Create: `compose.yml`
- Create: `.env.example`
- Modify: `package.json`

- [ ] **Step 1: Create `compose.yml`**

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

- [ ] **Step 2: Create `.env.example`**

```
# Local database (Docker Compose — run: docker compose up -d)
DATABASE_URL="postgres://cezarosite:cezarosite@localhost:5437/cezarosite"

# Cloudflare R2 (used in Plans 3 and 5 for file uploads)
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=
```

- [ ] **Step 3: Update `db:start` in `package.json`**

Find this line in the `scripts` block:

```json
"db:start": "docker compose up -d",
```

If the current value is different (e.g. points to an external IP via a custom script), replace the entire value with `"docker compose up -d"`. The rest of the scripts block is unchanged.

- [ ] **Step 4: Copy `.env.example` to `.env` and update `DATABASE_URL`**

```bash
cp .env.example .env
```

Open `.env` and set:
```
DATABASE_URL="postgres://cezarosite:cezarosite@localhost:5437/cezarosite"
```

Leave the R2 variables empty for now.

- [ ] **Step 5: Start the database and verify connection**

```bash
cd /home/cezar/ceza.ro-site
docker compose up -d
pnpm db:push
```

Expected: Docker pulls `postgres:17-alpine` if not cached, container starts. `db:push` output includes lines like `table user ... already exists` or `table post ... already exists` (tables may already be present from an existing DB — that's fine).

If `db:push` fails with a connection error, wait 3 seconds and retry — Postgres takes a moment to initialize on first boot.

- [ ] **Step 6: Commit**

```bash
git add compose.yml .env.example package.json
git commit -m "feat: docker compose postgres on port 5437, env.example with R2 vars"
```

---

## Task 2: Seed User Script

**Files:**
- Create: `scripts/seed-user.js`

- [ ] **Step 1: Create `scripts/seed-user.js`**

```javascript
// scripts/seed-user.js
// Creates or updates the admin user.
// Usage: node --env-file=.env scripts/seed-user.js --username <name> --password <secret>

import { hash } from '@node-rs/argon2';
import postgres from 'postgres';

const args = process.argv.slice(2);
const usernameIdx = args.indexOf('--username');
const passwordIdx = args.indexOf('--password');

if (usernameIdx === -1 || passwordIdx === -1) {
  console.error('Usage: node --env-file=.env scripts/seed-user.js --username <name> --password <secret>');
  process.exit(1);
}

const username = args[usernameIdx + 1];
const password = args[passwordIdx + 1];

if (!username || !password) {
  console.error('Both --username and --password values are required.');
  process.exit(1);
}

if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL environment variable is not set. Run with: node --env-file=.env scripts/seed-user.js ...');
  process.exit(1);
}

const sql = postgres(databaseUrl);

const passwordHash = await hash(password);
const id = crypto.randomUUID();

const [existing] = await sql`SELECT id FROM "user" WHERE username = ${username}`;

if (existing) {
  await sql`UPDATE "user" SET password_hash = ${passwordHash} WHERE username = ${username}`;
  console.log(`✓ Updated password for user: ${username}`);
} else {
  await sql`INSERT INTO "user" (id, username, password_hash) VALUES (${id}, ${username}, ${passwordHash})`;
  console.log(`✓ Created user: ${username}`);
}

await sql.end();
```

- [ ] **Step 2: Add script entry to `package.json`**

In the `scripts` block, add:

```json
"seed:user": "node --env-file=.env scripts/seed-user.js"
```

- [ ] **Step 3: Run the seed script and verify login works**

```bash
cd /home/cezar/ceza.ro-site
node --env-file=.env scripts/seed-user.js --username admin --password testpassword123
```

Expected output:
```
✓ Created user: admin
```

Then run `pnpm dev` and navigate to `http://localhost:5173/login`. Sign in with `admin` / `testpassword123`. Expected: redirect to `/dashboard`. Check the current stub dashboard renders without errors.

- [ ] **Step 4: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add scripts/seed-user.js package.json
git commit -m "feat: seed-user script with argon2 hashing"
```

---

## Task 3: Named Login & Logout Actions

The `DashboardSidebar` logout button posts to `/login?/logout`. The current `login/+page.server.ts` only has a `default` (unnamed) action. SvelteKit does not allow mixing `default` and named actions in the same `actions` object — so `default` must be renamed to `login` and the logout action added as a named sibling. The login form `<form method="POST">` also needs `action="?/login"`.

**Files:**
- Modify: `src/routes/login/+page.server.ts`
- Modify: `src/routes/login/+page.svelte`

- [ ] **Step 1: Update `src/routes/login/+page.server.ts`**

Replace the entire file:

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
	login: async (event) => {
		const data = await event.request.formData();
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
		auth.setSessionTokenCookie(event, token, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30));

		throw redirect(302, '/dashboard');
	},

	logout: async (event) => {
		if (!event.locals.session) throw redirect(302, '/login');
		await auth.invalidateSession(event.locals.session.id);
		auth.deleteSessionTokenCookie(event);
		throw redirect(302, '/login');
	}
};
```

- [ ] **Step 2: Add `action="?/login"` to the login form in `src/routes/login/+page.svelte`**

Find:

```svelte
		<form method="POST" use:enhance>
```

Replace with:

```svelte
		<form method="POST" action="?/login" use:enhance>
```

- [ ] **Step 3: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Verify login and logout both work**

```bash
pnpm dev
```

Navigate to `http://localhost:5173/login`. Sign in with seeded credentials. Expected: redirect to `/dashboard`. Then navigate back to `/login` manually. Expected: redirect back to `/dashboard` (already logged in). Then use the browser back button to go to the dashboard, and click the logout button in the sidebar. Expected: redirect to `/login`, and navigating to `/dashboard` now redirects back to `/login`.

- [ ] **Step 5: Commit**

```bash
git add src/routes/login/
git commit -m "feat: named login + logout actions on /login"
```

---

## Task 4: AppWindow `scrollable` Prop

The dashboard needs `overflow: hidden` on the AppWindow body so its own two-column layout controls scrolling. A targeted `scrollable` prop avoids changing the behavior of any other route.

**Files:**
- Modify: `src/lib/components/AppWindow.svelte`

- [ ] **Step 1: Add `scrollable` prop to the script block**

In `src/lib/components/AppWindow.svelte`, find the props destructuring:

```typescript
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
```

Replace with:

```typescript
  let {
    title,
    icon,
    accentColor,
    scrollable = true,
    children
  }: {
    title: string;
    icon?: string;
    accentColor?: string;
    scrollable?: boolean;
    children: Snippet;
  } = $props();
```

- [ ] **Step 2: Apply the prop to the `.body` div**

Find:

```svelte
  <div class="body">
    {@render children()}
  </div>
```

Replace with:

```svelte
  <div class="body" class:no-scroll={!scrollable}>
    {@render children()}
  </div>
```

- [ ] **Step 3: Add the `.no-scroll` CSS rule**

In the `<style>` block, after the `.body` rule, add:

```css
  .body.no-scroll {
    overflow: hidden;
    padding-bottom: 0;
  }
```

- [ ] **Step 4: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 5: Verify existing routes are unaffected**

```bash
pnpm dev
```

Navigate to `/notes`, `/music`, `/tools`. All should scroll as before — the `scrollable` prop defaults to `true`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/components/AppWindow.svelte
git commit -m "feat: AppWindow scrollable prop for dashboard two-column layout"
```

---

## Task 5: Dashboard Components

**Files:**
- Create: `src/lib/components/dashboard/DashboardSidebar.svelte`
- Create: `src/lib/components/dashboard/StatCard.svelte`
- Create: `src/lib/components/dashboard/DashSectionHeader.svelte`

- [ ] **Step 1: Create `src/lib/components/dashboard/DashboardSidebar.svelte`**

```svelte
<script lang="ts">
  import { page } from '$app/state';

  let {
    username,
    onclose
  }: {
    username: string;
    onclose?: () => void;
  } = $props();

  const navItems = [
    { href: '/dashboard',         label: 'Overview', icon: '/icons/star-true.svg', exact: true },
    { href: '/dashboard/notes',   label: 'Notes',    icon: '/icons/notes.svg'               },
    { href: '/dashboard/media',   label: 'Media',    icon: '/icons/photos.svg'              },
    { href: '/dashboard/music',   label: 'Music',    icon: '/icons/music.svg'               },
    { href: '/dashboard/desktop', label: 'Desktop',  icon: '/icons/home.svg'                },
  ];

  function isActive(item: { href: string; exact?: boolean }): boolean {
    if (item.exact) return page.url.pathname === item.href;
    return page.url.pathname.startsWith(item.href);
  }
</script>

<nav class="sidebar" aria-label="Dashboard navigation">
  <div class="top">
    <span class="site-name">ceza.ro</span>
    <span class="username">{username}</span>
  </div>

  <ul class="nav-list" role="list">
    {#each navItems as item}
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

  <div class="bottom">
    <form method="POST" action="/login?/logout">
      <button type="submit" class="logout-btn">Log out</button>
    </form>
  </div>
</nav>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 200px;
    height: 100%;
    flex-shrink: 0;
    background: rgba(0, 0, 0, 0.04);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
  }

  .top {
    padding: 16px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-shrink: 0;
  }

  .site-name {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 500;
    color: #1a1a1a;
  }

  .username {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.45);
  }

  .nav-list {
    list-style: none;
    padding: 8px;
    flex: 1;
  }

  .nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.65);
    text-decoration: none;
    transition: background 120ms ease;
  }

  .nav-item:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #1a1a1a;
  }

  .nav-item.active {
    background: rgba(0, 0, 0, 0.07);
    color: #1a1a1a;
    font-weight: 500;
  }

  .nav-item.active .nav-icon {
    opacity: 0.85;
  }

  .nav-icon {
    opacity: 0.5;
    flex-shrink: 0;
  }

  .bottom {
    padding: 12px 8px;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
    flex-shrink: 0;
  }

  .logout-btn {
    width: 100%;
    padding: 8px 10px;
    background: none;
    border: none;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: #cc2200;
    text-align: left;
    cursor: pointer;
    transition: background 120ms ease;
  }

  .logout-btn:hover {
    background: rgba(204, 34, 0, 0.06);
  }
</style>
```

- [ ] **Step 2: Create `src/lib/components/dashboard/StatCard.svelte`**

```svelte
<script lang="ts">
  let {
    label,
    value
  }: {
    label: string;
    value: number;
  } = $props();
</script>

<div class="card">
  <span class="value">{value}</span>
  <span class="label">{label}</span>
</div>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: rgba(0, 0, 0, 0.04);
    border: 1px solid rgba(0, 0, 0, 0.07);
    border-radius: 10px;
    padding: 16px 20px;
    min-width: 120px;
  }

  .value {
    font-family: 'Lexend', sans-serif;
    font-size: 28px;
    font-weight: 500;
    color: #1a1a1a;
    line-height: 1;
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 300;
    color: rgba(0, 0, 0, 0.5);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
</style>
```

- [ ] **Step 3: Create `src/lib/components/dashboard/DashSectionHeader.svelte`**

```svelte
<script lang="ts">
  let {
    title,
    actionLabel,
    actionHref
  }: {
    title: string;
    actionLabel?: string;
    actionHref?: string;
  } = $props();
</script>

<div class="header">
  <h1 class="title">{title}</h1>
  {#if actionLabel && actionHref}
    <a href={actionHref} class="action-btn">{actionLabel}</a>
  {/if}
</div>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
    gap: 16px;
  }

  .title {
    font-family: 'Lexend', sans-serif;
    font-size: 20px;
    font-weight: 500;
    color: #1a1a1a;
  }

  .action-btn {
    padding: 8px 16px;
    background: #1a1a1a;
    color: white;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 400;
    text-decoration: none;
    flex-shrink: 0;
    transition: background 150ms ease;
  }

  .action-btn:hover {
    background: #333;
  }
</style>
```

- [ ] **Step 4: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/components/dashboard/
git commit -m "feat: DashboardSidebar, StatCard, DashSectionHeader components"
```

---

## Task 6: Dashboard Layout Rewrite

**Files:**
- Modify: `src/routes/dashboard/+layout.svelte`

- [ ] **Step 1: Replace `src/routes/dashboard/+layout.svelte`**

```svelte
<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import DashboardSidebar from '$lib/components/dashboard/DashboardSidebar.svelte';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  let sidebarOpen = $state(false);
</script>

<AppWindow title="Dashboard" icon="/icons/profile.svg" scrollable={false}>
  <div class="shell">
    <!-- Desktop sidebar — hidden on mobile via CSS -->
    <div class="sidebar-wrap">
      <DashboardSidebar username={data.user.username} />
    </div>

    <!-- Content area -->
    <div class="content-area">
      <!-- Mobile nav trigger -->
      <button
        class="menu-btn"
        onclick={() => (sidebarOpen = true)}
        aria-label="Open navigation"
        aria-expanded={sidebarOpen}
      >
        <span></span><span></span><span></span>
      </button>

      <div class="content-inner">
        {@render children()}
      </div>
    </div>
  </div>

  <!-- Mobile sidebar overlay — rendered at layout level so it covers full AppWindow body -->
  {#if sidebarOpen}
    <div class="mobile-overlay" role="dialog" aria-modal="true" aria-label="Navigation">
      <button
        class="overlay-backdrop"
        onclick={() => (sidebarOpen = false)}
        tabindex="-1"
        aria-hidden="true"
      ></button>
      <div class="overlay-panel">
        <DashboardSidebar
          username={data.user.username}
          onclose={() => (sidebarOpen = false)}
        />
      </div>
    </div>
  {/if}
</AppWindow>

<style>
  /* ── Shell ────────────────────────────────────────────────────────── */
  .shell {
    display: flex;
    height: 100%;
    overflow: hidden;
  }

  /* ── Desktop sidebar ──────────────────────────────────────────────── */
  .sidebar-wrap {
    height: 100%;
    flex-shrink: 0;
  }

  /* ── Content area ─────────────────────────────────────────────────── */
  .content-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.65);
    position: relative;
  }

  .content-inner {
    flex: 1;
    overflow-y: auto;
    padding: 32px;
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 64px);
  }

  /* ── Mobile hamburger ─────────────────────────────────────────────── */
  .menu-btn {
    display: none;
    flex-direction: column;
    gap: 4px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 12px 16px;
    flex-shrink: 0;
    align-self: flex-start;
  }

  .menu-btn span {
    display: block;
    width: 18px;
    height: 2px;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 1px;
  }

  /* ── Mobile overlay ───────────────────────────────────────────────── */
  .mobile-overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
  }

  .overlay-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    border: none;
    cursor: default;
  }

  .overlay-panel {
    position: relative;
    z-index: 1;
    height: 100%;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.15);
    animation: slide-in 220ms var(--ease-out) both;
  }

  @keyframes slide-in {
    from { transform: translateX(-100%); }
    to   { transform: translateX(0); }
  }

  /* ── Mobile breakpoint ────────────────────────────────────────────── */
  @media (max-width: 640px) {
    .sidebar-wrap {
      display: none;
    }

    .menu-btn {
      display: flex;
    }

    .content-inner {
      padding: 16px;
      padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 48px);
    }
  }
</style>
```

- [ ] **Step 2: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors. If you see a type error about `scrollable` prop, verify Task 3 was completed (the prop was added to AppWindow).

- [ ] **Step 3: Smoke test the layout**

```bash
pnpm dev
```

Navigate to `http://localhost:5173/dashboard` (logged in). Verify:
1. Sidebar is visible on desktop with nav items: Overview, Notes, Media, Music, Desktop
2. Content area has white-ish glass background
3. Taskbar is still visible at the bottom behind the AppWindow
4. Close button (✕) in the title bar returns to the desktop (/)

Resize the browser to < 640px. Verify:
5. Sidebar disappears
6. Hamburger (☰) button appears in the content area
7. Tapping hamburger opens the sidebar as an overlay
8. Tapping the backdrop or a nav item closes the overlay

- [ ] **Step 4: Commit**

```bash
git add src/routes/dashboard/+layout.svelte
git commit -m "feat: dashboard shell — AppWindow with sidebar, mobile hamburger overlay"
```

---

## Task 7: Overview Page

**Files:**
- Create: `src/routes/dashboard/+page.server.ts`
- Modify: `src/routes/dashboard/+page.svelte`

- [ ] **Step 1: Create `src/routes/dashboard/+page.server.ts`**

```typescript
import { db } from '$lib/server/db';
import { post, photoItem, song } from '$lib/server/db/schema';
import { count } from 'drizzle-orm';
import wallpapers from '$lib/data/wallpapers.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const [[{ postCount }], [{ mediaCount }], [{ songCount }]] = await Promise.all([
    db.select({ postCount: count() }).from(post),
    db.select({ mediaCount: count() }).from(photoItem),
    db.select({ songCount: count() }).from(song)
  ]);

  return {
    counts: {
      posts: postCount,
      media: mediaCount,
      songs: songCount,
      wallpapers: wallpapers.length
    }
  };
};
```

- [ ] **Step 2: Replace `src/routes/dashboard/+page.svelte`**

```svelte
<script lang="ts">
  import StatCard from '$lib/components/dashboard/StatCard.svelte';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Overview" />

<div class="stats-row">
  <StatCard label="Posts" value={data.counts.posts} />
  <StatCard label="Media" value={data.counts.media} />
  <StatCard label="Songs" value={data.counts.songs} />
  <StatCard label="Wallpapers" value={data.counts.wallpapers} />
</div>

<section class="quick-actions">
  <h2 class="section-label">Quick Actions</h2>
  <div class="actions-row">
    <a href="/dashboard/notes/new" class="action">New post</a>
    <a href="/dashboard/media" class="action">Upload media</a>
    <a href="/dashboard/music/new" class="action">Add song</a>
  </div>
</section>

<style>
  .stats-row {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 40px;
  }

  .quick-actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .section-label {
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 400;
    color: rgba(0, 0, 0, 0.45);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .actions-row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .action {
    padding: 10px 18px;
    background: rgba(0, 0, 0, 0.05);
    border: 1px solid rgba(0, 0, 0, 0.09);
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: #1a1a1a;
    text-decoration: none;
    transition: background 120ms ease;
  }

  .action:hover {
    background: rgba(0, 0, 0, 0.09);
  }
</style>
```

- [ ] **Step 3: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Verify overview page**

```bash
pnpm dev
```

Navigate to `/dashboard`. Verify:
1. Four stat cards are visible (Posts, Media, Songs, Wallpapers) with numeric counts
2. Three quick action buttons render below
3. "New post" and "Add song" links point to routes that don't exist yet — that's expected (404 for now, handled in Plans 2 and 4)

- [ ] **Step 5: Commit**

```bash
git add src/routes/dashboard/+page.server.ts src/routes/dashboard/+page.svelte
git commit -m "feat: dashboard overview page with DB counts and quick actions"
```

---

## Task 8: Section Stub Routes

Create stub pages for all four dashboard sections so the sidebar nav links work end-to-end. Real content for each section is added in Plans 2–5.

**Files:**
- Create: `src/routes/dashboard/notes/+page.svelte`
- Create: `src/routes/dashboard/media/+page.svelte`
- Create: `src/routes/dashboard/music/+page.svelte`
- Create: `src/routes/dashboard/desktop/+page.svelte`

- [ ] **Step 1: Create `src/routes/dashboard/notes/+page.svelte`**

```svelte
<script lang="ts">
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
</script>
<svelte:head><title>Notes — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Notes" actionLabel="New post" actionHref="/dashboard/notes/new" />
<p class="stub">Full notes management coming in Plan 2.</p>
<style>
  .stub { font-family: 'Lexend', sans-serif; font-size: 14px; color: rgba(0,0,0,0.45); }
</style>
```

- [ ] **Step 2: Create `src/routes/dashboard/media/+page.svelte`**

```svelte
<script lang="ts">
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
</script>
<svelte:head><title>Media — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Media" actionLabel="New album" actionHref="/dashboard/media/new" />
<p class="stub">Full media management coming in Plan 3.</p>
<style>
  .stub { font-family: 'Lexend', sans-serif; font-size: 14px; color: rgba(0,0,0,0.45); }
</style>
```

- [ ] **Step 3: Create `src/routes/dashboard/music/+page.svelte`**

```svelte
<script lang="ts">
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
</script>
<svelte:head><title>Music — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Music" actionLabel="Add song" actionHref="/dashboard/music/new" />
<p class="stub">Full music management coming in Plan 4.</p>
<style>
  .stub { font-family: 'Lexend', sans-serif; font-size: 14px; color: rgba(0,0,0,0.45); }
</style>
```

- [ ] **Step 4: Create `src/routes/dashboard/desktop/+page.svelte`**

```svelte
<script lang="ts">
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
</script>
<svelte:head><title>Desktop — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Desktop" />
<p class="stub">Desktop icons and wallpapers editor coming in Plan 5.</p>
<style>
  .stub { font-family: 'Lexend', sans-serif; font-size: 14px; color: rgba(0,0,0,0.45); }
</style>
```

- [ ] **Step 5: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/routes/dashboard/
git commit -m "feat: dashboard section stub routes — notes, media, music, desktop"
```

---

## Task 9: Taskbar Dashboard Icon

The spec states the Dashboard icon appears in the taskbar only for authenticated users. The root layout already passes `user` to `<Taskbar>` and the `Taskbar` component already receives the `user` prop — it just needs a conditional nav item.

**Files:**
- Modify: `src/lib/components/Taskbar.svelte`

- [ ] **Step 1: Add dashboard to `navItems` with an `authOnly` flag**

In `src/lib/components/Taskbar.svelte`, find the `navItems` array:

```typescript
  const navItems: { id: string; href: string; icon: string; label: string }[] = [
    { id: 'notes',  href: '/notes',  icon: '/icons/notes.svg',  label: 'Notes'  },
    { id: 'photos', href: '/media', icon: '/icons/photos.svg', label: 'Media' },
    { id: 'home',   href: '/',       icon: '',                   label: 'Home'   },
    { id: 'music',  href: '/music',  icon: '/icons/music.svg',  label: 'Music'  },
    { id: 'tools',  href: '/tools',  icon: '/icons/tools.svg',  label: 'Tools'  },
  ];
```

Replace with:

```typescript
  const navItems: { id: string; href: string; icon: string; label: string; authOnly?: boolean }[] = [
    { id: 'notes',     href: '/notes',      icon: '/icons/notes.svg',   label: 'Notes'     },
    { id: 'media',     href: '/media',      icon: '/icons/photos.svg',  label: 'Media'     },
    { id: 'home',      href: '/',           icon: '',                    label: 'Home'      },
    { id: 'music',     href: '/music',      icon: '/icons/music.svg',   label: 'Music'     },
    { id: 'tools',     href: '/tools',      icon: '/icons/tools.svg',   label: 'Tools'     },
    { id: 'dashboard', href: '/dashboard',  icon: '/icons/profile.svg', label: 'Dashboard', authOnly: true },
  ];
```

- [ ] **Step 2: Filter the nav items based on auth state**

In the template, find the section that iterates over `navItems` in the center icons area. It will look something like:

```svelte
    {#each navItems as item}
```

Add a filter so auth-only items are hidden when `user` is null. The exact template HTML depends on the current Taskbar implementation — locate the `{#each navItems` line and change it to:

```svelte
    {#each navItems.filter(item => !item.authOnly || user !== null) as item}
```

- [ ] **Step 3: TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Verify conditional icon**

```bash
pnpm dev
```

While logged out: navigate to `/`. Dashboard icon should NOT appear in the taskbar. Log in via `/login`. Return to `/`. Dashboard icon SHOULD appear in the taskbar center icons. Click it — navigates to `/dashboard`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/components/Taskbar.svelte
git commit -m "feat: taskbar dashboard icon — visible only when authenticated"
```

---

## Task 10: End-to-End Smoke Test & Final Commit

- [ ] **Step 1: Verify `.env` is git-ignored**

```bash
grep -q '^.env$' /home/cezar/ceza.ro-site/.gitignore && echo "OK" || echo "MISSING — add .env to .gitignore"
```

If output is `MISSING`, open `.gitignore` and add a line containing only `.env`.

- [ ] **Step 2: Full smoke test**

```bash
pnpm dev
```

Run through this checklist:

1. `/` — desktop renders. No Dashboard icon in taskbar (not logged in).
2. `/login` — form renders. Sign in with seeded credentials. Expected: redirect to `/dashboard`.
3. `/` — return to desktop. Dashboard icon NOW visible in taskbar.
4. Click Dashboard icon → `/dashboard`. Four stat cards + three quick actions visible.
5. Click **Notes** in sidebar → stub renders.
6. Click **Media** → stub.
7. Click **Music** → stub.
8. Click **Desktop** → stub.
9. Active nav item highlighted on each section.
10. Close button (✕) in title bar → returns to `/`.
11. Mobile (< 640px): sidebar hides, hamburger appears, overlay slides in, backdrop closes it.
12. Logout button → redirect to `/login`, dashboard now redirect-guarded again.

- [ ] **Step 3: Final TypeScript check**

```bash
pnpm check
```

Expected: 0 errors.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: dashboard shell complete — auth, shell layout, overview, section stubs"
```

---

## Spec Coverage Check

| Spec section | Covered? |
|---|---|
| Docker Compose port 5437 | ✅ Task 1 |
| .env.example with R2 vars | ✅ Task 1 |
| db:start → docker compose up | ✅ Task 1 |
| Seed user script (argon2, upsert) | ✅ Task 2 |
| Named login + logout actions on /login | ✅ Task 3 |
| Auth guard in dashboard layout | ✅ Pre-existing, verified unchanged |
| Login/logout actions | ✅ Pre-existing + Task 3 |
| AppWindow shell for dashboard | ✅ Tasks 4, 6 |
| Sidebar: Overview, Notes, Media, Music, Desktop | ✅ Task 5 |
| Active route highlight | ✅ Task 5 (DashboardSidebar `isActive`) |
| Logout button (red, form POST) | ✅ Task 5 |
| Content panel (white-ish glass) | ✅ Task 6 |
| Mobile hamburger + slide-over sidebar | ✅ Task 6 |
| Overview stat cards (posts, media, songs, wallpapers) | ✅ Task 7 |
| Quick actions row | ✅ Task 7 |
| Section stub routes | ✅ Task 8 |
| R2 env vars documented | ✅ Task 1 (.env.example) |
| Taskbar dashboard icon (auth-conditional) | ✅ Task 9 |
| Notes CRUD + editor | 🔲 Plan 2 |
| Media CRUD + uploads | 🔲 Plan 3 |
| Music CRUD | 🔲 Plan 4 |
| Desktop icons + wallpapers editors | 🔲 Plan 5 |

---

## Up Next

- **Plan 2:** Notes section — post list with filtering, markdown editor (raw/preview toggle), extended markdown pipeline (remark-gfm, rehype-highlight, rehype-sanitize), preview endpoint, CRUD actions
- **Plan 3:** Media section — album CRUD, photo/video grid with drag-reorder, R2 presigned upload (FileUpload component), blur hash generation
- **Plan 4:** Music section — song list, song editor with TagInput component (moods/genres chips), R2 thumbnail upload
- **Plan 5:** Desktop section — desktop_icons.json editor (visual preview + sortable list), wallpapers.json editor (R2 upload + server-side blur hash)
