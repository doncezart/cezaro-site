<script lang="ts">
  import { enhance } from '$app/forms';
  import { slugify } from '$lib/slugify';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // ── UI state ──────────────────────────────────────────────────────────────
  type Mode = 'idle' | 'creating' | { editing: number };
  let mode = $state<Mode>('idle');

  // Form fields (shared for create + edit)
  let formSlug = $state('');
  let formParentId = $state<number | null>(null);
  let formPosition = $state(0);
  let formNames = $state<Record<string, string>>({});
  let slugLocked = $state(false);
  let formError = $state('');

  function openCreate() {
    mode = 'creating';
    formSlug = '';
    formParentId = null;
    formPosition = 0;
    formNames = Object.fromEntries(data.languages.map((l) => [l.code, '']));
    slugLocked = false;
    formError = '';
  }

  function openEdit(cat: typeof data.categories[number]) {
    mode = { editing: cat.id };
    formSlug = cat.slug;
    formParentId = cat.parentId ?? null;
    formPosition = cat.position;
    formNames = { ...cat.names };
    slugLocked = true;
    formError = '';
  }

  function cancelForm() {
    mode = 'idle';
    formError = '';
  }

  // Auto-generate slug from first language name when not locked
  function onNameInput(langCode: string, value: string) {
    formNames = { ...formNames, [langCode]: value };
    if (!slugLocked && langCode === data.languages[0]?.code) {
      formSlug = slugify(value);
    }
  }

  // Root categories (no parent)
  let rootCategories = $derived(data.categories.filter((c) => !c.parentId));
  let subCategories = $derived(data.categories.filter((c) => !!c.parentId));

  function parentName(parentId: number | null) {
    if (!parentId) return null;
    const p = data.categories.find((c) => c.id === parentId);
    return p?.names[data.languages[0]?.code ?? 'en'] ?? p?.slug ?? '?';
  }

  // Available parents for a given cat (cannot be itself)
  function availableParents(selfId?: number) {
    return data.categories.filter((c) => c.id !== selfId && !c.parentId);
  }
</script>

<svelte:head>
  <title>Categories — Notes — ceza.ro</title>
</svelte:head>

