<script lang="ts">
	import { enhance } from '$app/forms';
	import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Languages — Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Languages" />

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<table class="lang-table">
	<thead>
		<tr>
			<th>Code</th>
			<th>Name</th>
			<th>Status</th>
			<th>Actions</th>
		</tr>
	</thead>
	<tbody>
		{#each data.languages as lang}
			<tr>
				<td><code class="code-badge">{lang.code}</code></td>
				<td>{lang.name}</td>
				<td>
					<form method="POST" action="?/toggle" use:enhance>
						<input type="hidden" name="code" value={lang.code} />
						<input type="hidden" name="enabled" value={String(!lang.enabled)} />
						<button type="submit" class="toggle-btn" class:active={lang.enabled}>
							{lang.enabled ? 'Enabled' : 'Disabled'}
						</button>
					</form>
				</td>
				<td>
					<form
						method="POST"
						action="?/delete"
						use:enhance={({ cancel }) => {
							if (!confirm(`Delete language "${lang.code}"? This will fail if notes exist in this language.`)) {
								cancel();
							}
						}}
					>
						<input type="hidden" name="code" value={lang.code} />
						<button type="submit" class="delete-btn">Delete</button>
					</form>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<section class="add-section">
	<h2 class="add-heading">Add Language</h2>
	<form method="POST" action="?/add" use:enhance class="add-form">
		<input
			type="text"
			name="code"
			placeholder="fr"
			maxlength="5"
			required
			aria-label="Language code"
			class="input-code"
		/>
		<input
			type="text"
			name="name"
			placeholder="French"
			required
			aria-label="Language name"
			class="input-name"
		/>
		<button type="submit" class="add-btn">Add</button>
	</form>
	<p class="hint">Code: 2–5 lowercase letters (e.g. "en", "ro", "fr"). Name: display name in English.</p>
</section>

<style>
	.lang-table {
		width: 100%;
		border-collapse: collapse;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		margin-bottom: 32px;
	}

	.lang-table th,
	.lang-table td {
		padding: 10px 12px;
		text-align: left;
		border-bottom: 1px solid rgba(0, 0, 0, 0.08);
	}

	.lang-table th {
		font-size: 11px;
		font-weight: 500;
		color: rgba(0, 0, 0, 0.4);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.code-badge {
		font-family: monospace;
		font-size: 13px;
		background: rgba(0, 0, 0, 0.05);
		border-radius: 4px;
		padding: 2px 6px;
	}

	.toggle-btn {
		padding: 4px 10px;
		border-radius: 6px;
		border: 1px solid rgba(0, 0, 0, 0.15);
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		cursor: pointer;
		background: rgba(0, 0, 0, 0.04);
		color: rgba(0, 0, 0, 0.5);
	}

	.toggle-btn.active {
		background: rgba(0, 140, 70, 0.1);
		border-color: rgba(0, 140, 70, 0.3);
		color: #006630;
	}

	.delete-btn {
		padding: 4px 10px;
		border-radius: 6px;
		border: 1px solid rgba(200, 0, 0, 0.2);
		background: transparent;
		color: #cc2200;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		cursor: pointer;
	}

	.add-section {
		margin-top: 8px;
	}

	.add-heading {
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		font-weight: 500;
		color: rgba(0, 0, 0, 0.7);
		margin-bottom: 12px;
	}

	.add-form {
		display: flex;
		gap: 8px;
		align-items: center;
		flex-wrap: wrap;
	}

	.input-code,
	.input-name {
		padding: 8px 12px;
		border: 1px solid rgba(0, 0, 0, 0.15);
		border-radius: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		background: rgba(255, 255, 255, 0.8);
		outline: none;
	}

	.input-code:focus,
	.input-name:focus {
		border-color: rgba(0, 0, 0, 0.4);
	}

	.input-code {
		width: 72px;
	}

	.input-name {
		width: 180px;
	}

	.add-btn {
		padding: 8px 16px;
		border-radius: 8px;
		border: none;
		background: rgba(0, 0, 0, 0.85);
		color: white;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		cursor: pointer;
	}

	.add-btn:hover {
		background: rgba(0, 0, 0, 1);
	}

	.hint {
		margin-top: 8px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: rgba(0, 0, 0, 0.4);
	}

	.error {
		background: rgba(200, 0, 0, 0.06);
		border: 1px solid rgba(200, 0, 0, 0.2);
		border-radius: 8px;
		padding: 10px 14px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #cc2200;
		margin-bottom: 16px;
	}
</style>
