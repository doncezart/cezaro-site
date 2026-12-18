<script lang="ts">
  import type { NoteCard } from '$lib/server/notes-queries';

  let { note, lang, showCategory = true }: { note: NoteCard; lang: string; showCategory?: boolean } = $props();

  const categoryLabel = note.primaryCategory
    ? note.primaryCategory.parentName
      ? `${note.primaryCategory.parentName} / ${note.primaryCategory.name}`
      : note.primaryCategory.name
    : null;

  const visibleTags = note.tags.slice(0, 3);
  const hiddenTagCount = note.tags.length - 3;

  const formattedDate = note.publishedAt
    ? new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date(note.publishedAt))
    : '';
</script>

<a class="note-card" href="/notes/{lang}/{note.slug}">
  {#if showCategory && categoryLabel}
    <span class="category">{categoryLabel}</span>
  {/if}

  <span class="title">{note.title}</span>

  {#if note.description}
    <p class="description">{note.description}</p>
  {/if}

  <span class="footer">
    <span>{formattedDate}</span>
    {#if visibleTags.length > 0}
      <span class="tags">
        {#each visibleTags as tag (tag.id)}
          <span class="tag">{tag.name}</span>
        {/each}
        {#if hiddenTagCount > 0}
          <span class="tag more">+{hiddenTagCount}</span>
        {/if}
      </span>
    {/if}
    {#if note.readingTimeMinutes > 0}
      <span class="read-time">{note.readingTimeMinutes} min read</span>
    {/if}
  </span>
</a>

<style>
  .note-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 156px;
    padding: 18px 20px 16px;
    border-radius: var(--ui-card-radius);
    background: var(--ui-card);
    box-shadow: var(--ui-card-shadow);
    color: var(--ui-ink);
    text-decoration: none;
    transition: box-shadow 180ms ease, transform 180ms var(--ease-out);
  }

  .note-card:hover {
    box-shadow: var(--ui-card-shadow-hover);
    transform: translateY(-2px);
  }

  .note-card:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }

  .category {
    overflow: hidden;
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: #a87900;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-family: var(--ui-heading);
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }

  .description {
    display: -webkit-box;
    flex: 1;
    overflow: hidden;
    margin: 0;
    font-family: 'Lexend', sans-serif;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--ui-muted);
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .footer {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: var(--ui-faint);
    white-space: nowrap;
  }

  .tags {
    display: flex;
    gap: 4px;
    overflow: hidden;
  }

  .tag {
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--ui-fill);
    color: var(--ui-muted);
  }

  .tag.more {
    background: none;
  }

  .read-time {
    margin-left: auto;
  }
</style>