<div class="page">
  <header class="page-header">
    <h1 class="page-title">Categories</h1>
    {#if mode === 'idle'}
      <button class="btn-primary" onclick={openCreate}>+ New Category</button>
    {/if}
  </header>

  <!-- ── Create / Edit form ──────────────────────────────────────────────── -->
  {#if mode === 'creating' || (typeof mode === 'object' && 'editing' in mode)}
    {@const isEditing = typeof mode === 'object' && 'editing' in mode}
    {@const editId = isEditing ? mode.editing : null}

    <form
      method="POST"
      action={isEditing ? '?/update' : '?/create'}
      class="cat-form"
      use:enhance={({ formData }) => {
        if (!formSlug.trim()) { formError = 'Slug is required'; return ({ cancel }) => cancel(); }
        formData.set('slug', formSlug);
        if (formParentId) formData.set('parentId', String(formParentId));
        formData.set('position', String(formPosition));
        if (editId) formData.set('id', String(editId));
        for (const [code, name] of Object.entries(formNames)) {
          formData.set(`name_${code}`, name);
        }
        return async ({ update }) => {
          await update();
          mode = 'idle';
        };
      }}
    >
      <div class="form-row">
        <div class="form-col">
          <label class="field-label" for="f-slug">Slug</label>
          <div class="slug-row">
            <input
              id="f-slug"
              class="field-input"
              type="text"
              bind:value={formSlug}
              placeholder="url-slug"
              oninput={() => (slugLocked = true)}
              required
            />
            {#if slugLocked}
              <button
                type="button"
                class="slug-reset"
                onclick={() => { slugLocked = false; formSlug = slugify(formNames[data.languages[0]?.code ?? 'en'] ?? ''); }}
                title="Auto-generate from name"
              >↺</button>
            {/if}
          </div>
        </div>

        <div class="form-col">
          <label class="field-label" for="f-parent">Parent category</label>
          <select id="f-parent" class="field-input" bind:value={formParentId}>
            <option value={null}>— None (root) —</option>
            {#each availableParents(editId ?? undefined) as parent (parent.id)}
              <option value={parent.id}>
                {parent.names[data.languages[0]?.code ?? 'en'] ?? parent.slug}
              </option>
            {/each}
          </select>
        </div>

        <div class="form-col form-col--sm">
          <label class="field-label" for="f-position">Position</label>
          <input
            id="f-position"
            class="field-input"
            type="number"
            min="0"
            bind:value={formPosition}
          />
        </div>
      </div>

      <div class="names-row">
        {#each data.languages as lang (lang.code)}
          <div class="form-col">
            <label class="field-label" for="f-name-{lang.code}">Name ({lang.code.toUpperCase()})</label>
            <input
              id="f-name-{lang.code}"
              class="field-input"
              type="text"
              value={formNames[lang.code] ?? ''}
              oninput={(e) => onNameInput(lang.code, (e.target as HTMLInputElement).value)}
              placeholder="Category name…"
            />
          </div>
        {/each}
      </div>

      {#if formError}
        <p class="form-error">{formError}</p>
      {/if}

      <div class="form-actions">
        <button type="submit" class="btn-primary">{isEditing ? 'Save changes' : 'Create'}</button>
        <button type="button" class="btn-ghost" onclick={cancelForm}>Cancel</button>
      </div>
    </form>
  {/if}

  <!-- ── Category table ──────────────────────────────────────────────────── -->
  {#if data.categories.length === 0}
    <p class="empty">No categories yet. Create your first one above.</p>
  {:else}
    <table class="cat-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Slug</th>
          <th>Parent</th>
          <th>Position</th>
          <th>Notes</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.categories.sort((a, b) => (a.parentId ?? -1) - (b.parentId ?? -1) || a.position - b.position) as cat (cat.id)}
          <tr class:row--sub={!!cat.parentId}>
            <td class="td-name">
              {#if cat.parentId}<span class="indent">└ </span>{/if}
              <span class="cat-name">
                {cat.names[data.languages[0]?.code ?? 'en'] ?? cat.slug}
              </span>
              {#if data.languages.length > 1}
                {#each data.languages.slice(1) as lang}
                  {#if cat.names[lang.code]}
                    <span class="cat-alt"> / {cat.names[lang.code]}</span>
                  {/if}
                {/each}
              {/if}
            </td>
            <td class="td-slug">{cat.slug}</td>
            <td class="td-parent">{parentName(cat.parentId) ?? '—'}</td>
            <td class="td-pos">{cat.position}</td>
            <td class="td-count">{cat.noteCount}</td>
            <td class="td-actions">
              <button class="act-btn" onclick={() => openEdit(cat)}>Edit</button>

              <form method="POST" action="?/delete" use:enhance>
                <input type="hidden" name="id" value={cat.id} />
                <button
                  type="submit"
                  class="act-btn act-btn--danger"
                  onclick={(e) => {
                    if (!confirm(`Delete "${cat.names[data.languages[0]?.code ?? 'en'] ?? cat.slug}"? Notes assigned to it will be uncategorized.`)) e.preventDefault();
                  }}
                >Delete</button>
              </form>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>

<style>
  .page {
    padding: 28px 32px;
    font-family: Lexend, sans-serif;
    max-width: 860px;
  }

  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
  }

  .page-title {
    font-size: 20px;
    font-weight: 600;
    color: #111;
    margin: 0;
  }

  /* Buttons */
  .btn-primary {
    padding: 8px 16px;
    background: #111;
    color: #fff;
    border: none;
    border-radius: 7px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 0.1s;
  }
  .btn-primary:hover { opacity: 0.8; }

  .btn-ghost {
    padding: 8px 14px;
    background: none;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 7px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    cursor: pointer;
    color: rgba(0,0,0,0.6);
    transition: background 0.1s;
  }
  .btn-ghost:hover { background: rgba(0,0,0,0.05); }

  /* Form */
  .cat-form {
    background: rgba(255,255,255,0.7);
    border: 1px solid rgba(0,0,0,0.1);
    border-radius: 10px;
    padding: 20px;
    margin-bottom: 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .form-row, .names-row {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .form-col { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 140px; }
  .form-col--sm { max-width: 90px; flex: 0 0 90px; }

  .field-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: rgba(0,0,0,0.4);
  }

  .field-input {
    font-family: Lexend, sans-serif;
    font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    padding: 7px 10px;
    background: rgba(255,255,255,0.8);
    width: 100%;
    box-sizing: border-box;
  }

  .slug-row { display: flex; gap: 4px; }
  .slug-row .field-input { flex: 1; }
  .slug-reset {
    padding: 0 8px;
    border: 1px solid rgba(0,0,0,0.15);
    border-radius: 6px;
    background: none;
    cursor: pointer;
    font-size: 14px;
    color: rgba(0,0,0,0.4);
    transition: background 0.1s;
  }
  .slug-reset:hover { background: rgba(0,0,0,0.07); }

  .form-error { font-size: 12px; color: #dc2626; margin: 0; }

  .form-actions { display: flex; gap: 8px; }

  /* Table */
  .cat-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }

  .cat-table thead th {
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: rgba(0,0,0,0.4);
    padding: 8px 10px;
    border-bottom: 1px solid rgba(0,0,0,0.1);
  }

  .cat-table tbody tr {
    border-bottom: 1px solid rgba(0,0,0,0.05);
    transition: background 0.1s;
  }
  .cat-table tbody tr:hover { background: rgba(0,0,0,0.02); }
  .row--sub { background: rgba(0,0,0,0.015); }

  .cat-table td {
    padding: 10px 10px;
    color: #111;
    vertical-align: middle;
  }

  .td-name { font-weight: 500; }
  .indent { color: rgba(0,0,0,0.25); }
  .cat-name { }
  .cat-alt { font-size: 12px; color: rgba(0,0,0,0.4); }
  .td-slug { font-family: monospace; font-size: 12px; color: rgba(0,0,0,0.5); }
  .td-parent { font-size: 12px; color: rgba(0,0,0,0.5); }
  .td-pos { color: rgba(0,0,0,0.5); text-align: center; }
  .td-count { color: rgba(0,0,0,0.4); text-align: center; }
  .td-actions { display: flex; gap: 6px; align-items: center; }

  .act-btn {
    padding: 4px 10px;
    border-radius: 5px;
    border: 1px solid rgba(0,0,0,0.12);
    background: none;
    cursor: pointer;
    font-family: Lexend, sans-serif;
    font-size: 12px;
    color: rgba(0,0,0,0.6);
    transition: background 0.1s;
  }
  .act-btn:hover { background: rgba(0,0,0,0.06); }
  .act-btn--danger { border-color: #fca5a5; color: #b91c1c; }
  .act-btn--danger:hover { background: #fee2e2; }

  .empty {
    color: rgba(0,0,0,0.4);
    font-size: 14px;
    padding: 40px 0;
    text-align: center;
  }
</style>
