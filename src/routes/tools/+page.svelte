<script lang="ts">
	import AppWindow from '$lib/components/AppWindow.svelte';
	import IcoImg from '$lib/components/IcoImg.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const isExternal = (href: string) => /^(https?:|mailto:)/.test(href);
</script>

<svelte:head>
	<title>Tools — ceza.ro</title>
	<meta name="description" content="Small tools and projects by Cezar Gabriel: a QR code generator, a traffic camera map, design tools and more." />
</svelte:head>

<AppWindow title="Tools" icon="/icons/app/tools.svg">
	<div class="tools">
		<h1>Tools and projects</h1>
		<p class="lede">Small things I've made, here and on my other sites.</p>

		{#each data.groups as group}
			<section aria-label={group.title ?? 'Tools'}>
				{#if group.title}
					<h2>{group.title}</h2>
				{/if}
				<ul>
					{#each group.tools as tool (tool.id)}
						<li>
							<a
								href={tool.target}
								target={isExternal(tool.target) ? '_blank' : undefined}
								rel={isExternal(tool.target) ? 'noopener noreferrer' : undefined}
							>
								<IcoImg src={tool.icon} cls="tool-icon" width={48} height={48} />
								<span class="text">
									<span class="name">{tool.label}</span>
									{#if tool.description}
										<span class="description">{tool.description}</span>
									{/if}
								</span>
								{#if isExternal(tool.target)}
									<span class="where">{new URL(tool.target).hostname.replace(/^www\./, '')}</span>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</AppWindow>

<style>
	.tools {
		max-width: 720px;
		margin: 0 auto;
		padding: 40px 32px;
		font-family: 'Lexend', sans-serif;
		color: #0d121d;
	}

	h1 {
		font-family: 'Funnel Display', sans-serif;
		font-size: 30px;
		line-height: 1.1;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.lede {
		margin-top: 10px;
		font-size: 15px;
		line-height: 1.5;
		color: #465063;
	}

	section {
		margin-top: 28px;
	}

	h2 {
		margin: 0 0 8px 14px;
		font-size: 13px;
		font-weight: 500;
		color: #5b6578;
	}

	/* Grouped list on a white card, rows split by hairlines that start
	   after the icon, like a phone's settings. */
	ul {
		overflow: hidden;
		padding: 0;
		border-radius: var(--ui-card-radius);
		background: var(--ui-card);
		box-shadow: var(--ui-card-shadow);
		list-style: none;
	}

	li + li a::before {
		content: '';
		position: absolute;
		top: 0;
		left: 72px; /* after the icon */
		right: 0;
		height: 1px;
		background: var(--ui-line);
	}

	a {
		position: relative;
		display: flex;
		align-items: stretch;
		gap: 14px;
		padding: 0 16px 0 14px;
		color: var(--ui-ink);
		text-decoration: none;
		transition: background 150ms ease;
	}

	a:hover {
		background: rgba(18, 21, 28, 0.03);
	}

	a :global(.tool-icon) {
		flex: none;
		align-self: center;
		width: 44px;
		height: 44px;
		margin: 10px 0;
		filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.16));
	}

	.text {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		padding: 12px 0;
	}

	.name {
		display: block;
		font-size: 15px;
		line-height: 20px;
		font-weight: 500;
	}

	.description {
		display: block;
		margin-top: 2px;
		font-size: 13px;
		line-height: 18px;
		color: #5b6578;
	}

	.where {
		display: flex;
		align-items: center;
		flex: none;
		padding-left: 12px;
		font-size: 12px;
		color: var(--ui-faint);
	}


	@media (max-width: 640px) {
		.tools {
			padding: 28px 16px;
		}

		.where {
			display: none;
		}
	}
</style>
