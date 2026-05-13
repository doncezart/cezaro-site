<script>
    
    import '../buttons.css'
    import '../app.css'
    import '../clash-display.css'
    import NavBar from '$lib/components/NavBar.svelte'
    /**
     * @typedef {Object} Props
     * @property {import('svelte').Snippet} [children]
     */

    /** @type {Props} */
    let { children } = $props();
</script>

<svelte:head>
    <!--<script defer src="https://analytics.ceza.ro/script.js" data-website-id="24c5bd27-2823-44b9-bc99-5037564d8cce"></script>-->
    <meta name="title" content="www.ceza.ro">
    <meta name="description" content="Cezar Gabriel's personal site - links, socials, articles and more!">
    <meta name="keywords" content="cezar, romania">
    <meta name="robots" content="index, follow">
    <!--<meta http-equiv="Content-Type" content="text/html; charset=utf-8">-->
    <meta name="language" content="English">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com">
    <link href="https://fonts.googleapis.com/css2?family=Lexend:wght@100..900&family=Montserrat:ital,wght@0,100..900;1,100..900&family=Roboto:ital,wght@0,100;0,300;0,400;0,500;0,700;0,900;1,100;1,300;1,400;1,500;1,700;1,900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@300..800&display=swap" rel="stylesheet">
</svelte:head>

<div class="slot">{@render children?.()}</div>
<nav><NavBar /></nav>

<style>
    .slot{
        margin-left: auto;
        margin-right: auto;
    }
</style>