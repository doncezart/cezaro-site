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
</script>

<nav class="folder-tree" aria-label="Notes navigation">
  {#each groups as group (group.categoryId)}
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
            <span class="folder__name">{group.categoryName}</span>
            <span class="folder__count">{group.notes.length}</span>
          </a>
        {:else}
          <span class="folder__name-btn folder__name-btn--plain">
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
          {isExpanded(group) ? '▾' : '▸'}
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

  /* Header row: [name link | arrow button] */
  .folder__header-row {
    display: flex;
    align-items: center;
    gap: 2px;
    border-radius: 6px;
  }
  .folder__header-row--active .folder__name-btn {
    color: #000;
    font-weight: 600;
  }

  /* Clickable name area */
  .folder__name-btn {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 4px 5px 10px;
    border-radius: 6px;
    text-decoration: none;
    color: rgba(0, 0, 0, 0.7);
    transition: background 0.1s, color 0.1s;
    min-width: 0;
    cursor: pointer;
  }
  .folder__name-btn:hover {
    background: rgba(0, 0, 0, 0.06);
    color: #000;
  }
  .folder__name-btn--plain {
    cursor: default;
  }
  .folder__name-btn--plain:hover {
    background: none;
  }

  /* Separate arrow toggle button on the right */
  .folder__arrow {
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: none;
    cursor: pointer;
    border-radius: 5px;
    color: rgba(0, 0, 0, 0.35);
    font-size: 10px;
    transition: background 0.1s, color 0.1s;
  }
  .folder__arrow:hover {
    background: rgba(0, 0, 0, 0.07);
    color: rgba(0, 0, 0, 0.65);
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

  /* Notes list */
  .folder__notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .folder__note {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 3px 10px 3px 22px;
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
    background: rgba(0, 0, 0, 0.04);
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
