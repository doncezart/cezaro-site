<script lang="ts">
  import { player } from '$lib/stores/player.svelte';
  import SnippetProgressBar from '$lib/components/music/SnippetProgressBar.svelte';

  let song = $derived(player.currentItem?.song ?? null);
  let snippet = $derived(player.currentItem ?? null);
  let snippets = $derived(snippet ? [snippet] : []);
  let fullDuration = $derived(song?.fullDuration ?? 0);
</script>

{#if player.currentItem && song}
  <div class="mini-player">
    <div class="mini-thumb">
      {#if song.thumbnailUrl}
        <img src={song.thumbnailUrl} alt="" aria-hidden="true" class="mini-thumb-img" />
      {:else}
        <span class="mini-thumb-ph" aria-hidden="true">♪</span>
      {/if}
    </div>

    <div class="mini-info">
      <span class="mini-title">{song.title}</span>
      <span class="mini-artist">
        {song.artist}
        {#if snippet?.label}
          <span class="mini-snippet-label">· {snippet.label}</span>
        {/if}
      </span>
    </div>

    <button class="mini-play" onclick={() => player.toggle()} aria-label={player.playing ? 'Pause' : 'Play'}>
      {player.playing ? '⏸' : '▶'}
    </button>

    <div class="mini-bar-wrap">
      <SnippetProgressBar
        {snippets}
        {fullDuration}
      />
    </div>

    {#if song.externalUrl}
      <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" class="mini-ext" aria-label="Open externally">↗</a>
    {/if}
  </div>
{/if}

<style>
  .mini-player {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 12px;
    background: rgba(255,255,255,0.88);
    backdrop-filter: blur(8px);
    border-top: 1px solid rgba(0,0,0,0.08);
    flex-shrink: 0;
  }
  .mini-thumb {
    width:36px; height:36px; border-radius:6px; overflow:hidden;
    flex-shrink:0; background:rgba(0,0,0,0.06);
    display:flex; align-items:center; justify-content:center;
  }
  .mini-thumb-img { width:100%; height:100%; object-fit:cover; }
  .mini-thumb-ph { font-size:16px; color:rgba(0,0,0,0.25); }
  .mini-info { display:flex; flex-direction:column; min-width:0; flex:0 0 140px; }
  .mini-title { font-family:'Lexend',sans-serif; font-size:12px; font-weight:500; color:#1a1a1a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .mini-artist { font-family:'Lexend',sans-serif; font-size:11px; color:rgba(0,0,0,0.45); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .mini-snippet-label { color:rgba(0,0,0,0.3); }
  .mini-play { background:none; border:none; cursor:pointer; font-size:18px; color:#1a1a1a; flex-shrink:0; padding:4px; line-height:1; }
  .mini-bar-wrap { flex:1; min-width:0; }
  .mini-ext { font-family:'Lexend',sans-serif; font-size:13px; color:rgba(0,0,0,0.4); text-decoration:none; flex-shrink:0; padding:4px; }
  .mini-ext:hover { color:rgba(0,0,0,0.7); }
</style>
