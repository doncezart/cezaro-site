<script>
// @ts-nocheck
    import { onMount } from 'svelte';
    import list from '$lib/socials.json'
    import wallpapers from '$lib/wallpapers.json';

    let activeSlide = 0;
    let scrollContainer;
    let wallpaper = { title: '', url: '', author: '', 1920: '', 2560: '', 3840: '' };
    let currentScreenWidth = null;
    let currentWallpaperUrl = '';

    // Handling random wallpaper selection

    function getRandomWallpaper() {
        const randomIndex = Math.floor(Math.random() * wallpapers.length);
        const selectedWallpaper = wallpapers[randomIndex];
        return selectedWallpaper;
    }

    // Chooses wallpaper based on screen width

    function getAppropriateImage(wallpaper) {
        if (!currentScreenWidth) return wallpaper['1920'];
        if (currentScreenWidth <= 1920) return wallpaper['1920'];
        if (currentScreenWidth <= 2560) return wallpaper['2560'];
        return wallpaper['3840'];
    }

    // Handling window resize? I don't remember what this does

    function handleResize() {
        if (typeof window !== 'undefined') {
            currentScreenWidth = window.innerWidth;
            currentWallpaperUrl = wallpaper ? getAppropriateImage(wallpaper) : '';
        }
    }

    // Handling active page dots at the bottom of the screen on mobile

    function handleScroll() {
        const slideWidth = scrollContainer.clientWidth;
        activeSlide = Math.round(scrollContainer.scrollLeft / slideWidth);
    }

    // Allow navigation dots to also scroll between pages

    function scrollToPage(pageIndex) {
        const pageWidth = scrollContainer.clientWidth;
        scrollContainer.scrollTo({
            left: pageWidth * pageIndex,
            behavior: 'smooth'
        });
        activeSlide = pageIndex;
    }

    // Stuff

    onMount(() => {
        wallpaper = getRandomWallpaper();
        handleResize(); // Initial size
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    });
</script>

<svelte:head>
    <title>Cezar Gabriel - Home</title>
</svelte:head>

