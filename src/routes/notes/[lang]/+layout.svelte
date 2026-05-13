<script>
// @ts-nocheck
    import Icon from "@iconify/svelte";
    import { onMount } from 'svelte';
    let { children, data } = $props();
    
    // Use arrays instead of Sets for better reactivity
    let expandedCategories = $state([]);
    let expandedSubcategories = $state([]);

    let { showNotesList, showTableOfContents } = $state({ 
        showNotesList: false, 
        showTableOfContents: false
    });

    const checkWidth = () => {
        showNotesList = window.innerWidth >= 1000;
    };

    onMount(() => {
        checkWidth();
        window.addEventListener('resize', checkWidth);
        if (data?.posts) {
            expandedCategories = data.posts.map(category => category.name);
        }
        return () => window.removeEventListener('resize', checkWidth);
    });

    const toggleCategory = (name) => {
        if (expandedCategories.includes(name)) {
            expandedCategories = expandedCategories.filter(c => c !== name);
        } else {
            expandedCategories = [...expandedCategories, name];
        }
    };
    const toggleSubcategory = (path) => {
        if (expandedSubcategories.includes(path)) {
            expandedSubcategories = expandedSubcategories.filter(s => s !== path);
        } else {
            expandedSubcategories = [...expandedSubcategories, path];
        }
    };
</script>

<div class="navbar">
    <button class="glass navbtn" class:active={showNotesList} onclick={() => showNotesList = !showNotesList}>Notes List</button>
    <button class="glass navbtn" class:active={showTableOfContents} onclick={() => showTableOfContents = !showTableOfContents} style="margin-left: auto">Table of Contents</button>
