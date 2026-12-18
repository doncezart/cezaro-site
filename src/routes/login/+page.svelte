<script lang="ts">
	import AppWindow from '$lib/components/AppWindow.svelte';
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Login — ceza.ro</title>
</svelte:head>

<AppWindow title="Sign in" icon="/icons/app/tools.svg">
	<div class="login-body">
		<form method="POST" action="?/login" use:enhance>
			<h1>Sign in</h1>

			{#if form?.error}
				<p class="error" role="alert">{form.error}</p>
			{/if}

			<label>
				<span>Username</span>
				<input type="text" name="username" autocomplete="username" required aria-required="true" />
			</label>

			<label>
				<span>Password</span>
				<input
					type="password"
					name="password"
					autocomplete="current-password"
					required
					aria-required="true"
				/>
			</label>

			<button type="submit">Sign in</button>
		</form>
	</div>
</AppWindow>

<style>
	.login-body {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 100%;
		padding: 32px;
	}

	/* A small white card on the frosted window, like a system sign-in sheet. */
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 360px;
		padding: 28px;
		border-radius: 22px;
		background: var(--ui-card);
		box-shadow: var(--ui-card-shadow);
		font-family: 'Lexend', sans-serif;
	}

	h1 {
		margin-bottom: 4px;
		font-family: var(--ui-heading);
		font-size: 26px;
		font-weight: 600;
		letter-spacing: -0.02em;
		color: var(--ui-ink);
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	label span {
		font-size: 13px;
		font-weight: 500;
		color: var(--ui-muted);
	}

	input {
		height: 42px;
		padding: 0 14px;
		border: 0;
		border-radius: 11px;
		background: var(--ui-fill);
		font-family: 'Lexend', sans-serif;
		font-size: 15px;
		color: var(--ui-ink);
		outline: none;
		transition: background 150ms ease, box-shadow 150ms ease;
	}

	input:focus {
		background: #fff;
		box-shadow: 0 0 0 1px #2a6df4, 0 0 0 4px rgba(42, 109, 244, 0.18);
	}

	button[type='submit'] {
		height: 44px;
		margin-top: 6px;
		border: 0;
		border-radius: 12px;
		background: var(--ui-ink);
		font-family: 'Lexend', sans-serif;
		font-size: 15px;
		font-weight: 500;
		color: #fff;
		cursor: pointer;
		transition: opacity 150ms ease, transform 120ms ease;
	}

	button[type='submit']:hover {
		opacity: 0.88;
	}

	button[type='submit']:active {
		transform: scale(0.98);
	}

	.error {
		padding: 10px 12px;
		border-radius: 10px;
		background: rgba(229, 32, 62, 0.08);
		font-size: 13px;
		color: #b4182f;
	}
</style>
