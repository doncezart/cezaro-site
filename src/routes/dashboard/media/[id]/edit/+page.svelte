<script lang="ts">
  import { enhance, deserialize } from '$app/forms';
  import { untrack } from 'svelte';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import MediaUploader from '$lib/components/media/MediaUploader.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  // Local carousel slides — initialized once from server data, then managed independently
  let slides = $state(untrack(() => [...data.images]));
  let addSlideOpen = $state(false);
  let newSlideUrl = $state('');
  let addingSlide = $state(false);
  let removingSlideId = $state<number | null>(null);
  let submitting = $state(false);

  type UploadResult = { key: string; publicUrl: string; contentType: string; filename: string };

  function handleSlideUploaded(results: UploadResult[]): void {
    if (results[0]) newSlideUrl = results[0].publicUrl;
  }

  async function removeSlide(slideId: number): Promise<void> {
    removingSlideId = slideId;
    try {
      const fd = new FormData();
      fd.append('slideId', String(slideId));
      const resp = await fetch('?/removeSlide', { method: 'POST', body: fd });
      const result = deserialize(await resp.text());
      if (result.type === 'success') {
        slides = slides.filter((s) => s.id !== slideId);
      }
    } finally {
      removingSlideId = null;
    }
  }

  async function addSlide(): Promise<void> {
    if (!newSlideUrl.trim() || addingSlide) return;
    addingSlide = true;
    try {
      const fd = new FormData();
      fd.append('mediaUrl', newSlideUrl.trim());
      const resp = await fetch('?/addSlide', { method: 'POST', body: fd });
      const result = deserialize(await resp.text());
      if (result.type === 'success') {
        slides = [...slides, { id: Date.now(), itemId: data.item.id, mediaUrl: newSlideUrl.trim(), thumbnailUrl: null, position: slides.length }];
        newSlideUrl = '';
        addSlideOpen = false;
      }
    } finally {
      addingSlide = false;
    }
  }
</script>

<svelte:head><title>Edit "{data.item.title}" — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Edit media item" />

