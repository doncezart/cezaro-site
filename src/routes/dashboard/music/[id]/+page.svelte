<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let title = $state(data.song.title);
  let artist = $state(data.song.artist);
  let albumVal = $state(data.song.album ?? '');
  let year = $state(data.song.year?.toString() ?? '');
  let externalUrl = $state(data.song.externalUrl ?? '');
  let thumbnailUrl = $state(data.song.thumbnailUrl ?? '');
  let blurDataUrl = $state(data.song.blurDataUrl ?? '');
  let moods = $state(data.song.moods.join(', '));
  let genres = $state(data.song.genres.join(', '));

  let snipStart = $state(0);
  let snipEnd = $state(30);
  let snipLabel = $state('');
  let snipPreviewStart = $state('');
  let snipPreviewEnd = $state('');

  let confirmDelete = $state(false);
  let saving = $state(false);
</script>

<svelte:head><title>Edit "{data.song.title}" — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Edit song" />

{#if form?.error}<p class="msg msg--error">{form.error}</p>{/if}
{#if form?.saved}<p class="msg msg--ok">Saved.</p>{/if}
{#if form?.uploaded}<p class="msg msg--ok">Audio uploaded.</p>{/if}
{#if form?.snippetAdded}<p class="msg msg--ok">Snippet created.</p>{/if}

<section class="card">
  <h2 class="card-title">Metadata</h2>
  <form method="POST" action="?/save" use:enhance={() => { saving = true; return async ({ update }) => { await update(); saving = false; }; }} class="form-grid">
    <label class="field">
      <span class="fl">Title *</span>
      <input type="text" name="title" class="input" bind:value={title} required />
    </label>
    <label class="field">
      <span class="fl">Artist</span>
      <input type="text" name="artist" class="input" bind:value={artist} />
    </label>
    <label class="field">
      <span class="fl">Album</span>
      <input type="text" name="album" class="input" bind:value={albumVal} placeholder="optional" />
    </label>
    <label class="field field--narrow">
      <span class="fl">Year</span>
      <input type="number" name="year" class="input" bind:value={year} min="1900" max="2100" placeholder="optional" />
    </label>
    <label class="field">
      <span class="fl">External URL</span>
      <input type="url" name="external_url" class="input" bind:value={externalUrl} placeholder="https://… (optional)" />
    </label>
    <label class="field">
      <span class="fl">Thumbnail URL</span>
      <input type="url" name="thumbnail_url" class="input" bind:value={thumbnailUrl} placeholder="https://… (optional)" />
    </label>
    <label class="field">
      <span class="fl">Blur data URL</span>
      <input type="text" name="blur_data_url" class="input" bind:value={blurDataUrl} placeholder="optional" />
    </label>
    <label class="field">
      <span class="fl">Moods <span class="hint">(comma-separated)</span></span>
      <input type="text" name="moods" class="input" bind:value={moods} placeholder="chill, focus, energetic" />
    </label>
    <label class="field">
      <span class="fl">Genres <span class="hint">(comma-separated)</span></span>
      <input type="text" name="genres" class="input" bind:value={genres} placeholder="electronic, ambient" />
    </label>
    <button type="submit" class="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save metadata'}</button>
  </form>
</section>

<section class="card">
  <h2 class="card-title">Full audio file</h2>
  {#if data.song.fileUrl}
    <p class="hint-block">Current file: <a href={data.song.fileUrl} target="_blank" rel="noopener noreferrer" class="link">view ↗</a>
    {#if data.song.fullDuration} · {data.song.fullDuration}s{/if}</p>
    <!-- svelte-ignore a11y_media_has_caption -->
    <audio src={data.song.fileUrl} controls class="audio-preview"></audio>
  {:else}
    <p class="hint-block">No file uploaded yet.</p>
  {/if}
  <form method="POST" action="?/uploadAudio" enctype="multipart/form-data" use:enhance class="upload-form">
    <input type="file" name="audio" accept="audio/*" class="file-input" required />
    <button type="submit" class="btn">Upload audio</button>
  </form>
</section>

<section class="card">
  <h2 class="card-title">Snippets</h2>

  {#if data.song.snippets.length === 0}
    <p class="hint-block">No snippets yet. Upload the full audio first, then add snippets below.</p>
  {:else}
    <div class="snippet-list">
      {#each data.song.snippets as snippet (snippet.id)}
        <div class="snippet-row">
          <div class="snippet-meta">
            <span class="snippet-range">{snippet.startSec}s – {snippet.endSec}s</span>
            {#if snippet.label}<span class="snippet-label">"{snippet.label}"</span>{/if}
            {#if snippet.albumPreviewOffsetStart != null}
              <span class="snippet-preview-range">preview: {snippet.albumPreviewOffsetStart}s – {snippet.albumPreviewOffsetEnd ?? (snippet.endSec - snippet.startSec)}s</span>
            {/if}
            <a href={snippet.cdnUrl} target="_blank" rel="noopener noreferrer" class="link">cdn ↗</a>
          </div>
          <form method="POST" action="?/deleteSnippet" use:enhance>
            <input type="hidden" name="snippet_id" value={snippet.id} />
            <button type="submit" class="btn btn--danger-sm">Delete</button>
          </form>
        </div>
      {/each}
    </div>
  {/if}

  {#if data.song.fileUrl}
    <form method="POST" action="?/addSnippet" use:enhance class="snippet-add-form">
      <div class="snippet-add-row">
        <label class="field field--narrow">
          <span class="fl">Start (sec)</span>
          <input type="number" name="start_sec" class="input" bind:value={snipStart} min="0" required />
        </label>
        <label class="field field--narrow">
          <span class="fl">End (sec)</span>
          <input type="number" name="end_sec" class="input" bind:value={snipEnd} min="1" required />
        </label>
        <label class="field">
          <span class="fl">Label <span class="hint">(optional)</span></span>
          <input type="text" name="label" class="input" bind:value={snipLabel} placeholder="e.g. chorus" />
        </label>
      </div>
      <details class="preview-details">
        <summary class="preview-summary">Album preview range (optional)</summary>
        <div class="snippet-add-row" style="margin-top:8px">
          <label class="field field--narrow">
            <span class="fl">Preview start (sec within clip)</span>
            <input type="number" name="preview_start" class="input" bind:value={snipPreviewStart} min="0" placeholder="default: 0" />
          </label>
          <label class="field field--narrow">
            <span class="fl">Preview end (sec within clip)</span>
            <input type="number" name="preview_end" class="input" bind:value={snipPreviewEnd} min="1" placeholder="default: clip end" />
          </label>
        </div>
      </details>
      <button type="submit" class="btn btn--primary">Cut &amp; add snippet</button>
      <p class="hint-block">The server will ffmpeg-cut the selected range from the uploaded file and store it in R2.</p>
    </form>
  {/if}
</section>

<section class="card card--danger">
  <h2 class="card-title">Danger zone</h2>
  {#if confirmDelete}
    <form method="POST" action="?/delete" use:enhance>
      <p class="hint-block">This will permanently delete the song and all its snippets.</p>
      <button type="submit" class="btn btn--danger">Confirm delete</button>
      <button type="button" class="btn" onclick={() => (confirmDelete = false)}>Cancel</button>
    </form>
  {:else}
    <button class="btn btn--danger" onclick={() => (confirmDelete = true)}>Delete song</button>
  {/if}
</section>

<style>
  .msg { font-family:'Lexend',sans-serif; font-size:13px; padding:8px 12px; border-radius:8px; margin-bottom:12px; }
  .msg--error { background:rgba(220,38,38,0.08); color:#dc2626; }
  .msg--ok { background:rgba(22,163,74,0.08); color:#16a34a; }
  .card { background:white; border:1px solid rgba(0,0,0,0.08); border-radius:12px; padding:20px; margin-bottom:16px; }
  .card--danger { border-color:rgba(220,38,38,0.2); }
  .card-title { font-family:'Lexend',sans-serif; font-size:14px; font-weight:600; color:#1a1a1a; margin:0 0 16px; }
  .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .field { display:flex; flex-direction:column; gap:5px; }
  .field--narrow { grid-column:span 1; }
  .fl { font-family:'Lexend',sans-serif; font-size:12px; font-weight:500; color:rgba(0,0,0,0.6); }
  .hint { font-weight:400; color:rgba(0,0,0,0.35); }
  .input { padding:7px 10px; border:1px solid rgba(0,0,0,0.12); border-radius:8px; font-family:'Lexend',sans-serif; font-size:13px; }
  .input:focus { outline:none; border-color:rgba(0,0,0,0.3); }
  .btn { padding:8px 16px; border-radius:8px; font-family:'Lexend',sans-serif; font-size:13px; border:1px solid rgba(0,0,0,0.12); background:rgba(0,0,0,0.04); cursor:pointer; color:#1a1a1a; }
  .btn:hover { background:rgba(0,0,0,0.08); }
  .btn--primary { background:#1a1a1a; color:white; border-color:#1a1a1a; }
  .btn--primary:hover { background:#333; }
  .btn--danger { background:none; border-color:rgba(220,38,38,0.4); color:#dc2626; }
  .btn--danger:hover { background:rgba(220,38,38,0.06); }
  .btn--danger-sm { padding:3px 10px; font-size:11px; background:none; border:1px solid rgba(220,38,38,0.3); border-radius:6px; color:#dc2626; cursor:pointer; }
  .hint-block { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.4); margin:0 0 10px; }
  .link { color:rgba(0,0,0,0.55); }
  .audio-preview { width:100%; margin-bottom:12px; }
  .upload-form { display:flex; align-items:center; gap:10px; }
  .file-input { font-family:'Lexend',sans-serif; font-size:12px; }
  .snippet-list { display:flex; flex-direction:column; gap:6px; margin-bottom:16px; }
  .snippet-row { display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:rgba(0,0,0,0.02); border-radius:8px; border:1px solid rgba(0,0,0,0.06); }
  .snippet-meta { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .snippet-range { font-family:'Lexend',sans-serif; font-size:13px; font-weight:500; color:#1a1a1a; }
  .snippet-label { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5); }
  .snippet-preview-range { font-family:'Lexend',sans-serif; font-size:11px; color:rgba(0,0,0,0.35); }
  .snippet-add-form { display:flex; flex-direction:column; gap:12px; padding-top:12px; border-top:1px solid rgba(0,0,0,0.06); }
  .snippet-add-row { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .preview-details summary { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5); cursor:pointer; }
  .preview-summary { list-style:none; }
</style>
