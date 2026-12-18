<script lang="ts">
	import { page } from '$app/state';

	// SvelteKit's stock messages just repeat the status, so only show ones
	// that say something more.
	const GENERIC = ['not found', 'internal error', 'forbidden', 'unauthorized'];
	let detail = $derived(
		page.error?.message && !GENERIC.includes(page.error.message.toLowerCase()) && page.error.message !== `${page.status}`
			? page.error.message
			: null
	);
</script>

<svelte:head>
	<title>{page.status} · ceza.ro</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="error-page">
	<div class="card">
		<p class="status">{page.status}</p>
		<h1>
			{#if page.status === 404}
				Page not found
			{:else if page.status === 401}
				Sign-in required
			{:else if page.status === 403}
				Forbidden
			{:else if page.status >= 500}
				Something broke on the server
			{:else}
				Request failed
			{/if}
		</h1>
		<p class="message">
			{#if detail}
				{detail}
			{:else if page.status === 404}
				This address doesn't lead anywhere. It may have moved, or the link has a typo.
			{:else}
				Try again in a moment. If it keeps happening, the page is broken on my side.
			{/if}
		</p>
		<p class="actions">
			<a class="primary" href="/">Back to the desktop</a>
			{#if page.status === 401}
				<a href="/login">Sign in</a>
			{/if}
		</p>
	</div>
</main>

<style>
	/* A system dialog floating on the wallpaper. */
	.error-page {
		display: grid;
		place-items: center;
		min-height: calc(100vh - var(--taskbar-height) - var(--taskbar-margin) * 2);
		padding: 24px;
		font-family: 'Lexend', system-ui, sans-serif;
	}

	.card {
		width: min(400px, 100%);
		padding: 32px 30px 26px;
		border-radius: 26px;
		background: rgba(247, 248, 250, 0.9);
		backdrop-filter: blur(40px) saturate(170%);
		-webkit-backdrop-filter: blur(40px) saturate(170%);
		box-shadow:
			inset 0 0 0 1px rgba(255, 255, 255, 0.55),
			0 0 0 1px rgba(0, 0, 0, 0.18),
			0 28px 80px rgba(0, 0, 0, 0.45);
		text-align: center;
		color: var(--ui-ink);
		animation: pop 320ms var(--ease-out) both;
	}

	@keyframes pop {
		from { opacity: 0; transform: scale(0.95) translateY(8px); }
	}

	.status {
		margin: 0;
		font-family: var(--ui-heading);
		font-size: 64px;
		font-weight: 600;
		line-height: 1;
		letter-spacing: -0.04em;
		color: rgba(18, 21, 28, 0.18);
	}

	h1 {
		margin: 12px 0 8px;
		font-family: var(--ui-heading);
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.message {
		margin: 0 0 22px;
		font-size: 14px;
		line-height: 1.55;
		color: var(--ui-muted);
	}

	.actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.actions a {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		border-radius: 12px;
		background: var(--ui-fill);
		font-size: 14.5px;
		font-weight: 500;
		color: var(--ui-ink);
		text-decoration: none;
		transition: opacity 150ms ease;
	}

	.actions a.primary {
		background: var(--ui-ink);
		color: #fff;
	}

	.actions a:hover {
		opacity: 0.88;
	}
</style>
