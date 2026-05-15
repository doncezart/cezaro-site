<script lang="ts">
  import { enhance } from '$app/forms';
  import { slugify } from '$lib/slugify';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // ── UI state ──────────────────────────────────────────────────────────────
  type Mode = 'idle' | 'creating' | { editing: number };
  let mode = $state<Mode>('idle');

  // Per-language form state
  let formParentId = $state<number | null>(null);
  let formPosition = $state(0);
  let formTranslations = $state<Record<string, { name: string; slug: string; slugLocked: boolean }>>({});
  let formError = $state('');

  function blankTranslations() {
    return Object.fromEntries(
      data.languages.map((l) => [l.code, { name: '', slug: '', slugLocked: false }])
    );
  }

  function openCreate() {
    mode = 'creating';
    formParentId = null;
    formPosition = 0;
    formTranslations = blankTranslations();
    formError = '';
  }

  function openEdit(cat: typeof data.categories[number]) {
    mode = { editing: cat.id };
    formParentId = cat.parentId ?? null;
    formPosition = cat.position;
    formTranslations = Object.fromEntries(
      data.languages.map((l) => [
        l.code,
        {
          name: cat.translations[l.code]?.name ?? '',
          slug: cat.translations[l.code]?.slug ?? '',
          slugLocked: !!(cat.translations[l.code]?.slug),
        },
      ])
    );
    formError = '';
  }

  function cancelForm() {
    mode = 'idle';
    formError = '';
  }

  function onNameInput(langCode: string, value: string) {
    const t = formTranslations[langCode];
    if (!t) return;
    formTranslations = {
      ...formTranslations,
      [langCode]: {
        ...t,
        name: value,
        slug: t.slugLocked ? t.slug : slugify(value),
      },
    };
  }

  function onSlugInput(langCode: string, value: string) {
    formTranslations = {
      ...formTranslations,
      [langCode]: { ...formTranslations[langCode], slug: value, slugLocked: true },
    };
  }

  function resetSlug(langCode: string) {
    const t = formTranslations[langCode];
    if (!t) return;
    formTranslations = {
      ...formTranslations,
      [langCode]: { ...t, slug: slugify(t.name), slugLocked: false },
    };
  }

  // Root categories (no parent) for parent dropdown
  let rootCategories = $derived(data.categories.filter((c) => !c.parentId));

  function parentName(parentId: number | null) {
    if (!parentId) return null;
    const p = data.categories.find((c) => c.id === parentId);
    if (!p) return '?';
    const firstLang = data.languages[0]?.code ?? 'en';
    return p.translations[firstLang]?.name ?? p.translations[Object.keys(p.translations)[0]]?.name ?? String(parentId);
  }

  function availableParents(selfId?: number) {
    return data.categories.filter((c) => c.id !== selfId && !c.parentId);
  }

  function displayName(cat: typeof data.categories[number]) {
    const firstLang = data.languages[0]?.code ?? 'en';
    return cat.translations[firstLang]?.name ?? cat.translations[Object.keys(cat.translations)[0]]?.name ?? '(unnamed)';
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
        // inject per-language name + slug
        for (const [code, t] of Object.entries(formTranslations)) {
          formData.set(`name_${code}`, t.name);
          formData.set(`slug_${code}`, t.slug || slugify(t.name));
        }
        if (formParentId) formData.set('parentId', String(formParentId));
        formData.set('position', String(formPosition));
        if (editId) formData.set('id', String(editId));
        return async ({ result, update }) => {
          if (result.type === 'failure') {
            formError = (result.data as { error?: string })?.error ?? 'Error';
            return;
          }
          await update();
          mode = 'idle';
        };
      }}
    >
      <!-- Structure row: parent + position -->
      <div class="form-row">
        <div class="form-col">
          <label class="field-label" for="f-parent">Parent category</label>
          <select id="f-parent" class="field-input" bind:value={formParentId}>
            <option value={null}>— None (root) —</option>
            {#each availableParents(editId ?? undefined) as parent (parent.id)}
              <option value={parent.id}>{displayName(parent)}</option>
            {/each}
          </select>
        </div>
        <div class="form-col form-col--sm">
          <label class="field-label" for="f-position">Order</label>
          <input id="f-position" class="field-input" type="number" min="0" bind:value={formPosition} />
        </div>
      </div>

      <!-- Per-language name + slug -->
      <div class="langs-grid">
        {#each data.languages as lang (lang.code)}
          {@const t = formTranslations[lang.code] ?? { name: '', slug: '', slugLocked: false }}
          <div class="lang-block">
            <div class="lang-block__header">
              <span class="lang-badge">{lang.code.toUpperCase()}</span>
              <span class="lang-name">{lang.name}</span>
            </div>
            <label class="field-label" for="f-name-{lang.code}">Name</label>
            <input
              id="f-name-{lang.code}"
              class="field-input"
              type="text"
              value={t.name}
              oninput={(e) => onNameInput(lang.code, (e.target as HTMLInputElement).value)}
              placeholder="Category name…"
            />
            <label class="field-label" for="f-slug-{lang.code}">Slug</label>
            <div class="slug-row">
              <input
                id="f-slug-{lang.code}"
                class="field-input"
                class:slug-auto={!t.slugLocked}
                type="text"
                value={t.slug}
                oninput={(e) => onSlugInput(lang.code, (e.target as HTMLInputElement).value)}
                placeholder="url-slug"
              />
              {#if t.slugLocked}
                <button
                  type="button"
                  class="slug-reset"
                  onclick={() => resetSlug(lang.code)}
                  title="Auto-generate from name"
                >↺</button>
              {/if}
            </div>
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
          <th>Name &amp; Slugs</th>
          <th>Parent</th>
          <th class="th-center">Order</th>
          <th class="th-center">Notes</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.categories.sort((a, b) => (a.parentId ?? -1) - (b.parentId ?? -1) || a.position - b.position) as cat (cat.id)}
          <tr class:row--sub={!!cat.parentId}>
            <td class="td-name">
              {#if cat.parentId}<span class="indent">└ </span>{/if}
              <span class="name-primary">{displayName(cat)}</span>
              <div class="slug-pills">
                {#each data.languages as lang (lang.code)}
                  {@const t = cat.translations[lang.code]}
                  {#if t}
                    <span class="slug-pill">
                      <span class="slug-lang">{lang.code}</span>
                      <span class="slug-val">{t.slug}</span>
                    </span>
                  {/if}
                {/each}
              </div>
              {#if data.languages.length > 1}
                <div class="alt-names">
                  {#each data.languages.slice(1) as lang}
                    {@const t = cat.translations[lang.code]}
                    {#if t}
                      <span class="alt-name">{lang.code.toUpperCase()}: {t.name}</span>
                    {/if}
                  {/each}
                </div>
              {/if}
            </td>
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
                    if (!confirm(`Delete "${displayName(cat)}"? Notes will be uncategorized.`)) e.preventDefault();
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
    max-width: 900px;
  }

  .page-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 24px;
  }
  .page-title { font-size: 20px; font-weight: 600; color: #111; margin: 0; }

  .btn-primary {
    padding: 8px 16px; background: #111; color: #fff; border: none;
    border-radius: 7px; font-family: Lexend, sans-serif; font-size: 13px;
    font-weight: 500; cursor: pointer; transition: opacity 0.1s;
  }
  .btn-primary:hover { opacity: 0.8; }
  .btn-ghost {
    padding: 8px 14px; background: none; border: 1px solid rgba(0,0,0,0.15);
    border-radius: 7px; font-family: Lexend, sans-serif; font-size: 13px;
    cursor: pointer; color: rgba(0,0,0,0.6); transition: background 0.1s;
  }
  .btn-ghost:hover { background: rgba(0,0,0,0.05); }

  /* Form */
  .cat-form {
    background: rgba(255,255,255,0.7); border: 1px solid rgba(0,0,0,0.1);
    border-radius: 10px; padding: 20px; margin-bottom: 24px;
    display: flex; flex-direction: column; gap: 16px;
  }

  .form-row { display: flex; gap: 12px; flex-wrap: wrap; }
  .form-col { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 140px; }
  .form-col--sm { max-width: 90px; flex: 0 0 90px; }

  .field-label {
    font-size: 11px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.07em; color: rgba(0,0,0,0.4); margin-top: 6px;
  }

  .field-input {
    font-family: Lexend, sans-serif; font-size: 13px;
    border: 1px solid rgba(0,0,0,0.15); border-radius: 6px;
    padding: 7px 10px; background: rgba(255,255,255,0.8);
    width: 100%; box-sizing: border-box;
  }
  .field-input:focus { outline: 2px solid rgba(0,0,0,0.2); }
  .slug-auto { color: rgba(0,0,0,0.45); font-style: italic; }

  .slug-row { display: flex; gap: 4px; }
  .slug-row .field-input { flex: 1; }
  .slug-reset {
    padding: 0 8px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px;
    background: none; cursor: pointer; font-size: 14px; color: rgba(0,0,0,0.4);
    transition: background 0.1s;
  }
  .slug-reset:hover { background: rgba(0,0,0,0.07); }

  /* Per-language grid */
  .langs-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 12px;
  }

  .lang-block {
    display: flex; flex-direction: column; gap: 4px;
    padding: 12px; border: 1px solid rgba(0,0,0,0.08);
    border-radius: 8px; background: rgba(255,255,255,0.5);
  }

  .lang-block__header {
    display: flex; align-items: center; gap: 6px; margin-bottom: 4px;
  }
  .lang-badge {
    font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
    background: #111; color: #fff; border-radius: 4px; padding: 2px 5px;
  }
  .lang-name { font-size: 12px; color: rgba(0,0,0,0.5); }

  .form-error { font-size: 12px; color: #dc2626; margin: 0; }
  .form-actions { display: flex; gap: 8px; }

  /* Table */
  .cat-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .cat-table thead th {
    text-align: left; font-size: 11px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.07em;
    color: rgba(0,0,0,0.4); padding: 8px 10px;
    border-bottom: 1px solid rgba(0,0,0,0.1);
  }
  .th-center { text-align: center; }
  .cat-table tbody tr {
    border-bottom: 1px solid rgba(0,0,0,0.05);
    transition: background 0.1s;
  }
  .cat-table tbody tr:hover { background: rgba(0,0,0,0.02); }
  .row--sub { background: rgba(0,0,0,0.012); }
  .cat-table td { padding: 10px; color: #111; vertical-align: top; }

  .td-name { }
  .indent { color: rgba(0,0,0,0.25); }
  .name-primary { font-weight: 500; display: block; }

  .slug-pills { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  .slug-pill {
    display: inline-flex; align-items: center; gap: 3px;
    background: rgba(0,0,0,0.05); border-radius: 4px; padding: 1px 6px;
  }
  .slug-lang {
    font-size: 9px; font-weight: 700; letter-spacing: 0.05em;
    color: rgba(0,0,0,0.4); text-transform: uppercase;
  }
  .slug-val { font-family: monospace; font-size: 11px; color: rgba(0,0,0,0.6); }

  .alt-names { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 3px; }
  .alt-name { font-size: 11px; color: rgba(0,0,0,0.45); }

  .td-parent { font-size: 12px; color: rgba(0,0,0,0.5); vertical-align: middle; }
  .td-pos { color: rgba(0,0,0,0.5); text-align: center; vertical-align: middle; }
  .td-count { color: rgba(0,0,0,0.4); text-align: center; vertical-align: middle; }
  .td-actions { display: flex; gap: 6px; align-items: center; vertical-align: middle; }

  .act-btn {
    padding: 4px 10px; border-radius: 5px; border: 1px solid rgba(0,0,0,0.12);
    background: none; cursor: pointer; font-family: Lexend, sans-serif;
    font-size: 12px; color: rgba(0,0,0,0.6); transition: background 0.1s;
    white-space: nowrap;
  }
  .act-btn:hover { background: rgba(0,0,0,0.06); }
  .act-btn--danger { border-color: #fca5a5; color: #b91c1c; }
  .act-btn--danger:hover { background: #fee2e2; }

  .empty { color: rgba(0,0,0,0.4); font-size: 14px; margin-top: 48px; text-align: center; }
</style>
