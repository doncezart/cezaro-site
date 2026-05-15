<script lang="ts">
  import { goto } from '$app/navigation';
  import TiptapEditor from '$lib/components/notes/editor/TiptapEditor.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let activeLang = $state(data.languages[0]?.code ?? 'en');

  let activeTranslation = $derived(
    data.translations.find((t) => t.lang === activeLang) ?? null,
  );

  let title = $state(activeTranslation?.title ?? '');
  let description = $state(activeTranslation?.description ?? '');
  let slug = $state(activeTranslation?.slug ?? '');
  let status = $state(activeTranslation?.status ?? 'draft');
  let highlighted = $state(data.note.highlighted);
  let slugManuallyEdited = $state(false);
  let slugConflict = $state(false);

  $effect(() => {
    const t = data.translations.find((tr) => tr.lang === activeLang) ?? null;
    title = t?.title ?? '';
    description = t?.description ?? '';
    slug = t?.slug ?? '';
    status = t?.status ?? 'draft';
    slugManuallyEdited = false;
    slugConflict = false;
  });

  let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let lastSavedAt: Date | null = $state(null);
  let autoSaveLabel = $derived(
    lastSavedAt
      ? `Auto-saved ${Math.round((Date.now() - lastSavedAt.getTime()) / 1000)}s ago`
      : '',
  );

  let editorRef: TiptapEditor | null = $state(null);

  function scheduleAutoSave(markdownContent: string) {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => doAutoSave(markdownContent), 3000);
  }

  async function doAutoSave(markdownContent: string) {
    const body = new FormData();
    body.set('lang', activeLang);
    body.set('title', title);
    body.set('content', markdownContent);
    body.set('description', description);
    body.set('highlighted', String(highlighted));

    const res = await fetch(`?/autosave`, { method: 'POST', body });
    if (res.ok) {
      lastSavedAt = new Date();
    }
  }

  async function handleSave() {
    if (!editorRef) return;
    const md = editorRef.getMarkdown();
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    await doAutoSave(md);
  }

  async function handleStatusChange(newStatus: string) {
    status = newStatus;
    const body = new FormData();
    body.set('lang', activeLang);
    body.set('status', newStatus);
    await fetch(`?/updateStatus`, { method: 'POST', body });
  }

  async function checkSlugAvailability() {
    if (!slug) return;
    const body = new FormData();
    body.set('slug', slug);
    body.set('lang', activeLang);
    const res = await fetch(`?/checkSlug`, { method: 'POST', body });
    slugConflict = res.status === 409;
  }

  async function handleDelete() {
    if (!confirm('Delete this note and all its translations? This cannot be undone.')) return;
    const body = new FormData();
    await fetch(`?/delete`, { method: 'POST', body });
    goto('/dashboard/notes');
  }
</script>

<svelte:head>
  <title>{title || 'New Note'} — Editor — ceza.ro</title>
</svelte:head>

