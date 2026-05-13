<script lang="ts">
    let { data } = $props();
</script>

<svelte:head>
    <title>{data.meta.title}</title>
    <meta property="og:type" content="article" />
    <meta property="og:title" content={data.meta.title} />
	<meta property="og:description" content={data.meta.description} />
</svelte:head>

<article>
    <hgroup>
        <h1>{data.meta.title}</h1>
    </hgroup>

    <div class="tags">
        <span class="tag">Category: {data.meta.category} &gt; {data.meta.subcategory}</span>
    </div>

	<div class="content">
		{@html data.content?.code ?? ''}
	</div>
</article>
<footer class="meta"></footer>

<style>
	.tags {
		outline: 1px solid lightgray;
		background: #F3F5F7;
		padding: 0.25rem 0.5rem;
		border-radius: 0.5rem;
	}
	.tag {
		font-size: 12px;
		font-family: "Funnel Display";
		color: var(--lgray);
	}
	.content :global {
		* {
			margin: revert;
		}
		h1, h2, h3, h4, h5, h6, p {
			font-family: "Funnel Display";
		}

		p {
			line-height: 1.25;
			font-weight: 300;
			color: var(--lgray);
		}
		strong {
			color: black;
			font-weight: 500;
		}
		a {
			font-weight: 500;
		}
		ul, ol, li, th, td {
			font-family: Lexend;
			font-weight: 300;
			color: var(--lgray)
		}
		br {
			margin-top: 1rem;
		}
		img, code {
			width: 100%;
		}
		pre {
			padding: 1rem;
			border-radius: 0.5rem;
			white-space: pre-wrap;
		}
  }
</style>
