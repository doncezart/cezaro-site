<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let deletingId = $state<number | null>(null);
</script>

<svelte:head><title>Albums — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Media albums" actionLabel="New album" actionHref="/dashboard/media/albums/new" />

{#if data.albums.length === 0}
  <p class="empty">No albums yet. <a href="/dashboard/media/albums/new">Create one.</a></p>
{:else}
  <div class="album-list">
    {#each data.albums as album, i (album.id)}
      <div class="album-row">
        <div class="album-order">
          <form method="POST" action="?/moveUp" use:enhance>
            <input type="hidden" name="id" value={album.id} />
            <button type="submit" class="order-btn" disabled={i === 0} aria-label="Move up">↑</button>
          </form>
          <form method="POST" action="?/moveDown" use:enhance>
            <input type="hidden" name="id" value={album.id} />
            <button type="submit" class="order-btn" disabled={i === data.albums.length - 1} aria-label="Move down">↓</button>
          </form>
        </div>
        <div class="album-info">
          <span class="album-name">{album.name}</span>
          <span class="album-slug">/media/{album.slug}</span>
        </div>
        <div class="album-actions">
          <a href="/dashboard/media/albums/{album.id}/edit" class="action-edit">Edit</a>
          {#if deletingId === album.id}
            <form method="POST" action="?/delete" use:enhance={() => {
              return ({ update }) => { deletingId = null; update(); };
            }}>
              <input type="hidden" name="id" value={album.id} />
              <button type="submit" class="action-delete action-delete--confirm">Confirm</button>
            </form>
            <button class="action-cancel" onclick={() => (deletingId = null)}>Cancel</button>
          {:else}
            <button class="action-delete" onclick={() => (deletingId = album.id)}>Delete</button>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .empty { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .album-list { display: flex; flex-direction: column; gap: 4px; }
  .album-row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.6); border: 1px solid rgba(0,0,0,0.06); }
  .album-order { display: flex; gap: 2px; }
  .order-btn { width: 24px; height: 24px; border: 1px solid rgba(0,0,0,0.12); border-radius: 4px; background: transparent; cursor: pointer; font-size: 12px; }
  .order-btn:disabled { opacity: 0.3; cursor: default; }
  .album-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .album-name { font-family: Lexend, sans-serif; font-size: 13px; color: #1a1a1a; font-weight: 500; }
  .album-slug { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.4); }
  .album-actions { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
  .action-edit { font-family: Lexend, sans-serif; font-size: 12px; color: #1a1a1a; text-decoration: none; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; }
  .action-delete { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(200,50,50,0.3); border-radius: 5px; background: transparent; color: #c53030; }
  .action-delete--confirm { background: #c53030; color: #fff; border-color: #c53030; }
  .action-cancel { font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; padding: 4px 10px; border: 1px solid rgba(0,0,0,0.12); border-radius: 5px; background: transparent; }
</style>
