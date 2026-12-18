<script lang="ts">
  /** No note open yet: the reader shows a quiet hint (on phones it's hidden and the list fills the screen). */
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let total = $derived(data.navGroups.reduce((n, g) => n + g.notes.length, 0));
</script>

<svelte:head>
  <title>Notes — ceza.ro</title>
  <meta name="description" content="Notes, essays, and thoughts by Cezar Gabriel." />
  <link rel="alternate" type="application/rss+xml" title="ceza.ro notes ({data.lang})" href="https://ceza.ro/notes/{data.lang}/rss.xml" />
</svelte:head>

<div class="empty">
  <img src="/icons/app/notes.svg" alt="" width="64" height="64" />
  {#if total > 0}
    <p class="title">No note selected</p>
    <p class="hint">Pick one of the {total} note{total === 1 ? '' : 's'} to read it.</p>
  {:else}
    <p class="title">No notes yet</p>
    <p class="hint">New notes will show up here.</p>
  {/if}
</div>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 100%;
    padding: 24px;
    font-family: 'Lexend', sans-serif;
    text-align: center;
  }

  img {
    margin-bottom: 14px;
    opacity: 0.9;
    filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.12));
  }

  .title {
    font-family: var(--ui-heading);
    font-size: 20px;
    font-weight: 600;
    color: var(--ui-ink);
  }

  .hint {
    font-size: 14px;
    color: var(--ui-faint);
  }
</style>
