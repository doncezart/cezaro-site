<script lang="ts">
  import type { CategoryGroup } from '$lib/server/notes-queries';

  let {
    groups,
    lang,
    currentSlug = undefined,
    activeCategorySlug = undefined,
  }: {
    groups: CategoryGroup[];
    lang: string;
    currentSlug?: string;
    activeCategorySlug?: string | null;
  } = $props();

  // manualExpanded: true = forced expanded, false = forced collapsed, undefined = auto
  let manualExpanded = $state<Record<string, boolean>>({});

  function key(g: CategoryGroup): string {
    return g.categoryId != null ? String(g.categoryId) : '__uncategorized__';
  }

  function isExpanded(g: CategoryGroup): boolean {
    const k = key(g);
    if (k in manualExpanded) return manualExpanded[k];
    // Auto-expand: contains current note, or matches the active category filter
    return (
      (!!currentSlug && g.notes.some((n) => n.slug === currentSlug)) ||
      (!!activeCategorySlug && g.categorySlug === activeCategorySlug)
    );
  }

  function toggle(g: CategoryGroup): void {
    manualExpanded = { ...manualExpanded, [key(g)]: !isExpanded(g) };
  }

  function expandCategory(g: CategoryGroup): void {
    manualExpanded = { ...manualExpanded, [key(g)]: true };
  }

  let currentGroupId = $derived(
    groups.find((g) => g.notes.some((n) => n.slug === currentSlug))?.categoryId ?? null,
  );

  let sortedGroups = $derived(
    [...groups].sort((a, b) =>
      (a.categoryName ?? '').localeCompare(b.categoryName ?? '')
    )
  );
</script>

{#snippet folderGlyph()}
  <svg class="folder__glyph" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
    <path d="M2.75 5.75a2 2 0 0 1 2-2h3.1c.5 0 .98.19 1.35.53l1.1 1.02c.37.34.85.53 1.35.53h3.6a2 2 0 0 1 2 2v6.42a2 2 0 0 1-2 2H4.75a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" />
  </svg>
{/snippet}

<nav class="folder-tree" aria-label="Notes navigation">
  {#each sortedGroups as group (group.categoryId)}
    <div class="folder">
      <div
        class="folder__header-row"
        class:folder__header-row--active={group.categoryId === currentGroupId}
      >
        {#if group.categorySlug}
          <a
            class="folder__name-btn"
            href="/notes/{lang}?category={group.categorySlug}"
            onclick={() => expandCategory(group)}
          >
            {@render folderGlyph()}
            <span class="folder__name">{group.categoryName}</span>
            <span class="folder__count">{group.notes.length}</span>
          </a>
        {:else}
          <span class="folder__name-btn folder__name-btn--plain">
            {@render folderGlyph()}
            <span class="folder__name">{group.categoryName}</span>
            <span class="folder__count">{group.notes.length}</span>
          </span>
        {/if}

        <button
          class="folder__arrow"
          onclick={() => toggle(group)}
          aria-expanded={isExpanded(group)}
          aria-label="Toggle {group.categoryName}"
          title={isExpanded(group) ? 'Collapse' : 'Expand'}
        >
          <svg class="chevron" class:open={isExpanded(group)} viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>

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
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-family: 'Lexend', sans-serif;
  }

  /* Folder row: [glyph name count | chevron] */
  .folder__header-row {
    position: relative;
    display: flex;
    align-items: center;
    border-radius: 9px;
    transition: background 120ms ease;
  }

  .folder__header-row:hover {
    background: var(--ui-fill);
  }

  .folder__header-row--active {
    background: var(--ui-selected);
  }

  .folder__name-btn {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    min-height: 34px;
    padding: 0 4px 0 10px;
    border-radius: 9px;
    font-size: 13.5px;
    color: var(--ui-ink);
    text-decoration: none;
  }

  .folder__header-row--active .folder__name-btn {
    font-weight: 500;
  }

  .folder__name-btn--plain {
    cursor: default;
  }

  /* The Notes app's own yellow. */
  .folder__glyph {
    flex: none;
    color: #e0a100;
  }

  .folder__name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .folder__count {
    flex: none;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--ui-faint);
  }

  .folder__arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    margin-right: 3px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: none;
    color: var(--ui-faint);
    cursor: pointer;
  }

  .folder__arrow:hover {
    background: var(--ui-fill-hover);
    color: var(--ui-ink);
  }

  .chevron {
    transition: transform 160ms var(--ease-out);
  }

  .chevron.open {
    transform: rotate(90deg);
  }

  /* Notes inside an open folder */
  .folder__notes {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 2px 0 6px;
    padding: 0;
    list-style: none;
  }

  .folder__note {
    display: flex;
    align-items: center;
    min-height: 30px;
    padding: 0 10px 0 36px;
    border-radius: 8px;
    font-size: 13px;
    color: var(--ui-muted);
    text-decoration: none;
    transition: background 120ms ease, color 120ms ease;
  }

  .folder__note:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  .folder__note--current {
    background: var(--ui-selected);
    color: var(--ui-ink);
    font-weight: 500;
  }

  .note-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
