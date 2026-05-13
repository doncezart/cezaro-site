<script lang="ts">
	import type { LayoutData } from './$types';
	let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();
</script>

<div class="dashboard">
	<nav class="sidebar">
		<div class="sidebar-header">
			<span class="site-name">ceza.ro admin</span>
			<span class="user">{data.user.username}</span>
		</div>
		<ul class="nav-list" role="list">
			<li><a href="/dashboard/posts">Posts</a></li>
			<li><a href="/dashboard/photos">Photos</a></li>
			<li><a href="/dashboard/music">Music</a></li>
			<li><a href="/login" class="logout">Log out</a></li>
		</ul>
	</nav>
	<main class="content">
		{@render children()}
	</main>
</div>

<style>
	.dashboard {
		position: relative;
		z-index: var(--z-content);
		display: flex;
		height: 100vh;
		background: #f5f5f5;
	}

	.sidebar {
		width: 200px;
		background: white;
		border-right: 1px solid #e5e5e5;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		padding: 16px 0;
	}

	.sidebar-header {
		padding: 0 16px 16px;
		border-bottom: 1px solid #e5e5e5;
		margin-bottom: 8px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.site-name {
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		font-weight: 500;
		color: #111;
	}

	.user {
		font-family: 'Lexend', sans-serif;
		font-size: 11px;
		color: #888;
	}

	.nav-list {
		list-style: none;
		padding: 0;
		flex: 1;
	}

	.nav-list a {
		display: block;
		padding: 8px 16px;
		font-family: 'Lexend', sans-serif;
		font-size: 13px;
		color: #333;
		text-decoration: none;
		transition: background 150ms ease;
		border-radius: 6px;
		margin: 2px 8px;
	}

	.nav-list a:hover {
		background: #f0f0f0;
	}

	.logout {
		color: #cc0000 !important;
	}

	.content {
		flex: 1;
		overflow-y: auto;
		padding: 32px;
	}
</style>