{#if form?.error}
  <p class="form-error">{form.error}</p>
{/if}
{#if form?.regenerating}
  <p class="form-success">Regeneration started in background.</p>
{/if}

<div class="layout">
  <section class="preview-section">
    <h2 class="section-label">Media</h2>
    {#if data.item.thumbnailUrl}
      <img src={data.item.thumbnailUrl} alt="" class="preview-thumb" />
    {:else if data.item.youtubeId}
      <img src="https://img.youtube.com/vi/{data.item.youtubeId}/mqdefault.jpg" alt="" class="preview-thumb" />
    {:else if data.item.mediaUrl && data.item.mediaType === 'image'}
      <img src={data.item.mediaUrl} alt="" class="preview-thumb" />
    {:else if data.item.mediaType === 'video'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video src={data.item.mediaUrl} muted playsinline class="preview-video" controls></video>
    {:else}
      <p class="no-preview">No preview available.</p>
    {/if}

    <div class="regen-row">
      {#if data.item.mediaType === 'image' || data.item.mediaType === 'carousel'}
        <form method="POST" action="?/regenerateThumbnail" use:enhance>
          <button type="submit" class="btn-regen">↻ Regenerate thumbnail</button>
        </form>
      {/if}
      {#if data.item.mediaType === 'video'}
        <form method="POST" action="?/regeneratePreview" use:enhance>
          <button type="submit" class="btn-regen">↻ Regenerate preview</button>
        </form>
      {/if}
    </div>

    {#if slides.length > 0}
      <div class="slides-section">
        <span class="section-sublabel">Carousel slides ({slides.length})</span>
        <div class="slides-list">
          {#each slides as slide, i (slide.id)}
            <div class="slide-row">
              <span class="slide-num">{i + 1}</span>
              <img src={slide.thumbnailUrl ?? slide.mediaUrl} alt="Slide {i + 1}" class="slide-thumb" />
              <span class="slide-url">{slide.mediaUrl}</span>
              <button
                type="button"
                class="btn-slide-remove"
                disabled={removingSlideId === slide.id}
                onclick={() => removeSlide(slide.id)}
                aria-label="Remove slide {i + 1}"
              >
                {removingSlideId === slide.id ? '…' : '✕'}
              </button>
            </div>
          {/each}
        </div>

        {#if addSlideOpen}
          <div class="add-slide-box">
            <span class="section-sublabel">Upload new slide</span>
            <MediaUploader onUploaded={handleSlideUploaded} onYoutube={() => {}} />
            {#if newSlideUrl}
              <p class="slide-url-preview">✓ Ready: {newSlideUrl}</p>
            {/if}
            <div class="add-slide-actions">
              <button type="button" class="btn-xs-primary" onclick={addSlide} disabled={!newSlideUrl || addingSlide}>
                {addingSlide ? 'Adding…' : 'Add slide'}
              </button>
              <button type="button" class="btn-xs" onclick={() => { addSlideOpen = false; newSlideUrl = ''; }}>Cancel</button>
            </div>
          </div>
        {:else}
          <button type="button" class="btn-add-slide" onclick={() => (addSlideOpen = true)}>+ Add slide</button>
        {/if}
      </div>
    {:else if data.item.mediaType === 'carousel'}
      <div class="slides-section">
        <span class="section-sublabel">No slides yet</span>
        {#if addSlideOpen}
          <div class="add-slide-box">
            <MediaUploader onUploaded={handleSlideUploaded} onYoutube={() => {}} />
            {#if newSlideUrl}
              <p class="slide-url-preview">✓ Ready: {newSlideUrl}</p>
            {/if}
            <div class="add-slide-actions">
              <button type="button" class="btn-xs-primary" onclick={addSlide} disabled={!newSlideUrl || addingSlide}>
                {addingSlide ? 'Adding…' : 'Add slide'}
              </button>
              <button type="button" class="btn-xs" onclick={() => { addSlideOpen = false; newSlideUrl = ''; }}>Cancel</button>
            </div>
          </div>
        {:else}
          <button type="button" class="btn-add-slide" onclick={() => (addSlideOpen = true)}>+ Add slide</button>
        {/if}
      </div>
    {/if}
  </section>

  <section class="form-section">
    <h2 class="section-label">Metadata</h2>
    <form method="POST" action="?/save" use:enhance={() => { submitting = true; return async ({ update }) => { await update(); submitting = false; }; }} class="meta-form">
      <label class="field">
        <span class="field-label">Title <span class="required">*</span></span>
        <input type="text" name="title" class="text-input" required value={data.item.title} />
      </label>

      <label class="field">
        <span class="field-label">Description</span>
        <textarea name="description" class="text-area" rows="3">{data.item.description ?? ''}</textarea>
      </label>

      <label class="field">
        <span class="field-label">Internal notes</span>
        <textarea name="notes" class="text-area" rows="2">{data.item.notes ?? ''}</textarea>
      </label>

      <label class="field">
        <span class="field-label">Album</span>
        <select name="album_id" class="select-input">
          <option value="">— No album —</option>
          {#each data.albums as album (album.id)}
            <option value={album.id} selected={album.id === data.item.albumId}>{album.name}</option>
          {/each}
        </select>
      </label>

      <label class="field">
        <span class="field-label">Creator name</span>
        <input type="text" name="creator_name" class="text-input" value={data.item.creatorName ?? ''} />
      </label>

      <label class="field">
        <span class="field-label">Creator URL</span>
        <input type="url" name="creator_url" class="text-input" value={data.item.creatorUrl ?? ''} />
      </label>

      <label class="field">
        <span class="field-label">Source URL</span>
        <input type="url" name="source_url" class="text-input" value={data.item.sourceUrl ?? ''} />
      </label>

      <fieldset class="tags-fieldset">
        <legend class="field-label">Tags</legend>
        <div class="tags-grid">
          {#each data.tags as tag (tag.id)}
            <label class="tag-checkbox">
              <input type="checkbox" name="tags" value={tag.id} checked={data.selectedTagIds.includes(tag.id)} />
              {tag.name}
            </label>
          {/each}
        </div>
      </fieldset>

      <label class="field field--inline">
        <input type="checkbox" name="visible" value="true" checked={data.item.visible} />
        Visible on public /media page
      </label>

      <div class="form-actions">
        <button type="submit" class="btn-primary" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
        <a href="/dashboard/media" class="btn-secondary">Cancel</a>
      </div>
    </form>
  </section>
</div>

<style>
  .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  .section-label { font-family: Lexend, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(0,0,0,0.35); margin-bottom: 14px; }
  .preview-section, .form-section { display: flex; flex-direction: column; gap: 14px; }
  .preview-thumb { width: 100%; border-radius: 8px; object-fit: cover; max-height: 300px; }
  .preview-video { width: 100%; border-radius: 8px; }
  .no-preview { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.4); }
  .regen-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .btn-regen { font-family: Lexend, sans-serif; font-size: 12px; padding: 6px 12px; border: 1px solid rgba(0,0,0,0.15); border-radius: 5px; cursor: pointer; background: transparent; }
  .slides-section { display: flex; flex-direction: column; gap: 8px; }
  .section-sublabel { font-family: Lexend, sans-serif; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em; color: rgba(0,0,0,0.35); }
  .slides-list { display: flex; flex-direction: column; gap: 6px; }
  .slide-row { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: rgba(0,0,0,0.03); border-radius: 6px; border: 1px solid rgba(0,0,0,0.07); }
  .slide-num { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.35); width: 16px; text-align: center; flex-shrink: 0; }
  .slide-thumb { width: 48px; height: 36px; object-fit: cover; border-radius: 4px; flex-shrink: 0; }
  .slide-url { font-family: Lexend, sans-serif; font-size: 10px; color: rgba(0,0,0,0.4); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .btn-slide-remove { flex-shrink: 0; width: 24px; height: 24px; border-radius: 4px; border: none; background: rgba(200,50,50,0.08); color: #c53030; cursor: pointer; font-size: 12px; display: flex; align-items: center; justify-content: center; }
  .btn-slide-remove:hover { background: rgba(200,50,50,0.16); }
  .btn-slide-remove:disabled { opacity: 0.5; cursor: not-allowed; }
  .add-slide-box { border: 1px dashed rgba(0,0,0,0.15); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .add-slide-actions { display: flex; gap: 6px; }
  .slide-url-preview { font-family: Lexend, sans-serif; font-size: 11px; color: #16a34a; margin: 0; word-break: break-all; }
  .btn-add-slide { font-family: Lexend, sans-serif; font-size: 12px; padding: 6px 12px; border: 1px dashed rgba(0,0,0,0.2); border-radius: 6px; background: transparent; cursor: pointer; color: rgba(0,0,0,0.55); align-self: flex-start; }
  .btn-add-slide:hover { background: rgba(0,0,0,0.04); }
  .btn-xs-primary { font-family: Lexend, sans-serif; font-size: 12px; padding: 5px 12px; border-radius: 5px; border: none; background: #000; color: #fff; cursor: pointer; }
  .btn-xs-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-xs { font-family: Lexend, sans-serif; font-size: 12px; padding: 5px 12px; border-radius: 5px; border: 1px solid rgba(0,0,0,0.15); background: transparent; cursor: pointer; }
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
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
  .form-success { font-family: Lexend, sans-serif; font-size: 13px; color: #16a34a; background: rgba(22,163,74,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
