<script lang="ts">
    import { enhance } from '$app/forms';
    import type { PageData } from './$types';
    export let data: PageData;

    let customLang = false;
    let selectedLang = 'en';
    
    let editingPost: typeof data.posts[0] | null = null;

    function handleEdit(post: typeof data.posts[0]) {
        editingPost = post;
        // Populate form fields
        setTimeout(() => {
            const form = document.querySelector('form');
            if (form) {
                (form.querySelector('[name="title"]') as HTMLInputElement).value = post.title;
                (form.querySelector('[name="description"]') as HTMLInputElement).value = post.description || '';
                (form.querySelector('[name="thumbnail"]') as HTMLInputElement).value = post.thumbnail || '';
                (form.querySelector('[name="lang"]') as HTMLInputElement).value = post.lang;
                (form.querySelector('[name="category"]') as HTMLInputElement).value = post.category;
                (form.querySelector('[name="subcategory"]') as HTMLInputElement).value = post.subcategory;
                (form.querySelector('[name="content"]') as HTMLInputElement).value = post.content;
                (form.querySelector('[name="slug"]') as HTMLInputElement).value = post.slug;
            }
        });
    }

    async function handleHighlight(slug: string) {
        const formData = new FormData();
        formData.append('slug', slug);
        
        const response = await fetch('?/toggleHighlight', {
            method: 'POST',
            body: formData
        });
        if (response.ok) window.location.reload();
    }

    async function handleDelete(slug: string) {
        const formData = new FormData();
        formData.append('slug', slug);
        
        const response = await fetch('?/delete', {
            method: 'POST',
            body: formData
        });
        if (response.ok) window.location.reload();
    }

    function generateSlug(title: string | null | undefined): string {
        if (!title) return '';
        return title
            .toLowerCase()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '-')      // Replace spaces with dashes
            .replace(/-+/g, '-')       // Replace multiple dashes with single dash
            .trim();
    }

    function handleGenerateSlug() {
        const titleInput = document.querySelector('[id="title"]') as HTMLInputElement;
        const slugInput = document.querySelector('[name="slug"]') as HTMLInputElement;
        
        if (!titleInput || !titleInput.value) {
            alert('Please enter a title first');
            return;
        }
        
        if (slugInput) {
            slugInput.value = generateSlug(titleInput.value);
        }
    }
</script>

