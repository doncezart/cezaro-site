<script lang="ts">
    import { formatDate } from '$lib/utils'
    let { data } = $props()
</script>

<svelte:head>
    <title>My Notes</title>
</svelte:head>

{#snippet thepost(post: { slug: string; title: string; description: string | null; date: Date; lang: string; })}
<a href={`${post.lang}/${post.slug}`}>
    <div class="post">
        <p class="title">{post.title}</p>
        <p class="date">{formatDate(post.date)}</p>
        <p class="description">{post.description}</p>
    </div>
</a>
{/snippet}

<section>
    <div class="featured">
        {#if data.featured.length > 0}
            <h2>Featured Posts</h2>
            <div class="posts">
                {#each data.featured as post}
                    {@render thepost(post)}
                {/each}
            </div>
        {/if}
    </div>

    <div class="recent">
        <h2>Recent Posts</h2>
        <div class="posts">
            {#each data.recent as post}
                {@render thepost(post)}
            {/each}
        </div>
    </div>
</section>

<style>
    section{
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .posts {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    h2{
        margin-bottom: 8px;
    }
    .post {
        background: #F3F5F7;
        border-radius: 1rem;
        padding: 1rem;
    }
    a {
        text-decoration: none;
    }
    a:hover .post {
        box-shadow: 0 0 0 1px #d6d8da;
    }
    .title{
        font-size: 20px;
        font-weight: 600;
        color: black;
    }
    .date{
        font-size: 12px;
        color: var(--dgray);
        margin-top: 4px;
    }
    .description{
        margin-top: 8px;
        color: var(--lgray);
        font-size: 16px;
    }
</style>