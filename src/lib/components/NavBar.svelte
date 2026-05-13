<script>
// @ts-nocheck
    import { onMount } from 'svelte';

    let currentDateTime = new Date();
	
		onMount(() => {
			const interval = setInterval(() => {
				currentDateTime = new Date();
			}, 1000);

			return () => {
				clearInterval(interval);
			};
		});
    function getMonth(c) {
        let monthsList = [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December"
        ];
        return monthsList[c.getMonth()];
    }
    function getDate(c) {return c.getDate();}
    function getHour(c) {return c.getHours() % 12 || 12;}
    function getYear(c) {return c.getFullYear()}
    function getMinute(c) {return c.getMinutes() < 10 ? "0" + c.getMinutes() : c.getMinutes();}
    function getMeridiem(c) {return c.getHours() < 12 ? "AM" : "PM";}

    let debug = false;

    function toggleDebug() {
        debug = !debug;
        if (debug) {
            document.querySelectorAll('*').forEach(el => {
                el.style.setProperty('--debug-color', 
                    '#' + Math.floor(Math.random()*16777215).toString(16));
            });
        } else {
            document.querySelectorAll('*').forEach(el => {
                el.style.removeProperty('--debug-color');
            });
        }
    }
</script>

<div class="container glass">
    <div class="left">
        <h3>Ținiu</h3>
        <h3>Cezar Gabriel</h3>
    </div>
    <div class="grid">
        <a href="/" class="app">
            <img src="/icons/home.svg" alt="Home">
        </a>
        <a href="/notes" class="app">
            <img src="/icons/notes.svg" alt="Notes">
        </a>
        <a href="/" class="app">
            <img src="/icons/tools.svg" alt="Tools">
        </a>
        <a href="/" class="app">
            <img src="/icons/music.svg" alt="Music Playlists">
        </a>
        <a href="/" class="app">
            <img src="/icons/profile.svg" alt="Information">
        </a>
        <button class="debug" on:click={toggleDebug}>
            <img src="/icons/bug.svg" alt="Debug Mode">
        </button>
    </div>
    <div class="right">
        <h3>{getHour(currentDateTime)}:{getMinute(currentDateTime)} {getMeridiem(currentDateTime)}</h3>
        <h3>{getDate(currentDateTime)} {getMonth(currentDateTime).substr(0, 3)} {getYear(currentDateTime)}</h3>
    </div>
</div>

<style>
    :global(*[style*="--debug-color"]) {
        box-shadow: inset 0 0 0 2px var(--debug-color) !important;
    }
    .debug{
        background: none;
        border: 0;
        padding: 0;
        height: 48px;
    }
    .right, .left{
        display: flex;
        justify-content: center;
        flex-direction: column;
        white-space: nowrap;
        margin: 0 16px 0 16px
    }
    .right{
        text-align: right;
    }
    .left{
        text-align: left;
    }
    h3 {
        font-size: 12px;
        color: white;
        font-weight: 300;
        font-family: Lexend;
    }
    .container{
        position: fixed;
        bottom: 0;
        margin: 0.5rem;
        width: calc(100% - 16px);
        display: grid;
        grid-template-columns: 150px 1fr 150px;
        border-radius: 1rem;
        z-index: 1000;
    }
    .grid{
        flex: 1;
        width: 100%;
        display: flex;
        justify-content: center;
    }
    .app{
        height: 48px;
        width: auto;
        transition: background-color 0.3s ease;
    }
    .app:hover, .debug:hover{
        background: rgba(0, 0, 0, 0.5);
        cursor: pointer;
    }
    img{
        width: 24px;
        margin: 12px;        
    }

    a{
        text-decoration: none;
        color: inherit;
    }

    @media(max-width:610px){
        .right, .left, .debug{
            display: none;
        }
        .grid{
            display: grid;
            grid-template-columns: repeat(5, 1fr);
        }
        .container{
            display: flex;
        }
        a{
            text-align: center;
        }
    }
</style>