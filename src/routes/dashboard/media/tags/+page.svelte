<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let newTagName = $state('');
  let renamingId = $state<number | null>(null);
  let renameValue = $state('');
  let deletingId = $state<number | null>(null);

  function startRename(tag: typeof data.tags[0]): void {
    renamingId = tag.id;
    renameValue = tag.name;
  }
</script>

<svelte:head><title>Tags — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Media tags" />

<form method="POST" action="?/create" use:enhance={() => {
  return ({ update }) => { newTagName = ''; update(); };
}} class="create-form">
  <input type="text" name="name" class="text-input" bind:value={newTagName} placeholder="New tag name…" required />
  <button type="submit" class="btn-primary">Add tag</button>
</form>

{#if data.tags.length === 0}
  <p class="empty">No tags yet.</p>
{:else}
  <div class="tag-list">
    {#each data.tags as tag (tag.id)}
      <div class="tag-row">
        {#if renamingId === tag.id}
          <form method="POST" action="?/rename" use:enhance={() => {
            return ({ update }) => { renamingId = null; update(); };
          }} class="rename-form">
            <input type="hidden" name="id" value={tag.id} />
            <input type="text" name="name" class="text-input text-input--inline" bind:value={renameValue} required />
            <button type="submit" class="btn-save">Save</button>
            <button type="button" class="btn-cancel-inline" onclick={() => (renamingId = null)}>Cancel</button>
          </form>
        {:else}
          <span class="tag-name">{tag.name}</span>
          <span class="tag-slug">{tag.slug}</span>
        {/if}
        <div class="tag-actions">
          {#if renamingId !== tag.id}
            <button class="action-edit" onclick={() => startRename(tag)}>Rename</button>
          {/if}
          {#if deletingId === tag.id}
            <form method="POST" action="?/delete" use:enhance={() => {
              return ({ update }) => { deletingId = null; update(); };
            }}>
              <input type="hidden" name="id" value={tag.id} />
              <button type="submit" class="action-delete action-delete--confirm">Confirm</button>
            </form>
            <button class="action-cancel" onclick={() => (deletingId = null)}>Cancel</button>
          {:else}
            <button class="action-delete" onclick={() => (deletingId = tag.id)}>Delete</button>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .create-form { display: flex; gap: 10px; align-items: center; margin-bottom: 24px; max-width: 400px; }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; flex: 1; }
  .text-input--inline { width: 180px; flex: none; }
  .btn-primary { padding: 8px 16px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; white-space: nowrap; }
  .empty { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .tag-list { display: flex; flex-direction: column; gap: 3px; }
  .tag-row { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 7px; background: rgba(255,255,255,0.6); border: 1px solid rgba(0,0,0,0.06); }
  .tag-name { font-family: Lexend, sans-serif; font-size: 13px; color: #1a1a1a; font-weight: 500; }
  .tag-slug { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.35); flex: 1; }
  .rename-form { display: flex; align-items: center; gap: 6px; flex: 1; }
  .btn-save { padding: 5px 12px; background: #1a1a1a; color: #fff; border: none; border-radius: 5px; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .btn-cancel-inline { padding: 5px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .tag-actions { display: flex; gap: 6px; align-items: center; }
  .action-edit { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; background: transparent; }
  .action-delete { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(200,50,50,0.3); border-radius: 5px; background: transparent; color: #c53030; }
  .action-delete--confirm { background: #c53030; color: #fff; border-color: #c53030; }
  .action-cancel { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; }
</style>
