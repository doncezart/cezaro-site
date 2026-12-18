<script lang="ts">
	import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
	import { enhance } from '$app/forms';
	import { untrack } from 'svelte';
	import Icon from '@iconify/svelte';
	import fabData from '@iconify-json/fa-brands/icons.json';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// ── fa-brands icon list (all names) ──────────────────────────────────────
	const FAB_NAMES: string[] = Object.keys(fabData.icons).sort();

	// ── Icon picker state ─────────────────────────────────────────────────────
	let iconSource = $state<'svg' | 'fab'>('svg'); // tracks which source the current editIcon uses
	let fabSearch = $state('');
	const fabFiltered = $derived(
		fabSearch.trim().length > 0
			? FAB_NAMES.filter((n) => n.includes(fabSearch.trim().toLowerCase()))
			: FAB_NAMES
	);

	// ── Types ────────────────────────────────────────────────────────────────
	// Folder children have two shapes:
	//   list-folder → { icon, title, subtitle?, url }
	//   grid-folder → { id, type:'simple', icon, label, target, external? }
	type ListFolderChild = { icon: string; title: string; subtitle?: string; url: string };

	type GridFolderChild = {
		id: string;
		type: 'simple';
		icon: string;
		label: string;
		target: string;
		external?: boolean;
		description?: string;
	};

	type FolderChild = ListFolderChild | GridFolderChild;

	type EditableIcon = {
		id: string;
		type: 'simple' | 'list-folder' | 'grid-folder';
		icon: string;
		label: string;
		target?: string;
		external?: boolean;
		description?: string;
		side?: 'left' | 'right';
		children?: FolderChild[];
	};

	type WallpaperEntry = {
		id: string;
		src: string;
		title: string;
		author: string;
		url?: string;
		active: boolean;
		r2Key: string | null;
	};

	// ── Tabs ─────────────────────────────────────────────────────────────────
	let activeTab = $state<'icons' | 'wallpapers'>('icons');

	// ── Icons state ───────────────────────────────────────────────────────────
	let icons = $state<EditableIcon[]>(untrack(() => structuredClone(data.icons) as EditableIcon[]));
	let editIcon = $state<EditableIcon | null>(null);
	let editIsNew = $state(false);
	let iconsSaving = $state(false);
	let iconsSaved = $state(false);
	let iconsError = $state('');

	// Narrowed child lists for the editor — children hold two different shapes.
	const listChildren = $derived((editIcon?.children ?? []) as ListFolderChild[]);
	const gridChildren = $derived((editIcon?.children ?? []) as GridFolderChild[]);

	function openAdd() {
		editIsNew = true;
		iconSource = 'svg';
		fabSearch = '';
		editIcon = {
			id: crypto.randomUUID().slice(0, 8),
			type: 'simple',
			icon: '/icons/star-true.svg',
			label: '',
			target: '/',
			external: false,
			side: 'left'
		};
	}

	function openEdit(idx: number) {
		editIsNew = false;
		fabSearch = '';
		const snap = $state.snapshot(icons[idx]) as EditableIcon;
		snap.side ??= 'left';
		iconSource = snap.icon.startsWith('/') ? 'svg' : 'fab';
		editIcon = snap;
	}

	function cancelEdit() {
		editIcon = null;
		editIsNew = false;
	}

	function applyEdit() {
		if (!editIcon) return;
		if (editIsNew) {
			icons.push(editIcon);
		} else {
			const idx = icons.findIndex((ic) => ic.id === editIcon!.id);
			if (idx !== -1) icons[idx] = editIcon;
		}
		editIcon = null;
		editIsNew = false;
	}

	function removeIcon(id: string) {
		icons = icons.filter((ic) => ic.id !== id);
	}

	function moveUp(idx: number) {
		if (idx === 0) return;
		const tmp = icons[idx - 1];
		icons[idx - 1] = icons[idx];
		icons[idx] = tmp;
	}

	function moveDown(idx: number) {
		if (idx >= icons.length - 1) return;
		const tmp = icons[idx + 1];
		icons[idx + 1] = icons[idx];
		icons[idx] = tmp;
	}

	function addChild() {
		if (!editIcon || editIcon.type === 'simple') return;
		if (editIcon.type === 'grid-folder') {
			editIcon.children = [
				...(editIcon.children ?? []),
				{
					id: crypto.randomUUID().slice(0, 8),
					type: 'simple',
					icon: '/icons/star-true.svg',
					label: '',
					target: '',
					external: true
				} satisfies GridFolderChild
			];
		} else {
			editIcon.children = [
				...(editIcon.children ?? []),
				{ icon: '/icons/star-true.svg', title: '', url: '' } satisfies ListFolderChild
			];
		}
	}

	function removeChild(ci: number) {
		if (!editIcon?.children) return;
		editIcon.children = editIcon.children.filter((_, j) => j !== ci);
	}

	function onTypeChange(t: 'simple' | 'list-folder' | 'grid-folder') {
		if (!editIcon) return;
		editIcon.type = t;
		if (t === 'simple') {
			if (!editIcon.target) editIcon.target = '/';
			editIcon.external = editIcon.external ?? false;
			editIcon.children = undefined;
		} else {
			editIcon.children = editIcon.children ?? [];
			editIcon.target = undefined;
			editIcon.external = undefined;
		}
	}

	// ── Wallpapers state ──────────────────────────────────────────────────────
	let wallpapers = $state<WallpaperEntry[]>(untrack(() => structuredClone(data.wallpapers) as WallpaperEntry[]));
	let wpSaving = $state(false);
	let wpSaved = $state(false);
	let uploading = $state(false);
	let uploadError = $state('');
