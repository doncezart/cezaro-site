<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import MediaUploader from '$lib/components/media/MediaUploader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  type UploadResult = { key: string; publicUrl: string; contentType: string; filename: string };
  let uploadResults = $state<UploadResult[]>([]);
  let youtubeInput = $state('');
  let mediaType = $state<'image' | 'video' | 'carousel' | 'youtube' | null>(null);

  function handleUploaded(results: UploadResult[]): void {
    uploadResults = results;
    if (results.length === 1 && results[0].contentType.startsWith('video/')) {
      mediaType = 'video';
    } else if (results.length > 1) {
      mediaType = 'carousel';
    } else {
      mediaType = 'image';
    }
  }

  function handleYoutube(input: string): void {
    youtubeInput = input;
    mediaType = 'youtube';
    uploadResults = [];
  }

  let uploadDone = $derived(mediaType !== null);
</script>

<svelte:head><title>New media item — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="New media item" />

{#if form?.error}
  <p class="form-error">{form.error}</p>
{/if}

<div class="layout">
  <section class="upload-section">
    <h2 class="section-label">Upload / YouTube</h2>
    <MediaUploader onUploaded={handleUploaded} onYoutube={handleYoutube} />
    {#if uploadDone}
      <p class="upload-done-msg">
        ✓ Ready — {mediaType === 'youtube' ? 'YouTube video' : `${uploadResults.length} file${uploadResults.length > 1 ? 's' : ''} uploaded`}. Fill in the metadata and save.
      </p>
    {/if}
  </section>

  <section class="form-section">
    <h2 class="section-label">Metadata</h2>
    <form method="POST" use:enhance class="meta-form">
      {#if mediaType === 'youtube'}
        <input type="hidden" name="youtube_input" value={youtubeInput} />
      {:else if mediaType === 'carousel'}
        {#each uploadResults as r}
          <input type="hidden" name="slide_urls" value={r.publicUrl} />
        {/each}
      {:else if uploadResults.length === 1}
        <input type="hidden" name="media_url" value={uploadResults[0].publicUrl} />
        <input type="hidden" name="media_type" value={mediaType ?? 'image'} />
      {/if}

      <label class="field">
        <span class="field-label">Title <span class="required">*</span></span>
        <input type="text" name="title" class="text-input" required placeholder="e.g. Sunset at the lake" />
      </label>

      <label class="field">
        <span class="field-label">Description</span>
        <textarea name="description" class="text-area" rows="3" placeholder="Short visible description"></textarea>
      </label>

      <label class="field">
        <span class="field-label">Internal notes</span>
        <textarea name="notes" class="text-area" rows="2" placeholder="Private notes (not shown publicly)"></textarea>
      </label>

      <label class="field">
        <span class="field-label">Album</span>
        <select name="album_id" class="select-input">
          <option value="">— No album —</option>
          {#each data.albums as album (album.id)}
            <option value={album.id}>{album.name}</option>
          {/each}
        </select>
      </label>

      <label class="field">
        <span class="field-label">Creator name</span>
        <input type="text" name="creator_name" class="text-input" placeholder="Artist or creator" />
      </label>

      <label class="field">
        <span class="field-label">Creator URL</span>
        <input type="url" name="creator_url" class="text-input" placeholder="https://…" />
      </label>

      <label class="field">
        <span class="field-label">Source URL</span>
        <input type="url" name="source_url" class="text-input" placeholder="https://…" />
      </label>

      <fieldset class="tags-fieldset">
        <legend class="field-label">Tags</legend>
        <div class="tags-grid">
          {#each data.tags as tag (tag.id)}
            <label class="tag-checkbox">
              <input type="checkbox" name="tags" value={tag.id} />
              {tag.name}
            </label>
          {/each}
        </div>
      </fieldset>

      <label class="field field--inline">
        <input type="checkbox" name="visible" value="true" checked />
        Visible on public /media page
      </label>

      <div class="form-actions">
        <button type="submit" class="btn-primary" disabled={!uploadDone}>Save item</button>
        <a href="/dashboard/media" class="btn-secondary">Cancel</a>
      </div>
    </form>
  </section>
</div>

<style>
  .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  .section-label { font-family: Lexend, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(0,0,0,0.35); margin-bottom: 14px; }
  .upload-section, .form-section { display: flex; flex-direction: column; }
  .upload-done-msg { font-family: Lexend, sans-serif; font-size: 12px; color: #16a34a; margin-top: 10px; }
  .meta-form { display: flex; flex-direction: column; gap: 16px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field--inline { flex-direction: row; align-items: center; gap: 8px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .required { color: #c53030; }
  .text-input, .select-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .tags-fieldset { border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; padding: 10px 12px; }
  .tags-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .tag-checkbox { display: flex; align-items: center; gap: 6px; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }
  .form-actions { display: flex; gap: 10px; margin-top: 8px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
