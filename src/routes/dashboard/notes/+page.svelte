<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let statusFilter = $state<'all' | 'draft' | 'published' | 'unlisted'>('all');
  let langFilter = $state('all');
  let searchQuery = $state('');

  let filteredNotes = $derived(
    data.notes.filter((n) => {
      if (langFilter !== 'all' && !n.translations.some((t) => t.lang === langFilter)) return false;
      if (statusFilter !== 'all' && !n.translations.some((t) => t.status === statusFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!n.translations.some((t) => t.title.toLowerCase().includes(q))) return false;
      }
      return true;
    }),
  );

  function displayTitle(translations: typeof data.notes[0]['translations']): string {
    if (langFilter !== 'all') {
      const t = translations.find((t) => t.lang === langFilter);
      if (t) return t.title;
    }
    return translations[0]?.title ?? '(untitled)';
  }

  function primaryStatus(translations: typeof data.notes[0]['translations']): string {
    if (langFilter !== 'all') {
      return translations.find((t) => t.lang === langFilter)?.status ?? '—';
    }
    if (translations.some((t) => t.status === 'published')) return 'published';
    if (translations.some((t) => t.status === 'unlisted')) return 'unlisted';
    return 'draft';
  }

  const statusColors: Record<string, string> = {
    published: '#16a34a',
    unlisted: '#d97706',
    draft: '#6b7280',
    '—': '#6b7280',
  };

  let deletingId = $state<number | null>(null);
</script>

<svelte:head><title>Notes — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Notes" actionLabel="New note" actionHref="/dashboard/notes/new" />

<div class="filters">
  <input class="filter-search" type="search" placeholder="Search notes…" bind:value={searchQuery} aria-label="Search notes" />
  <select class="filter-select" bind:value={statusFilter} aria-label="Filter by status">
    <option value="all">All statuses</option>
    <option value="draft">Draft</option>
    <option value="published">Published</option>
    <option value="unlisted">Unlisted</option>
  </select>
  <select class="filter-select" bind:value={langFilter} aria-label="Filter by language">
    <option value="all">All languages</option>
    {#each data.languages as lang (lang.code)}
      <option value={lang.code}>{lang.name}</option>
    {/each}
  </select>
</div>

{#if filteredNotes.length === 0}
  <p class="empty">No notes match the current filters.</p>
{:else}
  <table class="notes-table">
    <thead>
      <tr>
        <th>Title</th><th>Languages</th><th>Status</th><th>Date</th><th>Read</th><th></th>
      </tr>
    </thead>
    <tbody>
      {#each filteredNotes as n (n.noteId)}
        <tr class:row--highlighted={n.highlighted}>
          <td><a class="note-link" href="/dashboard/notes/{n.noteId}">{displayTitle(n.translations)}</a></td>
          <td>
            <div class="lang-badges">
              {#each data.languages as lang (lang.code)}
                {@const has = n.translations.some((t) => t.lang === lang.code)}
                <span class="lang-badge" class:lang-badge--missing={!has}>{lang.code.toUpperCase()}</span>
              {/each}
            </div>
          </td>
          <td>
            <span class="status-badge" style="color: {statusColors[primaryStatus(n.translations)]}">{primaryStatus(n.translations)}</span>
          </td>
          <td class="muted">
            {n.translations[0]?.publishedAt ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(n.translations[0].publishedAt)) : '—'}
          </td>
          <td class="muted">{n.translations[0]?.readingTimeMinutes ? `${n.translations[0].readingTimeMinutes} min` : '—'}</td>
          <td>
            <div class="row-actions">
              <a class="btn-sm" href="/dashboard/notes/{n.noteId}">Edit</a>
              <form method="POST" action="?/delete" use:enhance={({ cancel }) => {
                if (!confirm('Delete this note and all its translations?')) cancel();
                deletingId = n.noteId;
                return async ({ update }) => { deletingId = null; update(); };
              }}>
                <input type="hidden" name="note_id" value={n.noteId} />
                <button class="btn-sm btn-sm--danger" type="submit" disabled={deletingId === n.noteId}>{deletingId === n.noteId ? '…' : 'Delete'}</button>
              </form>
            </div>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
{/if}

<style>
  .filters { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
  .filter-search { font-family: Lexend, sans-serif; font-size: 13px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; padding: 6px 10px; flex: 1; min-width: 160px; background: rgba(255,255,255,0.8); }
  .filter-select { font-family: Lexend, sans-serif; font-size: 13px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; padding: 6px 10px; background: rgba(255,255,255,0.8); }
  .empty { font-family: Lexend, sans-serif; font-size: 14px; color: rgba(0,0,0,0.4); margin-top: 32px; }
  .notes-table { width: 100%; border-collapse: collapse; font-family: Lexend, sans-serif; font-size: 13px; }
  .notes-table th { text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(0,0,0,0.4); padding: 6px 12px; border-bottom: 1px solid rgba(0,0,0,0.1); }
  .notes-table td { padding: 10px 12px; border-bottom: 1px solid rgba(0,0,0,0.06); vertical-align: middle; }
  .row--highlighted td:first-child { border-left: 3px solid #000; }
  .note-link { color: #111; text-decoration: none; font-weight: 500; }
  .note-link:hover { text-decoration: underline; }
  .lang-badges { display: flex; gap: 4px; }
  .lang-badge { font-size: 10px; font-weight: 600; letter-spacing: 0.05em; background: #000; color: #fff; border-radius: 3px; padding: 1px 5px; }
  .lang-badge--missing { background: rgba(0,0,0,0.12); color: rgba(0,0,0,0.35); }
  .status-badge { font-size: 12px; font-weight: 500; }
  .muted { color: rgba(0,0,0,0.45); }
  .row-actions { display: flex; gap: 6px; align-items: center; }
  .btn-sm { font-family: Lexend, sans-serif; font-size: 12px; padding: 4px 10px; border-radius: 5px; background: rgba(0,0,0,0.07); color: #111; border: none; cursor: pointer; text-decoration: none; transition: background 0.1s; }
  .btn-sm:hover { background: rgba(0,0,0,0.13); }
  .btn-sm--danger { color: #b91c1c; }
  .btn-sm--danger:hover { background: #fee2e2; }
</style>