<div class="editor-shell">
  <header class="toolbar">
    <a class="back-btn" href="/dashboard/notes">← Back</a>

    <div class="lang-tabs">
      {#each data.languages as lang (lang.code)}
        <button
          class="lang-tab"
          class:lang-tab--active={activeLang === lang.code}
          onclick={() => (activeLang = lang.code)}
        >
          {lang.code.toUpperCase()}
          {#if !data.translations.some((t) => t.lang === lang.code)}
            <span class="lang-tab__new">+</span>
          {/if}
        </button>
      {/each}
    </div>

    <div class="toolbar-right">
      {#if lastSavedAt}
        <span class="save-indicator">{autoSaveLabel}</span>
      {/if}

      <select
        class="status-select"
        value={status}
        onchange={(e) => handleStatusChange((e.target as HTMLSelectElement).value)}
        aria-label="Note status"
      >
        <option value="draft">Draft</option>
        <option value="published">Published</option>
        <option value="unlisted">Unlisted</option>
      </select>

      <button class="save-btn" onclick={handleSave}>Save</button>

      <button class="danger-btn" onclick={handleDelete} title="Delete note">🗑</button>
    </div>
  </header>

  <div class="editor-body">
    <aside class="metadata-panel">
      <label class="field-label" for="field-title">Title</label>
      <input
        id="field-title"
        class="field-input"
        type="text"
        bind:value={title}
        placeholder="Note title"
      />

      <label class="field-label" for="field-slug">Slug</label>
      <input
        id="field-slug"
        class="field-input"
        class:field-input--error={slugConflict}
        type="text"
        bind:value={slug}
        placeholder="url-slug"
        oninput={() => (slugManuallyEdited = true)}
        onblur={checkSlugAvailability}
      />
      {#if slugConflict}
        <p class="field-error">Slug already in use by another note.</p>
      {/if}
      <p class="field-hint">ceza.ro/notes/{activeLang}/{slug || '…'}</p>

      <label class="field-label" for="field-desc">SEO description</label>
      <textarea
        id="field-desc"
        class="field-textarea"
        bind:value={description}
        placeholder="Short description for search engines"
        rows="3"
      ></textarea>

      <label class="field-label checkbox-label">
        <input type="checkbox" bind:checked={highlighted} />
        Highlighted
      </label>
    </aside>

    <div class="editor-panel">
      <TiptapEditor
        bind:this={editorRef}
        initialContent={activeTranslation?.content ?? ''}
        onUpdate={scheduleAutoSave}
      />
    </div>
  </div>
</div>

<style>
  .editor-shell {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    font-family: Lexend, sans-serif;
  }
  .toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    height: 52px;
    border-bottom: 1px solid rgba(0,0,0,0.1);
    background: rgba(255,255,255,0.7);
    flex-shrink: 0;
  }
  .back-btn { font-size: 13px; color: rgba(0,0,0,0.55); text-decoration: none; white-space: nowrap; }
  .back-btn:hover { color: #000; }
  .lang-tabs { display: flex; gap: 4px; }
  .lang-tab {
    font-family: Lexend, sans-serif; font-size: 12px; font-weight: 600;
    padding: 4px 10px; border-radius: 6px;
    border: 1px solid rgba(0,0,0,0.12); background: none; cursor: pointer;
    color: rgba(0,0,0,0.5); transition: background 0.1s;
  }
  .lang-tab:hover { background: rgba(0,0,0,0.06); }
  .lang-tab--active { background: #000; color: #fff; border-color: #000; }
  .lang-tab__new { font-size: 10px; opacity: 0.6; margin-left: 2px; }
  .toolbar-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
  .save-indicator { font-size: 12px; color: rgba(0,0,0,0.4); white-space: nowrap; }
  .status-select {
    font-family: Lexend, sans-serif; font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15); border-radius: 6px;
    padding: 5px 8px; background: rgba(255,255,255,0.8);
  }
  .save-btn {
    font-family: Lexend, sans-serif; font-size: 13px; font-weight: 600;
    padding: 6px 16px; background: #000; color: #fff;
    border: none; border-radius: 6px; cursor: pointer; transition: opacity 0.1s;
  }
  .save-btn:hover { opacity: 0.8; }
  .danger-btn {
    background: none; border: none; cursor: pointer;
    font-size: 16px; color: rgba(0,0,0,0.4);
    padding: 4px 6px; border-radius: 4px; transition: background 0.1s;
  }
  .danger-btn:hover { background: #fee2e2; color: #b91c1c; }
  .editor-body {
    display: grid;
    grid-template-columns: 280px 1fr;
    flex: 1;
    overflow: hidden;
  }
  .metadata-panel {
    border-right: 1px solid rgba(0,0,0,0.1);
    overflow-y: auto;
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: rgba(255,255,255,0.5);
  }
  .field-label {
    font-size: 11px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.07em; color: rgba(0,0,0,0.4);
    margin-top: 12px; display: block;
  }
  .field-label:first-child { margin-top: 0; }
  .checkbox-label {
    display: flex; align-items: center; gap: 6px; cursor: pointer;
    font-size: 13px; color: #111; margin-top: 16px;
    text-transform: none; letter-spacing: 0;
  }
  .field-input, .field-textarea {
    width: 100%; font-family: Lexend, sans-serif; font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15); border-radius: 6px;
    padding: 7px 10px; background: rgba(255,255,255,0.8);
    box-sizing: border-box; margin-top: 4px; resize: vertical;
  }
  .field-input--error { border-color: #dc2626; }
  .field-error { font-size: 11px; color: #dc2626; margin: 2px 0 0; }
  .field-hint { font-size: 11px; color: rgba(0,0,0,0.35); margin: 2px 0 0; word-break: break-all; }
  .editor-panel { overflow: hidden; display: flex; flex-direction: column; }
</style>