<!-- Socials icon component -->
{#snippet icon(data)}
    <a class="social" href={data.url} data-umami-event={data.type} aria-label={data.type}>
        <div class="bg" style="background: {data.background}">
            <img class ="logo" src={data.icon}  alt={data.title}>
        </div>
        <h1>{@html data.title.replace(/([-_])/g, '$1<wbr>')}</h1>
    </a>
{/snippet}

<!-- Actual html page -->
<main class="background" style="background: url({currentWallpaperUrl}) center center no-repeat; background-size: cover;" bind:this={scrollContainer} on:scroll={handleScroll}>
    <!-- First page (displayed on the left on desktop) - social icons & search (mobile-only) -->
    <section class="main page h" aria-label="Main content">
        <!-- Mobile-only search bar -->
        <header class="widget search mobile glass">
            <img src="/icons/search.svg" class="search-icon" alt="Search">
            <input type="text" placeholder="Type here to search..." aria-label="Search site content"/>
        </header>
        <!-- Social icons -->
        <nav class="socials h" aria-label="My socials">
            {#each list as data}
                {@render icon(data)}
            {/each}
        </nav>
    </section>
    <!-- Second page (displayed on the right on desktop) - various widgets -->
    <section class="second page h" aria-label="Various widgets">
        <div style="display: flex; flex-direction: column; gap: 8px">
            <!-- Desktop-only search bar -->
            <header class="widget search desktop glass">
                <img src="/icons/search.svg" class="search-icon" alt="Search">
                <input type="text" placeholder="Type here to search..." aria-label="Search site content" />
            </header>
            <!-- Wallpaper credits -->
            <article class="widget glass">
                <h1>Wallpaper - <a href={wallpaper.url} aria-label="Wallpaper credits">'{wallpaper.title}'</a> made by {wallpaper.author}</h1>
            </article>
            <!-- Easter egg for Lithiemgod complaining that a website shouldn't look like an OS -->
            <article class="widget glass">
                <h1>Are you scared of CSS? Try the <a href='/no-css' aria-label="Pure html homepage">pure html</a> version of the homepage</h1>
            </article>
        </div>
    </section>
</main>

<!-- Absolute navigation dots -->
<nav class="dots" aria-label="Page navigation indicator">
    <button class="dot glass" class:active={activeSlide === 0} on:click={() => scrollToPage(0)} aria-label="Go to first page"></button>
    <button class="dot glass" class:active={activeSlide === 1} on:click={() => scrollToPage(1)} aria-label="Go to second page"></button>
</nav>

<style>


.widget{
    max-width: 480px;
    width: 100%;
    height: fit-content;
    padding: 8px;
    border-radius: 8px;
}

.search{
    display: flex;
    gap: 8px;
}

input{
    background: none;
    width: 100%;
    border: 0;
    color: white;
    font-family: 'Lexend';
    font-size: 16px;
    font-weight: 300;
}

input:focus{
    outline: 0;
}

input::placeholder{
    color: white;
    font-weight: 200;
}

.search>img {
    width: 24px;
}

.page{
    width: 100%;
    padding: 8px;
}

/* GLOBAL STYLING*/

.background{
    background-size: cover;
    height: 100vh;
    display: flex;
    overflow-x: scroll;
    scroll-snap-type: x mandatory;
    width: 100vw;
    /* HIDING HORIZONTAL SCROLLBAR */
    &::-webkit-scrollbar {display: none;}
    -ms-overflow-style: none;
    scrollbar-width: none;
}

a{
    color: white;
}

.h{ /* HEIGHT STYLING FOR 100% VIEWPORT HEIGHT - 3 REM (NAVBAR)*/
    height: calc(100vh - 4rem);
}

.second{
    display: flex;
    justify-content: flex-end;
}

/* SOCIALS STYLING */

.logo{
    width: 32px;
    height: 32px;
}

.bg{
    width: 46px;
    height: 48px;
    border-radius: 16px;
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 0 auto;
    margin-bottom: 0.5rem;
}

h1{
    font-size: 12px;
    text-align: center;
    color: white;
    font-weight: 400;
    letter-spacing: 0.25px;
    text-shadow: 0 0 2px black, 0 0 2px black, 0 0 2px black;
    font-family: "Clash Display";
}

.social{
    width: 96px;
    height: 96px;
    text-decoration: none;
    color: inherit;
    padding: 8px;
}

.social:hover{
    background: rgba(0, 0, 0, 0.5);
    box-shadow: 0 4px 30px rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(5px);
    -webkit-backdrop-filter: blur(5px);
    border-radius: 8px;
}

/* NAVIGATION INDICATOR */

.dots {
    position: fixed;
    bottom: 4rem;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 1000;
}

.dot {
    padding: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    transition: background-color 0.3s;
}

.dot.active {
    background: white;
}

/* RESPONSIVE MEDIA QUERIES */

@media (max-width: 610px){
    .social{
        width: 72px;
        height: 88px;
        padding: 4px;
        
    }
    .socials{
        height: fit-content;
        display: grid;
        grid-template-columns: repeat(4, 72px);
        justify-content: space-between;
        gap: 4px;
        width: 100%;
        box-sizing: border-box;
    }

    .page{
        flex: none;
        scroll-snap-align: start;
    }

    a{
        width: 100%
    }

    h1{
        font-size: 10px;
    }
    .desktop{
        display: none
    }
    .main{
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
}

@media (max-width: 310px){
    .socials{
        grid-template-columns: repeat(3, 72px);
    }
}

@media (min-width: 611px){
    .socials {
        display: grid;
        grid-auto-flow: column;
        grid-template-rows: repeat(auto-fill, minmax(96px, 1fr));
        gap: 8px;
        height: 100%;
    }

    .main{
        width: fit-content;
    }
    .dots {
        display: none
    }
    .mobile {
        display: none
    }
}

</style>