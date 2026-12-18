<script lang="ts">
  import { player } from '$lib/stores/player.svelte';
  import SnippetProgressBar from '$lib/components/music/SnippetProgressBar.svelte';

  let song = $derived(player.currentItem?.song ?? null);
  let snippet = $derived(player.currentItem ?? null);
  let snippets = $derived(snippet ? [snippet] : []);
  let fullDuration = $derived(song?.fullDuration ?? 0);

  let audioEl = $state<HTMLAudioElement | null>(null);

  $effect(() => {
    if (audioEl) player.register(audioEl);
  });
</script>

<!-- Hidden persistent audio element — always mounted so the player can register it -->
<!-- svelte-ignore a11y_media_has_caption -->
<audio bind:this={audioEl} style="display:none" aria-hidden="true"></audio>

{#if player.currentItem && song}
  <!-- Now playing: a frosted bar floating over the bottom of the list. -->
  <div class="mini-player">
    <span class="cover">
      {#if song.thumbnailUrl}
        <img src={song.thumbnailUrl} alt="" aria-hidden="true" />
      {:else}
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M8 14.5V5.2l7-1.7v9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
          <circle cx="6.2" cy="14.6" r="1.9" fill="currentColor" /><circle cx="13.2" cy="12.9" r="1.9" fill="currentColor" />
        </svg>
      {/if}
    </span>

    <span class="info">
      <span class="title">{song.title}</span>
      <span class="artist">{song.artist}{snippet?.label ? `, ${snippet.label}` : ''}</span>
    </span>

    <button class="play" onclick={() => player.toggle()} aria-label={player.playing ? 'Pause' : 'Play'}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        {#if player.playing}
          <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
          <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
        {:else}
          <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
        {/if}
      </svg>
    </button>

    <span class="bar">
      <SnippetProgressBar {snippets} {fullDuration} />
    </span>

    {#if song.externalUrl}
      <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" class="ext" aria-label="Listen to the full song">
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </a>
    {/if}
  </div>
{/if}

<style>
  .mini-player {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
    margin: 0 16px 16px;
    padding: 8px 12px 8px 8px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.78);
    backdrop-filter: blur(24px) saturate(160%);
    -webkit-backdrop-filter: blur(24px) saturate(160%);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.07), 0 12px 32px rgba(18, 21, 28, 0.14);
    font-family: 'Lexend', sans-serif;
    animation: rise 260ms var(--ease-out) both;
  }

  @keyframes rise {
    from { opacity: 0; transform: translateY(10px); }
  }

  .cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    overflow: hidden;
    border-radius: 9px;
    background: linear-gradient(160deg, #ffe3e7, #ffc9d1);
    color: #e5203e;
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .info {
    display: flex;
    flex-direction: column;
    flex: 0 1 180px;
    min-width: 0;
  }

  .title,
  .artist {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-size: 13px;
    font-weight: 500;
    color: var(--ui-ink);
  }

  .artist {
    font-size: 12px;
    color: var(--ui-muted);
  }

  .play {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #e5203e;
    color: #fff;
    cursor: pointer;
  }

  .bar {
    flex: 1;
    min-width: 0;
  }

  .ext {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--ui-muted);
  }

  .ext:hover {
    background: var(--ui-fill);
    color: var(--ui-ink);
  }

  @media (max-width: 768px) {
    .mini-player {
      margin-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 10px);
    }
  }
</style>
