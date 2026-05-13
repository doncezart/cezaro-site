<script>
    import list from '$lib/socials.json'
</script>

<a href='/'><h3>Home</h3></a>
<a href='/notes'><h3>Notes</h3></a>
<a href='/tools'><h3>Tools</h3></a>
<a href='/music'><h3>Playlists</h3></a>
<br>
{#each list as data}
    <a href={data.url}><h3>{data.url}</h3></a>
{/each}

<style>
    h3 {
        
        font-family: initial;
        color: initial;
        margin: 0;
        padding: 0;
        font-size: initial;
        font-weight: initial;
        line-height: initial;
        
    }
    a:hover{
        cursor: pointer;
    }
</style>