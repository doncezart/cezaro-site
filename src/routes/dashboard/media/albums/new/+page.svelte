<script lang="ts">
  import { enhance } from '$app/forms';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { ActionData } from './$types';
  let { form }: { form: ActionData } = $props();
</script>
<svelte:head><title>New album — Dashboard — ceza.ro</title></svelte:head>
<DashSectionHeader title="New album" />
{#if form?.error}<p class="form-error">{form.error}</p>{/if}
<form method="POST" use:enhance class="form">
  <label class="field"><span class="field-label">Name *</span><input type="text" name="name" class="text-input" required /></label>
  <label class="field"><span class="field-label">Slug (auto-generated if blank)</span><input type="text" name="slug" class="text-input" placeholder="e.g. my-trip-2024" /></label>
  <label class="field"><span class="field-label">Description</span><textarea name="description" class="text-area" rows="2"></textarea></label>
  <div class="form-actions">
    <button type="submit" class="btn-primary">Create album</button>
    <a href="/dashboard/media/albums" class="btn-secondary">Cancel</a>
  </div>
</form>
<style>
  .form { display: flex; flex-direction: column; gap: 16px; max-width: 480px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .text-area { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; resize: vertical; }
  .form-actions { display: flex; gap: 10px; }
  .btn-primary { padding: 9px 20px; background: #1a1a1a; color: #fff; border: none; border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; cursor: pointer; }
  .btn-secondary { padding: 9px 20px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); text-decoration: none; }
  .form-error { font-family: Lexend, sans-serif; font-size: 13px; color: #c53030; background: rgba(200,50,50,0.07); border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; }
</style>
