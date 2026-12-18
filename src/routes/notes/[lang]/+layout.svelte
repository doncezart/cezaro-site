<script lang="ts">
  /**
   * The Notes app: folders | note list | the open note.
   *
   * The window and the two left panes live here, so moving from note to note
   * only swaps the reader on the right (the page), the way a notes app does.
   * On phones it becomes a stack instead: the list, then the note with a
   * back button.
   */
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import type { LayoutData } from './$types';
  import type { NoteCard } from '$lib/server/notes-queries';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  type Sort = 'date' | 'alpha' | 'time';
  type Folder = { kind: 'all' } | { kind: 'pinned' } | { kind: 'category'; slug: string } | { kind: 'tag'; slug: string };

  let folder = $state<Folder>({ kind: 'all' });
  let sort = $state<Sort>('date');
  let query = $state('');

  // Links into the app (breadcrumbs, tags, the old ?category= URLs) choose
  // the folder; moving between notes keeps whichever one is open.
  $effect(() => {
    const p = page.url.searchParams;
    const cat = p.get('category');
    const tag = p.get('tag');
    const s = p.get('sort');
    if (cat) folder = { kind: 'category', slug: cat };
    else if (tag) folder = { kind: 'tag', slug: tag };
    if (s === 'date' || s === 'alpha' || s === 'time') sort = s;
  });

  let allNotes = $derived(data.navGroups.flatMap((g) => g.notes));

  let folders = $derived(
    data.navGroups
      .filter((g) => g.categorySlug)
      .map((g) => ({ slug: g.categorySlug as string, name: g.categoryName, count: g.notes.length }))
      .sort((a, b) => a.name.localeCompare(b.name))
  );

  let tags = $derived.by(() => {
    const seen = new Map<string, { slug: string; name: string; count: number }>();
    for (const n of allNotes)
      for (const t of n.tags) {
        const e = seen.get(t.slug) ?? { slug: t.slug, name: t.name, count: 0 };
        e.count++;
        seen.set(t.slug, e);
      }
    return [...seen.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  let pinnedCount = $derived(allNotes.filter((n) => n.highlighted).length);

  function inFolder(n: NoteCard, f: Folder): boolean {
    switch (f.kind) {
      case 'all':
        return true;
      case 'pinned':
        return n.highlighted;
      case 'category':
        return n.primaryCategory?.slug === f.slug || n.primaryCategory?.parentSlug === f.slug;
      case 'tag':
        return n.tags.some((t) => t.slug === f.slug);
    }
  }

  let folderName = $derived.by(() => {
    switch (folder.kind) {
      case 'all':
        return 'All notes';
      case 'pinned':
        return 'Pinned';
      case 'category': {
        const slug = folder.slug;
        return folders.find((f) => f.slug === slug)?.name ?? 'Notes';
      }
      case 'tag': {
        const slug = folder.slug;
        return '#' + (tags.find((t) => t.slug === slug)?.name ?? slug);
      }
    }
  });

  let visible = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const list = allNotes.filter(
      (n) =>
        inFolder(n, folder) &&
        (!q || n.title.toLowerCase().includes(q) || (n.description ?? '').toLowerCase().includes(q))
    );
    const time = (n: NoteCard) => (n.publishedAt ? new Date(n.publishedAt).getTime() : 0);
    if (sort === 'alpha') return list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'time') return list.sort((a, b) => a.readingTimeMinutes - b.readingTimeMinutes);
    return list.sort((a, b) => time(b) - time(a));
  });

  // Newest first reads like a notes app: pinned on top, then by month.
  let sections = $derived.by(() => {
    if (sort !== 'date' || query.trim()) return [{ label: '', notes: visible }];
    const out: { label: string; notes: NoteCard[] }[] = [];
    const pinned = folder.kind === 'pinned' ? [] : visible.filter((n) => n.highlighted);
    if (pinned.length) out.push({ label: 'Pinned', notes: pinned });
    const monthFmt = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
    for (const n of visible) {
      if (pinned.includes(n)) continue;
      const label = n.publishedAt ? monthFmt.format(new Date(n.publishedAt)) : 'Undated';
      const last = out[out.length - 1];
      if (last && last.label === label) last.notes.push(n);
      else out.push({ label, notes: [n] });
    }
    return out;
  });

  const thisYear = new Date().getFullYear();
  function shortDate(d: Date | null): string {
    if (!d) return '';
    const date = new Date(d);
    return new Intl.DateTimeFormat('en', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() === thisYear ? undefined : 'numeric'
    }).format(date);
  }

  let openSlug = $derived(page.params.slug ?? null);
  let reading = $derived(openSlug !== null);

  function isFolder(f: Folder): boolean {
    return JSON.stringify(f) === JSON.stringify(folder);
  }

  function choose(f: Folder) {
    folder = f;
    query = '';
  }

  // Keyboard: up and down walk the list, like a notes app.
  let listEl = $state<HTMLElement | null>(null);
  function onListKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = [...(listEl?.querySelectorAll<HTMLAnchorElement>('a.row') ?? [])];
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = links[Math.max(0, Math.min(links.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next) {
      e.preventDefault();
      next.focus();
      next.click();
    }
  }
</script>

{#snippet folderGlyph()}
  <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
    <path d="M2.75 5.75a2 2 0 0 1 2-2h3.1c.5 0 .98.19 1.35.53l1.1 1.02c.37.34.85.53 1.35.53h3.6a2 2 0 0 1 2 2v6.42a2 2 0 0 1-2 2H4.75a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" />
  </svg>
{/snippet}

{#snippet pinGlyph(size: number)}
  <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
    <path d="M12.6 2.9 17.1 7.4a.9.9 0 0 1-.25 1.45l-2.7 1.3-2.4 3.7.4 2.3a.9.9 0 0 1-1.52.8L3.05 9.37a.9.9 0 0 1 .8-1.52l2.3.4 3.7-2.4 1.3-2.7a.9.9 0 0 1 1.45-.25ZM6.4 13.6 3 17" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
{/snippet}

<AppWindow title="Notes" icon="/icons/app/notes.svg" scrollable={false}>
  <div class="notes" class:reading>
    <!-- Folders -->
    <aside class="folders" aria-label="Folders">
      <nav class="folder-list">
        <button class="side-row" class:is-active={isFolder({ kind: 'all' })} onclick={() => choose({ kind: 'all' })}>
          <span class="glyph">
            <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
              <rect x="4" y="2.75" width="12" height="14.5" rx="2.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" />
              <path d="M7 7h6M7 10h6M7 13h3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
            </svg>
          </span>
          <span class="label">All notes</span>
          <span class="side-count">{allNotes.length}</span>
        </button>
        {#if pinnedCount > 0}
          <button class="side-row" class:is-active={isFolder({ kind: 'pinned' })} onclick={() => choose({ kind: 'pinned' })}>
            <span class="glyph">{@render pinGlyph(17)}</span>
            <span class="label">Pinned</span>
            <span class="side-count">{pinnedCount}</span>
          </button>
        {/if}

        {#if folders.length}
          <div class="side-heading">Folders</div>
          {#each folders as f (f.slug)}
            <button
              class="side-row"
              class:is-active={isFolder({ kind: 'category', slug: f.slug })}
              onclick={() => choose({ kind: 'category', slug: f.slug })}
            >
              <span class="glyph">{@render folderGlyph()}</span>
              <span class="label">{f.name}</span>
              <span class="side-count">{f.count}</span>
            </button>
          {/each}
        {/if}

        {#if tags.length}
          <div class="side-heading">Tags</div>
          <div class="tag-cloud">
            {#each tags as t (t.slug)}
              <button
                class="tag-btn"
                aria-pressed={isFolder({ kind: 'tag', slug: t.slug })}
                onclick={() => choose({ kind: 'tag', slug: t.slug })}
              >#{t.name}</button>
            {/each}
          </div>
        {/if}
      </nav>

      {#if data.languages.length > 1}
        <div class="lang">
          <div class="segmented" role="group" aria-label="Language">
            {#each data.languages as l (l.code)}
              <a class="segment" class:is-active={l.code === data.lang} href="/notes/{l.code}" title={l.name}>{l.name}</a>
            {/each}
          </div>
        </div>
      {/if}
    </aside>

    <!-- Note list -->
    <section class="list" aria-label="Notes">
      <header class="list-head">
        <div class="list-title-row">
          <div>
            <h1 class="list-title">{folderName}</h1>
            <p class="list-count">{visible.length} note{visible.length === 1 ? '' : 's'}</p>
          </div>
          <label class="sort" title="Sort notes">
            <span class="visually-hidden">Sort</span>
            <select bind:value={sort} aria-label="Sort notes">
              <option value="date">Newest</option>
              <option value="alpha">A to Z</option>
              <option value="time">Quickest read</option>
            </select>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path d="M4.5 6.5 8 10l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </label>
        </div>

        <label class="search">
          <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
            <circle cx="8.8" cy="8.8" r="5.3" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="m12.8 12.8 3.7 3.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
          <input type="search" placeholder="Search" bind:value={query} aria-label="Search notes" />
        </label>

        <!-- Narrow windows: folders as a row of chips instead of a column. -->
        <div class="folder-chips" role="group" aria-label="Folders">
          <button class="chip" aria-pressed={isFolder({ kind: 'all' })} onclick={() => choose({ kind: 'all' })}>All</button>
          {#if pinnedCount > 0}
            <button class="chip" aria-pressed={isFolder({ kind: 'pinned' })} onclick={() => choose({ kind: 'pinned' })}>Pinned</button>
          {/if}
          {#each folders as f (f.slug)}
            <button class="chip" aria-pressed={isFolder({ kind: 'category', slug: f.slug })} onclick={() => choose({ kind: 'category', slug: f.slug })}>{f.name}</button>
          {/each}
        </div>
      </header>

      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="rows" bind:this={listEl} onkeydown={onListKey}>
        {#each sections as section, si (section.label + si)}
          {#if section.label}
            <h2 class="section-label">{section.label}</h2>
          {/if}
          <ul>
            {#each section.notes as n (n.noteId)}
              <li>
                <a
                  class="row"
                  class:open={n.slug === openSlug}
                  href="/notes/{data.lang}/{n.slug}"
                  aria-current={n.slug === openSlug ? 'page' : undefined}
                  data-sveltekit-noscroll
                >
                  <span class="row-title">
                    {#if n.highlighted}<span class="pin">{@render pinGlyph(13)}</span>{/if}
                    <span class="row-title-text">{n.title}</span>
                  </span>
                  <span class="row-sub">
                    <span class="row-date">{shortDate(n.publishedAt)}</span>
                    {#if n.description}<span class="row-snippet">{n.description}</span>{/if}
                  </span>
                  {#if folder.kind !== 'category' && n.primaryCategory}
                    <span class="row-folder">{@render folderGlyph()}{n.primaryCategory.name}</span>
                  {/if}
                </a>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="empty">{query ? `No notes match “${query}”.` : 'No notes here yet.'}</p>
        {/each}
      </div>
    </section>

    <!-- The open note (or a hint to pick one) -->
    <main class="reader vt-content">
      {@render children()}
    </main>
  </div>
</AppWindow>

<style>
  /* Folders | list | reader. The reader is the brightest surface, the list
     sits between it and the frosted folder column. */
  .notes {
    display: grid;
    grid-template-columns: 216px 320px minmax(0, 1fr);
    height: 100%;
    overflow: hidden;
    font-family: 'Lexend', sans-serif;
  }

  /* ── Folders ─────────────────────────────────────────── */
  .folders {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--ui-line);
  }

  .folder-list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 1px;
    overflow-y: auto;
    padding: 12px 10px;
  }

  .folder-list .side-row {
    width: 100%;
    border: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }

  .folder-list .side-row:hover {
    background: var(--ui-fill);
  }

  /* Selection in the Notes yellow. */
  .folder-list .side-row.is-active {
    background: rgba(242, 182, 0, 0.2);
  }

  .glyph {
    display: grid;
    flex: none;
    color: #d49a00;
  }

  .label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tag-cloud {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 2px 6px;
  }

  .tag-btn {
    height: 26px;
    padding: 0 9px;
    border: 0;
    border-radius: 7px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: var(--ui-muted);
    cursor: pointer;
  }

  .tag-btn:hover {
    color: var(--ui-ink);
  }

  .tag-btn[aria-pressed='true'] {
    background: rgba(242, 182, 0, 0.25);
    color: #7a5600;
  }

  .lang {
    padding: 10px;
    border-top: 1px solid var(--ui-line);
  }

  .lang .segmented {
    display: flex;
  }

  .lang .segment {
    flex: 1;
  }

  /* ── List ────────────────────────────────────────────── */
  .list {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--ui-line);
    background: rgba(255, 255, 255, 0.35);
  }

  .list-head {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 14px 10px;
  }

  .list-title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 0 4px;
  }

  .list-title {
    overflow: hidden;
    font-family: var(--ui-heading);
    font-size: 24px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.02em;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--ui-ink);
  }

  .list-count {
    margin-top: 2px;
    font-size: 12.5px;
    color: var(--ui-faint);
  }

  .sort {
    position: relative;
    display: flex;
    align-items: center;
    flex: none;
    margin-top: 2px;
    color: var(--ui-muted);
  }

  .sort select {
    height: 30px;
    padding: 0 26px 0 11px;
    border: 0;
    border-radius: 8px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 12.5px;
    color: var(--ui-ink);
    appearance: none;
    cursor: pointer;
  }

  .sort svg {
    position: absolute;
    right: 9px;
    pointer-events: none;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 11px;
    border-radius: 10px;
    background: var(--ui-fill);
    color: var(--ui-faint);
    transition: background 120ms ease, box-shadow 120ms ease;
  }

  .search:focus-within {
    background: #fff;
    box-shadow: 0 0 0 2px rgba(242, 182, 0, 0.55);
  }

  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-family: 'Lexend', sans-serif;
    font-size: 13.5px;
    color: var(--ui-ink);
  }

  .folder-chips {
    display: none;
    gap: 6px;
    overflow-x: auto;
    margin: 0 -14px;
    padding: 0 14px 2px;
    scrollbar-width: none;
  }

  .chip {
    flex: none;
    height: 30px;
    padding: 0 13px;
    border: 0;
    border-radius: 999px;
    background: var(--ui-fill);
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: var(--ui-muted);
    cursor: pointer;
  }

  .chip[aria-pressed='true'] {
    background: var(--ui-ink);
    color: #fff;
  }

  .rows {
    flex: 1;
    overflow-y: auto;
    padding: 0 8px 16px;
  }

  .section-label {
    padding: 14px 12px 6px;
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 600;
    color: var(--ui-ink);
  }

  .rows ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* One note: title, then date and the first line of it, like Notes. Rows
     are split by hairlines that disappear around the selected one. */
  .row {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 11px 12px;
    border-radius: 11px;
    color: var(--ui-ink);
    text-decoration: none;
    transition: background 120ms ease;
  }

  li + li .row::before {
    content: '';
    position: absolute;
    top: 0;
    left: 12px;
    right: 12px;
    height: 1px;
    background: var(--ui-line);
  }

  li:has(.row.open) + li .row::before,
  .row.open::before,
  .row:hover::before,
  li:has(.row:hover) + li .row::before {
    opacity: 0;
  }

  .row:hover {
    background: rgba(18, 21, 28, 0.035);
  }

  .row.open {
    background: rgba(242, 182, 0, 0.22);
  }

  .row:focus-visible {
    outline: 2px solid #d49a00;
    outline-offset: -2px;
  }

  .row-title {
    display: flex;
    align-items: center;
    gap: 5px;
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .row-title-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pin {
    display: grid;
    flex: none;
    color: #d49a00;
  }

  .row-sub {
    display: flex;
    gap: 8px;
    overflow: hidden;
    font-size: 12.5px;
    white-space: nowrap;
  }

  .row-date {
    flex: none;
    color: var(--ui-ink);
    opacity: 0.75;
  }

  .row-snippet {
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ui-faint);
  }

  .row-folder {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 2px;
    font-size: 12px;
    color: var(--ui-faint);
  }

  .row-folder :global(svg) {
    width: 13px;
    height: 13px;
    color: #d49a00;
  }

  .empty {
    padding: 32px 16px;
    font-size: 13.5px;
    text-align: center;
    color: var(--ui-faint);
  }

  /* ── Reader ──────────────────────────────────────────── */
  .reader {
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.72);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  /* Narrower windows: folders move into chips above the list. */
  @media (max-width: 1180px) {
    .notes {
      grid-template-columns: 300px minmax(0, 1fr);
    }

    .folders {
      display: none;
    }

    .folder-chips {
      display: flex;
    }
  }

  /* Phones: a stack. The list, or the open note on its own. */
  @media (max-width: 768px) {
    .notes {
      display: block;
    }

    .list {
      height: 100%;
      border: 0;
      background: none;
    }

    .notes.reading .list,
    .notes:not(.reading) .reader {
      display: none;
    }

    .reader {
      height: 100%;
      background: none;
    }

    .list-title {
      font-size: 30px;
    }

    .rows {
      padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 20px);
    }

    .row {
      padding: 13px 12px;
    }
  }
</style>
