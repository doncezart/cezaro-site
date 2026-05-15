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
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(note.publishedAt))
    : '';
</script>

<a class="note-card" href="/notes/{lang}/{note.slug}">
  <div class="note-card__title">{note.title}</div>
  {#if categoryLabel}
    <div class="note-card__category">{categoryLabel}</div>
  {/if}
  {#if note.tags.length > 0}
    <div class="note-card__tags">
      {#each visibleTags as tag (tag.id)}
        <span class="tag">{tag.name}</span>
      {/each}
      {#if hiddenTagCount > 0}
        <span class="tag tag--more">+{hiddenTagCount}</span>
      {/if}
    </div>
  {/if}
  <div class="note-card__meta">
    {#if formattedDate}<span>{formattedDate}</span>{/if}
    {#if note.readingTimeMinutes > 0}
      <span>· {note.readingTimeMinutes} min read</span>
    {/if}
  </div>
  {#if note.description}
    <p class="note-card__description">{note.description}</p>
  {/if}
</a>

<style>
  .note-card {
    display: block;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 10px;
    padding: 14px 16px;
    text-decoration: none;
    color: inherit;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    transition: transform 0.15s, box-shadow 0.15s;
  }
  .note-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }
  .note-card__title {
    font-family: Lexend, sans-serif;
    font-weight: 600;
    font-size: 15px;
    margin-bottom: 4px;
    color: #111;
    line-height: 1.4;
  }
  .note-card__category {
    font-size: 11px;
    color: rgba(0, 0, 0, 0.45);
    margin-bottom: 6px;
  }
  .note-card__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 6px;
  }
  .tag {
    font-size: 11px;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 4px;
    padding: 2px 6px;
    color: rgba(0, 0, 0, 0.55);
  }
  .tag--more {
    background: transparent;
    color: rgba(0, 0, 0, 0.35);
  }
  .note-card__meta {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.4);
    display: flex;
    gap: 4px;
    margin-bottom: 6px;
  }
  .note-card__description {
    font-size: 13px;
    color: rgba(0, 0, 0, 0.55);
    margin: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.55;
  }
</style>