<div class="bod">
    <div class="posts-table">
        <h2>Existing Posts</h2>
        <table>
            <thead>
                <tr>
                    <th>Post</th>
                    <th style="text-align: right">Actions</th>
                </tr>
            </thead>
            <tbody>
                {#each data.posts as post}
                    <tr>
                        <td style="display: flex; flex-direction: column;">
                            <span class="title">{post.title}</span>
                            <span class="info">{post.lang}/{post.slug}</span>
                            <span class="category">{post.category} - {post.subcategory}</span>
                        </td>
                        <td>
                            <div style="display: flex; gap: 0.5rem;">
                                <button class="list-btn edit" on:click={() => handleEdit(post)}>
                                    <img src="/icons/edit.svg" alt="Edit Post">
                                </button>
                                <button class="list-btn highlight" on:click={() => handleHighlight(post.slug)}>
                                    <img 
                                    src={post.highlighted ? "/icons/star-true.svg" : "/icons/star-false.svg"} 
                                    alt={post.highlighted ? "Remove Highlight" : "Add Highlight"}>
                                </button>
                                <button class="list-btn delete" on:click={() => handleDelete(post.slug)}>
                                    <img src="/icons/delete.svg" alt="Delete Post">
                                </button>
                            </div>
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </div>


    <form method="POST" action="?/create" use:enhance>
        <h2>Create New Post</h2>
        <div class="form-group">
            <label for="slug">Slug<span class="red">*</span></label>
            <div class="slug-input">
                <input type="text" id="slug" name="slug" required>
                <button type="button" class="slug-generate" on:click={handleGenerateSlug}>
                    Generate
                </button>
            </div>
        </div>

        <div class="form-group">
            <label for="title">Title<span class="red">*</span></label>
            <input type="text" id="title" name="title" required>
        </div>

        <div class="form-group">
            <label for="description">Description</label>
            <textarea id="description" name="description"></textarea>
        </div>

        <div class="form-group">
            <label for="thumbnail">Thumbnail URL</label>
            <input type="url" id="thumbnail" name="thumbnail">
        </div>

        <div class="form-group">
            <label for="lang">Language<span class="red">*</span></label>
            <div class="lang-input">
                {#if customLang}
                    <input type="text" id="lang" name="lang" required bind:value={selectedLang}>
                    <button type="button" class="lang-toggle" on:click={() => customLang = false}>
                        Use List
                    </button>
                {:else}
                    <select id="lang" name="lang" required bind:value={selectedLang}>
                        {#each data.languages as lang}
                            <option value={lang}>{lang}</option>
                        {/each}
                    </select>
                    <button type="button" class="lang-toggle" on:click={() => customLang = true}>
                        Custom
                    </button>
                {/if}
            </div>
        </div>

        <div class="form-group">
            <label for="category">Category<span class="red">*</span></label>
            <input type="text" id="category" name="category" required>
        </div>

        <div class="form-group">
            <label for="subcategory">Subcategory<span class="red">*</span></label>
            <input type="text" id="subcategory" name="subcategory" required>
        </div>

        <div class="form-group">
            <label for="content">Content<span class="red">*</span></label>
            <textarea id="content" name="content" required></textarea>
        </div>

        <button type="submit">Submit</button>
    </form>
</div>

<style>
    .slug-input {
        display: flex;
        gap: 0.5rem;
    }
    
    .slug-generate {
        padding: 0.5rem;
        background: #333;
        color: white;
        border: none;
        cursor: pointer;
        white-space: nowrap;
    }
    
    .slug-generate:hover {
        background: #444;
    }
    .lang-input {
        display: flex;
        gap: 0.5rem;
    }
    .lang-toggle {
        padding: 0.5rem;
        background: #333;
        color: white;
        border: none;
        cursor: pointer;
        white-space: nowrap;
    }
    .lang-toggle:hover {
        background: #444;
    }
    
    button > img {
        width: 1rem;
        height: 1rem;
    }
    h2 {
        margin-bottom: 1rem;
    }
    .red{
        color: red;
    }
    .bod{
        display: flex;
        padding-bottom: 10rem;
        width: 100%;
        gap: 2rem;
        padding: 1rem;
        padding-bottom: 5rem;
    }
    .form-group {
        margin-bottom: 1rem;
    }
    form {
        width: 100%;
    }
    label {
        display: block;
        margin-bottom: 0.5rem;
    }

    input, textarea, select {
        width: 100%;
        padding: 0.5rem;
    }

    textarea {
        min-height: 200px;
    }

    form > button {
        padding: 0.5rem 1rem;
        background: #333;
        color: white;
        border: none;
        cursor: pointer;
    }

    form > button:hover {
        background: #444;
    }

    .posts-table {
        width: 30%;
        overflow-x: auto;
        font-family: roboto;
    }

    .title {
        font-size: 16px;
        font-weight: 600;
    }
    .info {
        font-size: 12px;
        font-weight: 400;
        color: var(--dgray)
    }
    .category {
        font-size: 12px;
        font-weight: 600;
        color: var(--lgray)
    }

    table {
        width: 100%;
        border-collapse: collapse;
    }

    th, td {
        padding: 0.5rem;
        text-align: left;
        border-bottom: 1px solid #ddd;
    }

    .list-btn {
        padding: 0;
        width: 32px;
        height: 32px;
        align-items : center;
        font-size: 0.875rem;
        line-height: 0;
        color: black;
        border: none;
        border-radius: 4px;
    }

    .edit{
        background: #74b9ff;
    }
    .delete{
        background: #ff7675;
    }
    .highlight{
        background: #ffeaa7;
    }

    .list-btn:hover {
        cursor: pointer;
        background: linear-gradient(rgb(0 0 0/40%) 0 0);
    }
</style>