</div>
<div class="container">
    <div class="sidebar" class:hidden={!showNotesList}>
        <h2>My Notes</h2>
        <div class="tree-view">
            {#each data.posts as category}
                <div class="category">
                    <button class="tree-button" onclick={() => toggleCategory(category.name)}>
                        <span class="category-button">
                            <span class="icon">
                                <Icon inline icon={expandedCategories.includes(`${category.name}`)
                                    ? "material-symbols:folder-open-rounded"
                                    : "material-symbols:folder-outline-rounded"} color="AFB0B2"/>
                                {category.name}
                            </span>
                        </span>
                        <span class="post-count">{category.subcategories ? category.subcategories.reduce((sum, sub) => sum + (sub.posts?.length || 0), 0) : 0}</span>
                    </button>
                        {#if expandedCategories.includes(category.name)}
                            {#each category.subcategories as subcategory}
                                <div class="subcategory">
                                    <button class="tree-button" onclick={() => toggleSubcategory(`${category.name}/${subcategory.name}`)}>
                                        <span class="subcategory-button">
                                            <span class="icon">
                                                <Icon inline icon={expandedSubcategories.includes(`${category.name}/${subcategory.name}`)
                                                    ? "material-symbols:folder-open-rounded"
                                                    : "material-symbols:folder-outline-rounded"} color="AFB0B2"/>
                                                {subcategory.name} 
                                            </span>
                                        </span>
                                        <span class="post-count">{subcategory.posts.length}</span>
                                    </button>
                                    
                                    {#if expandedSubcategories.includes(`${category.name}/${subcategory.name}`)}
                                        <div class="posts-list">
                                            {#each subcategory.posts as post}
                                                <a class="post" href="/notes/{post.lang}/{post.slug}">
                                                    {post.title}
                                                </a>
                                            {/each}
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        {/if}
                    </div>
                {/each}
            </div>
        </div>
    <div class="tableofcontents" class:hidden={!showTableOfContents}>
        <h2>Table of Contents</h2>
        <br>
        <p style="color: var(--lgray)">I was too lazy to code this part, just imagine a list of headings</p>
    </div>
</div>


<div class="content">
    <div class="contentchild">{@render children?.()}</div>
</div>

<style>
    .sidebar.hidden {
        transform: translateX(-100%);
    }
    .tableofcontents.hidden {
        transform: translateX(100%);
    }
    .tableofcontents, .sidebar{
        position: fixed;
        height: 100%;
        top: 2.5rem;
        padding: 1rem;
        width: calc(100% / 6);
        background: #121315;
    }
    .tableofcontents{
        right: 0;
        border-left: solid 1px #1F1F1F;
    }
    .sidebar{
        left: 0;
        border-right: solid 1px #1F1F1F;
    }
    .content{
        min-height: 100vh;
        padding: 1rem;
        margin-left: auto;
        margin-right: auto;
        background: #121315;
    }
    .contentchild {
        max-width: 800px;
        margin-left: auto;
        margin-right: auto;
        padding: 1rem;
    }
    .navbar{
        position: absolute;
        position: sticky;
        top: 0;
        display: flex;
        height: 2.5rem;
        border-bottom: solid 1px lightgray;
        padding-left: 0.5rem;
        padding-right: 0.5rem;
        padding: 0.5rem;
        background: #F3F5F7;
    }
    .category-button{
        z-index: 2;
        font-family: "Space Grotesk";
        font-weight: 300;
        font-size: 1rem;
        color: #AFB0B2;
        font-size: 16px;
        display: flex;
        width: 100%;
        justify-content: space-between
    }
    .container{
        position: fixed;
        top: 0;
        left: 0;
        z-index: 999;
        display: flex;
        justify-content: space-between;
        height: 100%;
    }
    .tree-view {
        margin-top: 1rem;
    }

    .category {
        margin-bottom: 0.5rem;
    }
    .subcategory {
        flex-direction: column;
        gap: 0;
    }
    .subcategory-button{
        position: relative;
        font-family: "Space Grotesk";
        font-weight: 200;
        font-size: 16px;
        color: #AFB0B2;
        display: flex;
        width: 100%;
        justify-content: space-between;
        padding-left: 1.5rem;
        z-index: 1;
    }
    .post {
        position: relative;
        font-family: "Space Grotesk";
        font-weight: 200;
        font-size: 16px;
        color: #AFB0B2;
        display: flex;
        width: 100%;
        justify-content: space-between;
        padding-left: 1.5rem;
    }
    .subcategory-button::before {
        content: '';
        position: absolute;
        left: 8px;
        top: -1.7rem;        /* extends above the button */
        height: 1.55rem;      /* vertical line length - adjust */
        width: 2px;
        background-color: #2b2b2b;
        z-index: 1;
    }

    /* Horizontal connector */
    .subcategory-button::after {
        content: '';
        position: absolute;
        left: 8px;
        top: calc(50% - 14px);  /* align bottom border at center */
        width: 14px;
        height: 14px;
        border-left: 2px solid #2b2b2b;
        border-bottom: 2px solid #2b2b2b;
        border-radius: 0 0 0 10px;
        box-sizing: border-box;
        background: transparent;
    }

    .post::before {
        content: '';
        position: absolute;
        left: 8px;
        top: -1.7rem;        /* extends above the button */
        height: 1.55rem;      /* vertical line length - adjust */
        width: 2px;
        background-color: #2b2b2b;
        z-index: 0;
    }

    /* Horizontal connector */
    .post::after {
        content: '';
        position: absolute;
        left: 8px;
        top: calc(50% - 14px);  /* align bottom border at center */
        width: 14px;
        height: 14px;
        border-left: 2px solid #2b2b2b;
        border-bottom: 2px solid #2b2b2b;
        border-radius: 0 0 0 10px;
        box-sizing: border-box;
        background: transparent;
    }
    .post-count {
        background: rgba(58, 58, 60, 0.5);
        padding: 0.1rem 0.5rem;
        border-radius: 0.25rem;
        font-size: 12px;
        color: #AFB0B2;
        font-family: "Space Grotesk";
    }
    .subcategory > button {
        border-radius: 8px;        
    }
    .subcategory {
        display: flex;
        gap: 1rem;
    }

    .tree-button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        background: none;
        border: none;
        cursor: pointer;
        width: 100%;
        text-align: left;
        padding: 0.25rem;
        border-radius: 4px;
    }
    .navbtn{
        color: white;
        font-family: "Space Grotesk";
        font-weight: 300;
        font-size: 12px;
        border-radius: 8px;
        transition: background-color 0.3s ease;
        background-color: rgba(0, 0, 0, 0.4);
    }
    .navbtn:hover{
        cursor: pointer;
        background-color: rgba(0, 0, 0, 0.8);
    }
    .navbtn.active{
        background-color: rgba(0, 0, 0, 0.6);
    }
    .navbtn.active:hover{
        background-color: rgba(0, 0, 0, 0.8);
    }

    .tree-button:hover {
        background: #2A2A2C;
    }
    .posts-list {
        margin: 0;
        margin-top: -8px;
        margin-bottom: 8px;
        margin-left: 24px;
        list-style-type: none;
        padding: 0;
        font-weight: 400;
        font-size: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .posts-list a {
        color: inherit;
        text-decoration: none;
        color: var(--lgray);
    }

    .posts-list a:hover {
        text-decoration: underline;
    }

    .content {
        padding-bottom: 5rem;
    }

    @media(max-width: 610px){
        .sidebar, .tableofcontents{
            width: 80%;
        }
    }
</style>