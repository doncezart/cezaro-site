<script lang="ts">
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import type { SongWithSnippets } from '$lib/server/music-queries';

  let { song }: { song: SongWithSnippets } = $props();

  let isCurrentSong = $derived(player.currentItem?.songId === song.id);
  let isPlaying = $derived(isCurrentSong && player.playing);

  function snippetItem(snippetIndex: number): SnippetWithSong {
    return { ...song.snippets[snippetIndex], song };
  }

  function handleSnippetPlay(i: number): void {
    const item = snippetItem(i);
    if (player.currentItem?.id === song.snippets[i].id) {
      player.toggle();
    } else {
      player.play(item);
    }
  }

  function isSnippetPlaying(i: number): boolean {
    return player.currentItem?.id === song.snippets[i]?.id && player.playing;
  }
</script>

<div class="song-card" class:song-card--active={isCurrentSong}>
  <div class="song-thumb">
    {#if song.thumbnailUrl}
      <img
        src={song.thumbnailUrl}
        alt="{song.title} cover"
        class="thumb-img"
        style={song.blurDataUrl ? `background-image:url('${song.blurDataUrl}');background-size:cover` : ''}
      />
    {:else}
      <div class="thumb-placeholder" aria-hidden="true">♪</div>
    {/if}
  </div>

  <div class="song-info">
    <div class="song-title">{song.title}</div>
    <div class="song-artist">{song.artist}</div>
    {#if song.year}
      <div class="song-year">{song.year}</div>
    {/if}
    {#if song.moods.length > 0}
      <div class="chips">
        {#each song.moods.slice(0, 3) as mood (mood)}
          <span class="chip chip--mood">{mood}</span>
        {/each}
      </div>
    {/if}
    {#if song.genres.length > 0}
      <div class="chips">
        {#each song.genres.slice(0, 2) as genre (genre)}
          <span class="chip chip--genre">{genre}</span>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Snippet buttons -->
  {#if song.snippets.length > 0}
    <div class="snippet-btns">
      {#each song.snippets as snippet, i (snippet.id)}
        <button
          class="snippet-btn"
          class:snippet-btn--playing={isSnippetPlaying(i)}
          onclick={() => handleSnippetPlay(i)}
          aria-label="{isSnippetPlaying(i) ? 'Pause' : 'Play'} snippet {i + 1}{snippet.label ? ': ' + snippet.label : ''}"
        >
          {isSnippetPlaying(i) ? '⏸' : '▶'}
          {#if snippet.label}
            <span class="snippet-label">{snippet.label}</span>
          {:else}
            <span class="snippet-label">{snippet.startSec}s – {snippet.endSec}s</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}

  {#if song.externalUrl}
    <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" class="listen-link">
      Listen ↗
    </a>
  {/if}
</div>

<style>
  .song-card {
    display: flex;
    flex-direction: column;
    background: rgba(255,255,255,0.7);
    border: 1px solid rgba(0,0,0,0.07);
    border-radius: 12px;
    overflow: hidden;
    transition: transform 120ms ease, box-shadow 120ms ease;
  }
  .song-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
  .song-card--active { border-color: rgba(0,0,0,0.2); }

  .song-thumb {
    position: relative;
    aspect-ratio: 1;
    background: rgba(0,0,0,0.06);
    overflow: hidden;
  }
  .thumb-img { width:100%; height:100%; object-fit:cover; display:block; }
  .thumb-placeholder {
    width:100%; height:100%;
    display:flex; align-items:center; justify-content:center;
    font-size:32px; color:rgba(0,0,0,0.2);
  }

  .song-info { padding: 10px 12px 6px; display:flex; flex-direction:column; gap:3px; }
  .song-title { font-family:'Lexend',sans-serif; font-size:13px; font-weight:500; color:#1a1a1a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .song-artist { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5); }
  .song-year { font-family:'Lexend',sans-serif; font-size:11px; color:rgba(0,0,0,0.35); }

  .chips { display:flex; flex-wrap:wrap; gap:4px; margin-top:2px; }
  .chip { font-family:'Lexend',sans-serif; font-size:10px; padding:1px 6px; border-radius:100px; }
  .chip--mood { background:rgba(99,102,241,0.08); color:rgba(99,102,241,0.8); }
  .chip--genre { background:rgba(0,0,0,0.05); color:rgba(0,0,0,0.45); }

  .snippet-btns {
    padding: 0 10px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .snippet-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    background: rgba(0,0,0,0.04);
    border: 1px solid rgba(0,0,0,0.08);
    border-radius: 6px;
    cursor: pointer;
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    color: rgba(0,0,0,0.6);
    transition: background 100ms;
    text-align: left;
  }
  .snippet-btn:hover { background: rgba(0,0,0,0.08); }
  .snippet-btn--playing { background: #1a1a1a; color: white; border-color: #1a1a1a; }
  .snippet-label { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .listen-link {
    display:block; padding:6px 12px;
    font-family:'Lexend',sans-serif; font-size:11px;
    color:rgba(0,0,0,0.4); text-decoration:none;
    border-top:1px solid rgba(0,0,0,0.06);
  }
  .listen-link:hover { color:rgba(0,0,0,0.7); }
</style>
