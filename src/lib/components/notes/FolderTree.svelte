<script lang="ts">
  import type { CategoryGroup } from '$lib/server/notes-queries';

  let {
    groups,
    lang,
    currentSlug = undefined,
  }: { groups: CategoryGroup[]; lang: string; currentSlug?: string } = $props();

  let currentGroupId = $derived(
    groups.find((g) => g.notes.some((n) => n.slug === currentSlug))?.categoryId ?? null,
  );

  let collapsed = $state<Record<string, boolean>>({});

  function key(g: CategoryGroup): string {
    return g.categoryId != null ? String(g.categoryId) : '__uncategorized__';
  }

  function isExpanded(g: CategoryGroup): boolean {
    return collapsed[key(g)] !== true;
  }

  function toggle(g: CategoryGroup): void {
    collapsed[key(g)] = isExpanded(g);
  }
</script>

<nav class="folder-tree" aria-label="Notes navigation">
  {#each groups as group (group.categoryId)}
    <div class="folder">
      <button
        class="folder__header"
        class:folder__header--active={group.categoryId === currentGroupId}
        onclick={() => toggle(group)}
        aria-expanded={isExpanded(group)}
      >
        <span class="chevron">{isExpanded(group) ? '▾' : '▸'}</span>
        <span class="folder__name">{group.categoryName}</span>
        <span class="folder__count">{group.notes.length}</span>
      </button>

      {#if isExpanded(group)}
        <ul class="folder__notes">
          {#each group.notes as note (note.noteId)}
            <li>
              <a
                class="folder__note"
                class:folder__note--current={note.slug === currentSlug}
                href="/notes/{lang}/{note.slug}"
              >
                <span class="note-title">{note.title}</span>
                {#if note.publishedAt}
                  <span class="note-date">
                    {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
                      new Date(note.publishedAt),
                    )}
                  </span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/each}
</nav>

<style>
  .folder-tree {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    padding: 8px 0;
  }
  .folder {
    margin-bottom: 2px;
  }
  .folder__header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 6px;
    text-align: left;
    color: rgba(0, 0, 0, 0.7);
    transition: background 0.1s;
  }
  .folder__header:hover {
    background: rgba(0, 0, 0, 0.05);
  }
  .folder__header--active {
    color: #000;
    font-weight: 600;
  }
  .chevron {
    font-size: 10px;
    color: rgba(0, 0, 0, 0.35);
    flex-shrink: 0;
    width: 10px;
  }
  .folder__name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .folder__count {
    font-size: 11px;
    background: rgba(0, 0, 0, 0.07);
    border-radius: 10px;
    padding: 1px 6px;
    color: rgba(0, 0, 0, 0.45);
    flex-shrink: 0;
  }
  .folder__notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .folder__note {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 3px 10px 3px 26px;
    text-decoration: none;
    border-radius: 4px;
    color: rgba(0, 0, 0, 0.6);
    transition: background 0.1s;
    gap: 6px;
  }
  .folder__note:hover {
    background: rgba(0, 0, 0, 0.04);
    color: #000;
  }
  .folder__note--current {
    font-weight: 600;
    color: #000;
  }
  .note-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note-date {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
    flex-shrink: 0;
  }
</style>