</script>

<svelte:head><title>Desktop — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Desktop" />

<!-- ── Tabs ── -->
<div class="tabs">
	<button class="tab" class:active={activeTab === 'icons'} onclick={() => (activeTab = 'icons')}>
		Icons
	</button>
	<button
		class="tab"
		class:active={activeTab === 'wallpapers'}
		onclick={() => (activeTab = 'wallpapers')}
	>
		Wallpapers
	</button>
</div>

<!-- ══════════════════════════ ICONS ══════════════════════════ -->
{#if activeTab === 'icons'}
	<section class="section">
		<form
			method="POST"
			action="?/saveIcons"
			use:enhance={() => {
				iconsSaving = true;
				iconsError = '';
				return async ({ result }) => {
					iconsSaving = false;
					if (result.type === 'success') {
						iconsSaved = true;
						setTimeout(() => (iconsSaved = false), 2000);
					} else if (result.type === 'failure') {
						iconsError = (result.data as { error?: string })?.error ?? 'Save failed';
					}
				};
			}}
		>
			<input type="hidden" name="icons" value={JSON.stringify(icons)} />
			<div class="toolbar">
				<button type="button" class="btn-secondary" onclick={openAdd}>+ Add Icon</button>
				<div class="toolbar-right">
					{#if iconsError}<span class="error-msg">{iconsError}</span>{/if}
					<button type="submit" class="btn-primary" disabled={iconsSaving}>
						{iconsSaved ? 'Saved!' : iconsSaving ? 'Saving…' : 'Save Icons'}
					</button>
				</div>
			</div>
		</form>

		<ul class="icon-list">
			{#each icons as icon, i}
				<li class="icon-item">
					<div class="reorder-btns">
						<button
							class="reorder-btn"
							disabled={i === 0}
							onclick={() => moveUp(i)}
							aria-label="Move up">▲</button
						>
						<button
							class="reorder-btn"
							disabled={i === icons.length - 1}
							onclick={() => moveDown(i)}
							aria-label="Move down">▼</button
						>
					</div>
					<img class="icon-thumb" src={icon.icon} alt="" aria-hidden="true" />
					<span class="icon-label">{icon.label || '(no label)'}</span>
					<div class="badges">
						<span class="badge">{icon.side ?? 'left'}</span>
						<span class="badge type-{icon.type}">{icon.type}</span>
						{#if icon.type === 'simple' && icon.external}
							<span class="badge ext">ext</span>
						{/if}
					</div>
					<div class="item-actions">
						<button class="btn-ghost" onclick={() => openEdit(i)}>Edit</button>
						<button class="btn-ghost danger" onclick={() => removeIcon(icon.id)}>Delete</button>
					</div>
				</li>
			{/each}
		</ul>
	</section>

	<!-- Edit / Add modal -->
	{#if editIcon}
		<div
			class="overlay"
			role="button"
			tabindex="-1"
			aria-label="Close modal"
			onclick={(e) => e.target === e.currentTarget && cancelEdit()}
			onkeydown={(e) => e.key === 'Escape' && cancelEdit()}
		>
			<div class="modal" role="dialog" aria-modal="true">
				<div class="modal-header">
					<h2 class="modal-title">{editIsNew ? 'Add Icon' : 'Edit Icon'}</h2>
					<button class="btn-ghost" onclick={cancelEdit} aria-label="Close">✕</button>
				</div>

				<label class="field">
					<span class="field-label">Type</span>
					<select
						value={editIcon.type}
						onchange={(e) =>
							onTypeChange(
								(e.target as HTMLSelectElement).value as 'simple' | 'list-folder' | 'grid-folder'
							)}
					>
						<option value="simple">Simple (link)</option>
						<option value="list-folder">List Folder</option>
						<option value="grid-folder">Grid Folder (icon grid)</option>
					</select>
				</label>

				<label class="field">
					<span class="field-label">Icon source</span>
					<div class="source-toggle">
						<button
							type="button"
							class="source-btn"
							class:active={iconSource === 'svg'}
							onclick={() => {
								iconSource = 'svg';
								if (editIcon) editIcon.icon = '/icons/star-true.svg';
							}}>SVG file</button
						>
						<button
							type="button"
							class="source-btn"
							class:active={iconSource === 'fab'}
							onclick={() => {
								iconSource = 'fab';
								if (editIcon) editIcon.icon = 'fa-brands:github';
							}}>Brand icon (fa-brands)</button
						>
					</div>
				</label>

				{#if iconSource === 'svg'}
					<label class="field">
						<span class="field-label">SVG file</span>
						<div class="icon-preview-row">
							<img src={editIcon.icon} alt="" class="picker-preview" aria-hidden="true" />
							<select bind:value={editIcon.icon}>
								{#each data.availableIcons as ic}
									<option value="/icons/{ic}">{ic.replace('.svg', '')}</option>
								{/each}
							</select>
						</div>
					</label>
				{:else}
					<div class="field">
						<span class="field-label">Brand icon</span>
						<div class="icon-preview-row">
							<Icon icon={editIcon.icon} width="28" height="28" class="picker-preview-icon" />
							<span class="picker-current">{editIcon.icon.replace('fa-brands:', '')}</span>
						</div>
						<input
							type="text"
							bind:value={fabSearch}
							placeholder="Search brand icons…"
							class="fab-search"
						/>
						<div class="fab-grid">
							{#each fabFiltered.slice(0, 120) as name}
								<button
									type="button"
									class="fab-item"
									class:selected={editIcon.icon === `fa-brands:${name}`}
									title={name}
									onclick={() => {
										if (editIcon) editIcon.icon = `fa-brands:${name}`;
									}}
								>
									<Icon icon="fa-brands:{name}" width="20" height="20" />
								</button>
							{/each}
							{#if fabFiltered.length > 120}
								<span class="fab-more">+{fabFiltered.length - 120} more — refine search</span>
							{/if}
						</div>
					</div>
				{/if}

				<label class="field">
					<span class="field-label">Label</span>
					<input type="text" bind:value={editIcon.label} placeholder="Display name" />
				</label>

				<label class="field">
					<span class="field-label">Side of the desktop</span>
					<select bind:value={editIcon.side}>
						<option value="left">Left (socials)</option>
						<option value="right">Right (tools and projects)</option>
					</select>
				</label>

				{#if editIcon.type === 'simple'}
					<label class="field">
						<span class="field-label">Link</span>
						<input
							type="text"
							bind:value={editIcon.target}
							placeholder="/notes or https://..."
						/>
					</label>
					<label class="field field-row">
						<input type="checkbox" bind:checked={editIcon.external} />
						<span class="field-label">External link (opens in new tab)</span>
					</label>
					<label class="field">
						<span class="field-label">Description (shown on hover)</span>
						<input type="text" bind:value={editIcon.description} placeholder="What it is, in a few words" />
					</label>
				{:else}
					<div class="children-section">
						<div class="children-header">
							<span class="field-label">Children</span>
							<button type="button" class="btn-secondary small" onclick={addChild}
								>+ Add</button
							>
						</div>

						{#if editIcon.type === 'grid-folder'}
							{#each gridChildren as child, ci}
								<div class="child-row">
									<input
										type="text"
										bind:value={child.icon}
										placeholder="fa-brands:discord or /icons/x.svg"
										class="child-icon-inp"
										title="Iconify name (fa-brands:discord) or /icons/x.svg path"
									/>
									<input type="text" bind:value={child.label} placeholder="Label" />
									<input type="text" bind:value={child.description} placeholder="Description" />
									<input type="text" bind:value={child.target} placeholder="URL" />
									<label class="child-ext">
										<input type="checkbox" bind:checked={child.external} />
										<span>ext</span>
									</label>
									<button
										type="button"
										class="btn-ghost danger small"
										onclick={() => removeChild(ci)}
										aria-label="Remove child">✕</button
									>
								</div>
							{/each}
						{:else}
							{#each listChildren as child, ci}
								<div class="child-row">
									<input
										type="text"
										bind:value={child.icon}
										placeholder="fa-brands:discord or /icons/x.svg"
										class="child-icon-inp"
										title="Iconify name (fa-brands:discord) or /icons/x.svg path"
									/>
									<input type="text" bind:value={child.title} placeholder="Title" />
									<input type="text" bind:value={child.subtitle} placeholder="Subtitle" />
									<input type="text" bind:value={child.url} placeholder="URL" />
									<button
										type="button"
										class="btn-ghost danger small"
										onclick={() => removeChild(ci)}
										aria-label="Remove child">✕</button
									>
								</div>
							{/each}
						{/if}

						{#if (editIcon.children ?? []).length === 0}
							<p class="empty-hint">No children yet. Add one above.</p>
						{/if}
					</div>
				{/if}

				<div class="modal-footer">
					<button class="btn-secondary" onclick={cancelEdit}>Cancel</button>
					<button class="btn-primary" onclick={applyEdit}>
						{editIsNew ? 'Add' : 'Update'}
					</button>
				</div>
			</div>
		</div>
	{/if}
{/if}

<!-- ══════════════════════════ WALLPAPERS ══════════════════════════ -->
{#if activeTab === 'wallpapers'}
	<section class="section">
		<!-- Bulk save -->
		<form
			method="POST"
			action="?/saveWallpapers"
			use:enhance={() => {
				wpSaving = true;
				return async ({ result }) => {
					wpSaving = false;
					if (result.type === 'success') {
						wpSaved = true;
						setTimeout(() => (wpSaved = false), 2000);
					}
				};
			}}
		>
			<input type="hidden" name="wallpapers" value={JSON.stringify(wallpapers)} />
			<div class="toolbar">
				<span class="section-label">Wallpapers ({wallpapers.length})</span>
				<button type="submit" class="btn-primary" disabled={wpSaving}>
					{wpSaved ? 'Saved!' : wpSaving ? 'Saving…' : 'Save Changes'}
				</button>
			</div>
		</form>

		<!-- Wallpaper cards -->
		{#if wallpapers.length === 0}
			<p class="empty-hint">No wallpapers yet. Upload one below.</p>
		{:else}
			<div class="wp-grid">
				{#each wallpapers as wp, i}
					<div class="wp-card" class:inactive={!wp.active}>
						<div class="wp-thumb" style="background-image: url('{wp.src}')"></div>
						<div class="wp-body">
							<div class="wp-title-row">
								<span class="wp-title">{wp.title}</span>
								<label class="toggle-label">
									<input type="checkbox" bind:checked={wallpapers[i].active} />
									<span class="toggle-text">{wp.active ? 'Active' : 'Inactive'}</span>
								</label>
							</div>
							<label class="field">
								<span class="field-label">Author</span>
								<input
									type="text"
									bind:value={wallpapers[i].author}
									placeholder="Author name"
								/>
							</label>
							<label class="field">
								<span class="field-label">Credit URL</span>
								<input
									type="text"
									bind:value={wallpapers[i].url}
									placeholder="https://..."
								/>
							</label>
							<form
								method="POST"
								action="?/deleteWallpaper"
								use:enhance={() => {
									return async ({ result }) => {
										if (result.type === 'success') {
											wallpapers = wallpapers.filter((w) => w.id !== wp.id);
										}
									};
								}}
							>
								<input type="hidden" name="id" value={wp.id} />
								<button type="submit" class="btn-ghost danger small">Delete</button>
							</form>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		<!-- Upload -->
		<div class="upload-section">
			<h2 class="section-label">Upload Wallpaper</h2>
			{#if uploadError}
				<p class="error-msg" style="margin-bottom: 12px;">{uploadError}</p>
			{/if}
			<form
				method="POST"
				action="?/uploadWallpaper"
				enctype="multipart/form-data"
				use:enhance={({ formElement }) => {
					uploading = true;
					uploadError = '';
					return async ({ result }) => {
						uploading = false;
						if (result.type === 'success') {
							const newWp = (result.data as { wallpaper?: WallpaperEntry })?.wallpaper;
							if (newWp) wallpapers = [...wallpapers, newWp];
							formElement.reset();
						} else if (result.type === 'failure') {
							uploadError =
								(result.data as { error?: string })?.error ?? 'Upload failed';
						}
					};
				}}
			>
				<div class="upload-grid">
					<label class="field">
						<span class="field-label">Image file</span>
						<input type="file" name="file" accept="image/*" required />
					</label>
					<label class="field">
						<span class="field-label">Title</span>
						<input type="text" name="title" placeholder="Resonance Xenon 3" required />
					</label>
					<label class="field">
						<span class="field-label">Author</span>
						<input type="text" name="author" placeholder="Oxen Studio" required />
					</label>
					<label class="field">
						<span class="field-label">Credit URL (optional)</span>
						<input type="text" name="url" placeholder="https://..." />
					</label>
				</div>
				<button type="submit" class="btn-primary" disabled={uploading}>
					{uploading ? 'Uploading…' : 'Upload to R2'}
				</button>
			</form>
		</div>
	</section>
{/if}

<style>
	/* ── Tabs ── */
	.tabs {
		display: flex;
		gap: 4px;
		margin-bottom: 24px;
		border-bottom: 1px solid rgba(0, 0, 0, 0.08);
	}

	.tab {
		padding: 8px 16px;
		background: none;
		border: none;
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: rgba(0, 0, 0, 0.45);
		cursor: pointer;
		transition: color 120ms ease;
	}

	.tab:hover {
		color: #1a1a1a;
	}

	.tab.active {
		color: #1a1a1a;
		border-bottom-color: #1a1a1a;
	}

	/* ── Toolbar ── */
	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
		flex-wrap: wrap;
	}

	.toolbar-right {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	/* ── Buttons ── */
	.btn-primary {
		padding: 8px 16px;
		background: #1a1a1a;
		color: #fff;
		border: none;
		border-radius: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		cursor: pointer;
		transition: background 120ms ease;
	}

	.btn-primary:hover:not(:disabled) {
		background: #333;
	}

	.btn-primary:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-secondary {
		padding: 8px 16px;
		background: rgba(0, 0, 0, 0.05);
		color: #1a1a1a;
		border: 1px solid rgba(0, 0, 0, 0.09);
		border-radius: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		cursor: pointer;
		transition: background 120ms ease;
	}

	.btn-secondary:hover {
		background: rgba(0, 0, 0, 0.09);
	}

	.btn-secondary.small {
		padding: 5px 10px;
		font-size: 12px;
	}

	.btn-ghost {
		padding: 6px 12px;
		background: none;
		border: 1px solid rgba(0, 0, 0, 0.09);
		border-radius: 6px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #1a1a1a;
		cursor: pointer;
		transition: background 120ms ease;
	}

	.btn-ghost:hover {
		background: rgba(0, 0, 0, 0.05);
	}

	.btn-ghost.danger {
		color: #c00;
		border-color: rgba(200, 0, 0, 0.15);
	}

	.btn-ghost.danger:hover {
		background: rgba(200, 0, 0, 0.06);
	}

	.btn-ghost.small {
		padding: 4px 8px;
		font-size: 11px;
	}

	/* ── Icon list ── */
	.icon-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.icon-item {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		background: #fff;
		border: 1px solid rgba(0, 0, 0, 0.09);
		border-radius: 8px;
	}

	.reorder-btns {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.reorder-btn {
		padding: 0 4px;
		background: none;
		border: none;
		font-size: 10px;
		color: rgba(0, 0, 0, 0.4);
		cursor: pointer;
		line-height: 1.4;
		transition: color 100ms;
	}

	.reorder-btn:hover:not(:disabled) {
		color: #1a1a1a;
	}

	.reorder-btn:disabled {
		opacity: 0.2;
		cursor: not-allowed;
	}

	.icon-thumb {
		width: 28px;
		height: 28px;
		object-fit: contain;
		flex-shrink: 0;
		background: #f0f0f0;
		border-radius: 4px;
		padding: 2px;
	}

	.icon-label {
		flex: 1;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #1a1a1a;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.badges {
		display: flex;
		gap: 4px;
	}

	.badge {
		padding: 2px 7px;
		border-radius: 100px;
		font-family: 'Lexend', sans-serif;
		font-size: 10px;
		letter-spacing: 0.02em;
	}

	.badge.type-simple {
		background: rgba(0, 100, 200, 0.08);
		color: rgb(0, 80, 180);
	}

	.badge.type-list-folder {
		background: rgba(100, 0, 200, 0.08);
		color: rgb(80, 0, 180);
	}

	.badge.type-grid-folder {
		background: rgba(0, 150, 130, 0.1);
		color: rgb(0, 120, 105);
	}

	.badge.ext {
		background: rgba(0, 140, 70, 0.08);
		color: rgb(0, 110, 50);
	}

	.item-actions {
		display: flex;
		gap: 6px;
		flex-shrink: 0;
	}

	/* ── Modal overlay ── */
	.overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.35);
		z-index: var(--z-overlay);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}

	.modal {
		background: #fff;
		border-radius: 12px;
		padding: 24px;
		width: 100%;
		max-width: 520px;
		max-height: 85vh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 20px;
	}

	.modal-title {
		font-family: 'Lexend', sans-serif;
		font-size: 16px;
		font-weight: 500;
		color: #1a1a1a;
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 20px;
		padding-top: 16px;
		border-top: 1px solid rgba(0, 0, 0, 0.08);
	}

	/* ── Fields ── */
	.field {
		display: flex;
		flex-direction: column;
		gap: 5px;
		margin-bottom: 12px;
	}

	.field-row {
		flex-direction: row;
		align-items: center;
		gap: 8px;
	}

	.field-label {
		font-family: 'Lexend', sans-serif;
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: rgba(0, 0, 0, 0.45);
	}

	.field input[type='text'],
	.field select {
		padding: 8px 10px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 6px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
		transition: border-color 120ms;
	}

	.field input[type='text']:focus,
	.field select:focus {
		border-color: rgba(0, 0, 0, 0.35);
		background: #fff;
	}

	.field input[type='file'] {
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
	}

	/* ── Children section ── */
	.children-section {
		border: 1px solid rgba(0, 0, 0, 0.09);
		border-radius: 8px;
		padding: 12px;
		margin-bottom: 12px;
	}

	.children-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10px;
	}

	.child-row {
		display: flex;
		gap: 6px;
		align-items: center;
		margin-bottom: 8px;
		flex-wrap: wrap;
	}

	.child-row input[type='text'] {
		flex: 1;
		min-width: 80px;
		padding: 6px 8px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 5px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
	}

	.child-icon-sel {
		padding: 6px 8px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 5px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
		max-width: 110px;
	}

	.child-icon-inp {
		padding: 6px 8px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 5px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
		min-width: 160px;
	}

	.child-ext {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
		font-family: 'Lexend', sans-serif;
		font-size: 11px;
		color: rgba(0, 0, 0, 0.5);
		cursor: pointer;
	}

	/* ── Icon picker ── */
	.source-toggle {
		display: flex;
		gap: 6px;
	}

	.source-btn {
		flex: 1;
		padding: 7px 12px;
		background: rgba(0, 0, 0, 0.04);
		border: 1px solid rgba(0, 0, 0, 0.1);
		border-radius: 6px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: rgba(0, 0, 0, 0.55);
		cursor: pointer;
		transition:
			background 120ms,
			color 120ms,
			border-color 120ms;
	}

	.source-btn:hover {
		background: rgba(0, 0, 0, 0.08);
		color: #1a1a1a;
	}

	.source-btn.active {
		background: #1a1a1a;
		color: #fff;
		border-color: #1a1a1a;
	}

	.icon-preview-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.icon-preview-row select {
		flex: 1;
		padding: 8px 10px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 6px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
	}

	.picker-preview {
		width: 28px;
		height: 28px;
		object-fit: contain;
		flex-shrink: 0;
		background: #f0f0f0;
		border-radius: 4px;
		padding: 2px;
	}

	:global(.picker-preview-icon) {
		flex-shrink: 0;
		color: #1a1a1a;
	}

	.picker-current {
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #1a1a1a;
	}

	.fab-search {
		width: 100%;
		padding: 8px 10px;
		border: 1px solid rgba(0, 0, 0, 0.12);
		border-radius: 6px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #1a1a1a;
		background: #fafafa;
		outline: none;
		margin-top: 8px;
		box-sizing: border-box;
		transition: border-color 120ms;
	}

	.fab-search:focus {
		border-color: rgba(0, 0, 0, 0.35);
		background: #fff;
	}

	.fab-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
		gap: 4px;
		max-height: 220px;
		overflow-y: auto;
		margin-top: 8px;
		padding: 4px;
		border: 1px solid rgba(0, 0, 0, 0.08);
		border-radius: 6px;
		background: #fafafa;
	}

	.fab-item {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: 1px solid transparent;
		border-radius: 5px;
		cursor: pointer;
		color: #1a1a1a;
		transition:
			background 100ms,
			border-color 100ms;
	}

	.fab-item:hover {
		background: rgba(0, 0, 0, 0.06);
		border-color: rgba(0, 0, 0, 0.1);
	}

	.fab-item.selected {
		background: #1a1a1a;
		color: #fff;
		border-color: #1a1a1a;
	}

	.fab-more {
		grid-column: 1 / -1;
		text-align: center;
		font-family: 'Lexend', sans-serif;
		font-size: 11px;
		color: rgba(0, 0, 0, 0.4);
		padding: 4px;
	}

	/* ── Section ── */
	.section {
		padding-bottom: 40px;
	}

	.section-label {
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: rgba(0, 0, 0, 0.45);
	}

	.error-msg {
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #c00;
	}

	.empty-hint {
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: rgba(0, 0, 0, 0.35);
		margin: 12px 0;
	}

	/* ── Wallpaper grid ── */
	.wp-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 16px;
		margin-bottom: 32px;
	}

	.wp-card {
		border: 1px solid rgba(0, 0, 0, 0.09);
		border-radius: 10px;
		overflow: hidden;
		background: #fff;
		transition: opacity 150ms;
	}

	.wp-card.inactive {
		opacity: 0.55;
	}

	.wp-thumb {
		width: 100%;
		aspect-ratio: 16 / 9;
		background-size: cover;
		background-position: center;
		background-color: #f0f0f0;
	}

	.wp-body {
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.wp-title-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10px;
		gap: 8px;
	}

	.wp-title {
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		font-weight: 500;
		color: #1a1a1a;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.toggle-label {
		display: flex;
		align-items: center;
		gap: 5px;
		cursor: pointer;
		flex-shrink: 0;
	}

	.toggle-text {
		font-family: 'Lexend', sans-serif;
		font-size: 11px;
		color: rgba(0, 0, 0, 0.5);
	}

	/* ── Upload section ── */
	.upload-section {
		padding-top: 24px;
		border-top: 1px solid rgba(0, 0, 0, 0.08);
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.upload-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-bottom: 12px;
	}

	@media (max-width: 540px) {
		.upload-grid {
			grid-template-columns: 1fr;
		}

		.wp-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
