<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let title = $state(data.album.title);
  let artist = $state(data.album.artist ?? '');
  let year = $state(data.album.year?.toString() ?? '');
  let thumbnailUrl = $state(data.album.thumbnailUrl ?? '');
  let blurDataUrl = $state(data.album.blurDataUrl ?? '');
  let spotifyUrl = $state(data.album.spotifyUrl ?? '');
  let appleMusicUrl = $state(data.album.appleMusicUrl ?? '');
  let youtubeUrl = $state(data.album.youtubeUrl ?? '');
  let tidalUrl = $state(data.album.tidalUrl ?? '');
  let soundcloudUrl = $state(data.album.soundcloudUrl ?? '');
  let bandcampUrl = $state(data.album.bandcampUrl ?? '');

  let selectedSongId = $state('');
  let newTrackNumber = $state(data.joins.length + 1);
  let confirmDelete = $state(false);

  let albumSongIdSet = $derived(new Set(data.albumSongIds));
  let availableSongs = $derived(data.allSongs.filter((s) => !albumSongIdSet.has(s.id)));
</script>

<svelte:head><title>Edit "{data.album.title}" — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Edit album" />

{#if form?.error}<p class="msg msg--error">{form.error}</p>{/if}
{#if form?.saved}<p class="msg msg--ok">Saved.</p>{/if}

<section class="card">
  <h2 class="card-title">Metadata</h2>
  <form method="POST" action="?/save" use:enhance class="form-grid">
    <label class="field"><span class="fl">Title *</span><input type="text" name="title" class="input" bind:value={title} required /></label>
    <label class="field"><span class="fl">Artist</span><input type="text" name="artist" class="input" bind:value={artist} /></label>
    <label class="field field--narrow"><span class="fl">Year</span><input type="number" name="year" class="input" bind:value={year} min="1900" max="2100" /></label>
    <label class="field"><span class="fl">Thumbnail URL</span><input type="url" name="thumbnail_url" class="input" bind:value={thumbnailUrl} /></label>
    <label class="field"><span class="fl">Blur data URL</span><input type="text" name="blur_data_url" class="input" bind:value={blurDataUrl} /></label>
    <button type="submit" class="btn btn--primary" style="grid-column:1/-1">Save metadata</button>
  </form>
</section>

<section class="card">
  <h2 class="card-title">Streaming links <span class="hint">(leave blank = "Not available" in popup)</span></h2>
  <form method="POST" action="?/save" use:enhance class="form-grid">
    <input type="hidden" name="title" value={title} />
    <input type="hidden" name="artist" value={artist} />
    <input type="hidden" name="year" value={year} />
    <input type="hidden" name="thumbnail_url" value={thumbnailUrl} />
    <input type="hidden" name="blur_data_url" value={blurDataUrl} />
    <label class="field"><span class="fl">🎵 Spotify</span><input type="url" name="spotify_url" class="input" bind:value={spotifyUrl} placeholder="https://open.spotify.com/…" /></label>
    <label class="field"><span class="fl">🍎 Apple Music</span><input type="url" name="apple_music_url" class="input" bind:value={appleMusicUrl} placeholder="https://music.apple.com/…" /></label>
    <label class="field"><span class="fl">▶️ YouTube Music</span><input type="url" name="youtube_url" class="input" bind:value={youtubeUrl} placeholder="https://music.youtube.com/…" /></label>
    <label class="field"><span class="fl">🌊 Tidal</span><input type="url" name="tidal_url" class="input" bind:value={tidalUrl} placeholder="https://tidal.com/…" /></label>
    <label class="field"><span class="fl">☁️ SoundCloud</span><input type="url" name="soundcloud_url" class="input" bind:value={soundcloudUrl} placeholder="https://soundcloud.com/…" /></label>
    <label class="field"><span class="fl">🎸 Bandcamp</span><input type="url" name="bandcamp_url" class="input" bind:value={bandcampUrl} placeholder="https://…bandcamp.com/…" /></label>
    <button type="submit" class="btn btn--primary" style="grid-column:1/-1">Save streaming links</button>
  </form>
</section>

<section class="card">
  <h2 class="card-title">Track list</h2>
  {#if data.joins.length === 0}
    <p class="hint-block">No tracks yet. Add songs below.</p>
  {:else}
    <div class="track-list">
      {#each data.joins as join (join.songId)}
        {@const s = data.allSongs.find((x) => x.id === join.songId)}
        <div class="track-row">
          <span class="track-num">{join.trackNumber}</span>
          <span class="track-name">{s?.title ?? '(deleted)'}</span>
          <span class="track-artist">{s?.artist ?? ''}</span>
          <form method="POST" action="?/removeSong" use:enhance>
            <input type="hidden" name="song_id" value={join.songId} />
            <button type="submit" class="btn-rm">Remove</button>
          </form>
        </div>
      {/each}
    </div>
  {/if}

  {#if availableSongs.length > 0}
    <form method="POST" action="?/addSong" use:enhance class="add-song-form">
      <select name="song_id" class="input" bind:value={selectedSongId} required>
        <option value="">— select a song —</option>
        {#each availableSongs as s (s.id)}
          <option value={s.id}>{s.title} — {s.artist}</option>
        {/each}
      </select>
      <label class="field field--inline">
        <span class="fl">Track #</span>
        <input type="number" name="track_number" class="input" bind:value={newTrackNumber} min="1" style="width:70px" />
      </label>
      <button type="submit" class="btn">Add track</button>
    </form>
  {/if}
</section>

<section class="card card--danger">
  <h2 class="card-title">Danger zone</h2>
  {#if confirmDelete}
    <form method="POST" action="?/delete" use:enhance>
      <p class="hint-block">This deletes the album and removes all track associations (songs themselves are NOT deleted).</p>
      <button type="submit" class="btn btn--danger">Confirm delete album</button>
      <button type="button" class="btn" onclick={() => (confirmDelete = false)}>Cancel</button>
    </form>
  {:else}
    <button class="btn btn--danger" onclick={() => (confirmDelete = true)}>Delete album</button>
  {/if}
</section>

<style>
  .msg { font-family:'Lexend',sans-serif; font-size:13px; padding:8px 12px; border-radius:8px; margin-bottom:12px; }
  .msg--error { background:rgba(220,38,38,0.08); color:#dc2626; }
  .msg--ok { background:rgba(22,163,74,0.08); color:#16a34a; }
  .card { background:white; border:1px solid rgba(0,0,0,0.08); border-radius:12px; padding:20px; margin-bottom:16px; }
  .card--danger { border-color:rgba(220,38,38,0.2); }
  .card-title { font-family:'Lexend',sans-serif; font-size:14px; font-weight:600; color:#1a1a1a; margin:0 0 16px; }
  .hint { font-family:'Lexend',sans-serif; font-size:11px; font-weight:400; color:rgba(0,0,0,0.35); }
  .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .field { display:flex; flex-direction:column; gap:5px; }
  .field--narrow { grid-column:span 1; }
  .field--inline { flex-direction:row; align-items:center; gap:6px; }
  .fl { font-family:'Lexend',sans-serif; font-size:12px; font-weight:500; color:rgba(0,0,0,0.6); }
  .input { padding:7px 10px; border:1px solid rgba(0,0,0,0.12); border-radius:8px; font-family:'Lexend',sans-serif; font-size:13px; }
  .input:focus { outline:none; border-color:rgba(0,0,0,0.3); }
  .btn { padding:8px 16px; border-radius:8px; font-family:'Lexend',sans-serif; font-size:13px; border:1px solid rgba(0,0,0,0.12); background:rgba(0,0,0,0.04); cursor:pointer; color:#1a1a1a; }
  .btn--primary { background:#1a1a1a; color:white; border-color:#1a1a1a; }
  .btn--danger { background:none; border-color:rgba(220,38,38,0.4); color:#dc2626; }
  .hint-block { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.4); margin:0 0 10px; }
  .track-list { display:flex; flex-direction:column; gap:4px; margin-bottom:14px; }
  .track-row { display:flex; align-items:center; gap:12px; padding:8px 10px; background:rgba(0,0,0,0.02); border-radius:8px; }
  .track-num { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.35); width:20px; flex-shrink:0; }
  .track-name { font-family:'Lexend',sans-serif; font-size:13px; color:#1a1a1a; flex:1; }
  .track-artist { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.45); }
  .btn-rm { padding:3px 10px; font-size:11px; background:none; border:1px solid rgba(220,38,38,0.3); border-radius:6px; color:#dc2626; cursor:pointer; font-family:'Lexend',sans-serif; }
  .add-song-form { display:flex; align-items:flex-end; gap:10px; padding-top:12px; border-top:1px solid rgba(0,0,0,0.06); flex-wrap:wrap; }
</style>
