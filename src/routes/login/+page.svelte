<script lang="ts">
	import AppWindow from '$lib/components/AppWindow.svelte';
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Login — ceza.ro</title>
</svelte:head>

<AppWindow title="Login" icon="/icons/tools.svg">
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
		height: 100%;
		padding: 32px;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 320px;
	}

	h1 {
		font-family: 'Lexend', sans-serif;
		font-size: 20px;
		font-weight: 400;
		color: white;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	label span {
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		font-weight: 300;
		color: rgba(255, 255, 255, 0.7);
	}

	input {
		background: rgba(255, 255, 255, 0.08);
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: 8px;
		padding: 10px 12px;
		color: white;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		outline: none;
		transition: border-color 150ms ease;
	}

	input:focus {
		border-color: rgba(255, 255, 255, 0.5);
	}

	button[type='submit'] {
		background: white;
		color: black;
		border: none;
		border-radius: 8px;
		padding: 10px 16px;
		font-family: 'Lexend', sans-serif;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		transition: opacity 150ms ease;
		margin-top: 8px;
	}

	button[type='submit']:hover {
		opacity: 0.85;
	}

	.error {
		background: rgba(255, 59, 48, 0.15);
		border: 1px solid rgba(255, 59, 48, 0.4);
		border-radius: 8px;
		padding: 8px 12px;
		font-family: 'Lexend', sans-serif;
		font-size: 12px;
		color: #ff6b6b;
	}
</style>
