<script lang="ts">
  import type { NoteCard } from '$lib/server/notes-queries';

  let { note, lang }: { note: NoteCard; lang: string } = $props();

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
  <!-- Top meta: category on left, reading time on right -->
  <div class="note-card__top">
    {#if categoryLabel}
      <span class="note-card__category">{categoryLabel}</span>
    {:else}
      <span></span>
    {/if}
    {#if note.readingTimeMinutes > 0}
      <span class="note-card__read-time">{note.readingTimeMinutes} min</span>
    {/if}
  </div>

  <!-- Primary: title -->
  <div class="note-card__title">{note.title}</div>

  <!-- Secondary: description -->
  {#if note.description}
    <p class="note-card__description">{note.description}</p>
  {/if}

  <!-- Bottom: date left, tags right -->
  <div class="note-card__bottom">
    <span class="note-card__date">{formattedDate}</span>
    {#if visibleTags.length > 0}
      <div class="note-card__tags">
        {#each visibleTags as tag (tag.id)}
          <span class="tag">{tag.name}</span>
        {/each}
        {#if hiddenTagCount > 0}
          <span class="tag tag--more">+{hiddenTagCount}</span>
        {/if}
      </div>
    {/if}
  </div>
</a>

<style>
  .note-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    background: rgba(255, 255, 255, 0.75);
    border-radius: 10px;
    padding: 14px 16px 12px;
    text-decoration: none;
    color: inherit;
    border: 1px solid rgba(0, 0, 0, 0.07);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    transition: box-shadow 0.15s, border-color 0.15s, transform 0.15s;
    min-height: 100px;
  }
  .note-card:hover {
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
    border-color: rgba(0, 0, 0, 0.13);
    transform: translateY(-1px);
  }

  /* Top row: category ← → reading time */
  .note-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .note-card__category {
    font-family: Lexend, sans-serif;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: rgba(0, 0, 0, 0.38);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .note-card__read-time {
    font-family: Lexend, sans-serif;
    font-size: 10px;
    color: rgba(0, 0, 0, 0.35);
    flex-shrink: 0;
    white-space: nowrap;
  }

  /* Title — dominant */
  .note-card__title {
    font-family: Lexend, sans-serif;
    font-weight: 600;
    font-size: 15px;
    line-height: 1.4;
    color: #111;
  }

  /* Description — supporting */
  .note-card__description {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    line-height: 1.6;
    color: rgba(0, 0, 0, 0.52);
    margin: 0;
    flex: 1;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Bottom row: date ← → tags */
  .note-card__bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 2px;
  }
  .note-card__date {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.35);
    white-space: nowrap;
  }
  .note-card__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    justify-content: flex-end;
  }
  .tag {
    font-size: 10px;
    font-family: Lexend, sans-serif;
    background: rgba(0, 0, 0, 0.05);
    border-radius: 4px;
    padding: 2px 6px;
    color: rgba(0, 0, 0, 0.45);
    white-space: nowrap;
  }
  .tag--more {
    background: transparent;
    color: rgba(0, 0, 0, 0.3);
  }
</style>
