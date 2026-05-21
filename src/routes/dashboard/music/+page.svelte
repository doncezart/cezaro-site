<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let tab = $state<'songs' | 'albums'>('songs');
  let deletingId = $state<number | null>(null);
</script>

<svelte:head><title>Music — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader
  title="Music"
  actionLabel={tab === 'songs' ? 'Add song' : 'Add album'}
  actionHref={tab === 'songs' ? '/dashboard/music/new' : '/dashboard/music/albums/new'}
/>

<div class="tabs">
  <button class="tab" class:tab--active={tab === 'songs'} onclick={() => (tab = 'songs')}>
    Songs ({data.songs.length})
  </button>
  <button class="tab" class:tab--active={tab === 'albums'} onclick={() => (tab = 'albums')}>
    Albums ({data.albums.length})
  </button>
</div>

{#if tab === 'songs'}
  {#if data.songs.length === 0}
    <p class="empty">No songs yet.</p>
  {:else}
    <div class="item-list">
      {#each data.songs as s (s.id)}
        <div class="item-row">
          {#if s.thumbnailUrl}
            <img src={s.thumbnailUrl} alt="" class="item-thumb" />
          {:else}
            <div class="item-thumb item-thumb--ph" aria-hidden="true">♪</div>
          {/if}
          <div class="item-info">
            <span class="item-title">{s.title}</span>
            <span class="item-meta">{s.artist}{s.year ? ' · ' + s.year : ''}</span>
          </div>
          <div class="item-actions">
            <a href="/dashboard/music/{s.id}" class="btn-edit">Edit</a>
            {#if deletingId === s.id}
              <form method="POST" action="?/deleteSong" use:enhance={() => ({ update }) => { deletingId = null; update(); }}>
                <input type="hidden" name="id" value={s.id} />
                <button type="submit" class="btn-del btn-del--confirm">Confirm</button>
              </form>
              <button class="btn-cancel" onclick={() => (deletingId = null)}>Cancel</button>
            {:else}
              <button class="btn-del" onclick={() => (deletingId = s.id)}>Delete</button>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
{:else}
  {#if data.albums.length === 0}
    <p class="empty">No albums yet.</p>
  {:else}
    <div class="item-list">
      {#each data.albums as album (album.id)}
        <div class="item-row">
          {#if album.thumbnailUrl}
            <img src={album.thumbnailUrl} alt="" class="item-thumb" />
          {:else}
            <div class="item-thumb item-thumb--ph" aria-hidden="true">💿</div>
          {/if}
          <div class="item-info">
            <span class="item-title">{album.title}</span>
            <span class="item-meta">{album.artist ?? ''}{ album.year ? ' · ' + album.year : ''}</span>
          </div>
          <div class="item-actions">
            <a href="/dashboard/music/albums/{album.id}" class="btn-edit">Edit</a>
            {#if deletingId === album.id}
              <form method="POST" action="?/deleteAlbum" use:enhance={() => ({ update }) => { deletingId = null; update(); }}>
                <input type="hidden" name="id" value={album.id} />
                <button type="submit" class="btn-del btn-del--confirm">Confirm</button>
              </form>
              <button class="btn-cancel" onclick={() => (deletingId = null)}>Cancel</button>
            {:else}
              <button class="btn-del" onclick={() => (deletingId = album.id)}>Delete</button>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .tabs { display:flex; gap:4px; margin:16px 0 12px; }
  .tab { padding:6px 14px; border-radius:8px; border:1px solid rgba(0,0,0,0.1); background:rgba(0,0,0,0.03); font-family:'Lexend',sans-serif; font-size:13px; cursor:pointer; color:rgba(0,0,0,0.6); }
  .tab:hover { background:rgba(0,0,0,0.07); }
  .tab--active { background:#1a1a1a; color:white; border-color:#1a1a1a; }
  .empty { font-family:'Lexend',sans-serif; font-size:14px; color:rgba(0,0,0,0.4); }
  .item-list { display:flex; flex-direction:column; gap:1px; }
  .item-row { display:flex; align-items:center; gap:12px; padding:10px 12px; background:white; border:1px solid rgba(0,0,0,0.07); border-radius:8px; }
  .item-thumb { width:48px; height:48px; border-radius:6px; object-fit:cover; flex-shrink:0; }
  .item-thumb--ph { background:rgba(0,0,0,0.05); display:flex; align-items:center; justify-content:center; font-size:20px; }
  .item-info { flex:1; display:flex; flex-direction:column; gap:2px; min-width:0; }
  .item-title { font-family:'Lexend',sans-serif; font-size:14px; font-weight:500; color:#1a1a1a; }
  .item-meta { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.45); }
  .item-actions { display:flex; gap:8px; align-items:center; flex-shrink:0; }
  .btn-edit { padding:5px 12px; background:rgba(0,0,0,0.05); border:1px solid rgba(0,0,0,0.09); border-radius:6px; font-family:'Lexend',sans-serif; font-size:12px; color:#1a1a1a; text-decoration:none; }
  .btn-edit:hover { background:rgba(0,0,0,0.09); }
  .btn-del { padding:5px 12px; background:none; border:1px solid rgba(220,38,38,0.3); border-radius:6px; font-family:'Lexend',sans-serif; font-size:12px; color:#dc2626; cursor:pointer; }
  .btn-del:hover, .btn-del--confirm { background:rgba(220,38,38,0.06); }
  .btn-cancel { padding:5px 12px; background:none; border:1px solid rgba(0,0,0,0.12); border-radius:6px; font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5); cursor:pointer; }
</style>
