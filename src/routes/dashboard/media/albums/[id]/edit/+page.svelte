<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData, ActionData } from './$types';
  let { data, form }: { data: PageData; form: ActionData } = $props();

  let slugConflict = $state(false);
  let submitting = $state(false);

  async function checkSlugAvailability(e: FocusEvent) {
    const val = (e.currentTarget as HTMLInputElement).value.trim();
    if (!val) { slugConflict = false; return; }
    const fd = new FormData();
    fd.append('slug', val);
    const resp = await fetch('?/checkSlug', { method: 'POST', body: fd });
    slugConflict = resp.status === 409;
  }
</script>
<svelte:head><title>Edit "{data.album.name}" — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="Edit album" />
{#if form?.error}<p class="form-error">{form.error}</p>{/if}
<form method="POST" action="?/save" use:enhance={() => { submitting = true; return async ({ update }) => { await update(); submitting = false; }; }} class="form">
  <label class="field"><span class="field-label">Name *</span><input type="text" name="name" class="text-input" required value={data.album.name} /></label>
  <label class="field">
    <span class="field-label">Slug</span>
    <input type="text" name="slug" class="text-input" class:text-input--error={slugConflict} required value={data.album.slug} onblur={checkSlugAvailability} />
    {#if slugConflict}<p class="field-error">Slug already in use by another album.</p>{/if}
  </label>
  <label class="field"><span class="field-label">Description</span><textarea name="description" class="text-area" rows="2">{data.album.description ?? ''}</textarea></label>
  <label class="field"><span class="field-label">External URL (optional)</span><input type="url" name="externalUrl" class="text-input" placeholder="https://…" value={data.album.externalUrl ?? ''} /><span class="field-hint">If set, this album appears as a shortcut to an external site.</span></label>
  <div class="form-actions">
    <button type="submit" class="btn-primary" disabled={submitting || slugConflict}>{submitting ? 'Saving…' : 'Save'}</button>
    <a href="/dashboard/media/albums" class="btn-secondary">Cancel</a>
  </div>
</form>
<style>
  .form { display: flex; flex-direction: column; gap: 16px; max-width: 480px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-input--error { border-color: #c53030; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .form-actions { display: flex; gap: 10px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
  .field-error { font-family: Lexend, sans-serif; font-size: 11px; color: #c53030; margin: 2px 0 0; }
  .field-hint { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.4); margin-top: 2px; }
</style>
