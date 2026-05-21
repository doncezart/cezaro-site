<script lang="ts">
  import type { MusicAlbum } from '$lib/server/db/schema';

  let { album, open = $bindable(false) }: { album: MusicAlbum; open: boolean } = $props();

  type Platform = { key: keyof MusicAlbum; label: string; icon: string };
  const PLATFORMS: Platform[] = [
    { key: 'spotifyUrl',     label: 'Spotify',      icon: '🎵' },
    { key: 'appleMusicUrl',  label: 'Apple Music',  icon: '🍎' },
    { key: 'youtubeUrl',     label: 'YouTube Music', icon: '▶️' },
    { key: 'tidalUrl',       label: 'Tidal',        icon: '🌊' },
    { key: 'soundcloudUrl',  label: 'SoundCloud',   icon: '☁️' },
    { key: 'bandcampUrl',    label: 'Bandcamp',     icon: '🎸' },
  ];
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="overlay" onclick={() => (open = false)}>
    <div class="popup" onclick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Listen on streaming platforms">
      <div class="popup-header">
        <span class="popup-title">Listen to "{album.title}"</span>
        <button class="popup-close" onclick={() => (open = false)} aria-label="Close">✕</button>
      </div>
      <ul class="platform-list">
        {#each PLATFORMS as p (p.key)}
          {@const url = album[p.key] as string | null}
          <li class="platform-row">
            <span class="platform-icon">{p.icon}</span>
            <span class="platform-name">{p.label}</span>
            {#if url}
              <a href={url} target="_blank" rel="noopener noreferrer" class="platform-link">Open ↗</a>
            {:else}
              <span class="platform-missing">Not available</span>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed; inset: 0; z-index: 1000;
    background: rgba(0,0,0,0.35);
    display: flex; align-items: center; justify-content: center;
    backdrop-filter: blur(4px);
  }
  .popup {
    background: white;
    border-radius: 14px;
    padding: 20px;
    min-width: 300px;
    max-width: 380px;
    width: 90%;
    box-shadow: 0 20px 60px rgba(0,0,0,0.2);
  }
  .popup-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 16px;
  }
  .popup-title { font-family:'Lexend',sans-serif; font-size:14px; font-weight:500; color:#1a1a1a; }
  .popup-close { background:none; border:none; cursor:pointer; font-size:16px; color:rgba(0,0,0,0.4); padding:2px; }
  .popup-close:hover { color:#1a1a1a; }
  .platform-list { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:4px; }
  .platform-row {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(0,0,0,0.02);
  }
  .platform-icon { font-size:18px; flex-shrink:0; }
  .platform-name { font-family:'Lexend',sans-serif; font-size:13px; color:#1a1a1a; flex:1; }
  .platform-link {
    font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.5);
    text-decoration:none; padding:3px 8px;
    background:rgba(0,0,0,0.05); border-radius:6px;
    transition: background 100ms;
  }
  .platform-link:hover { background:rgba(0,0,0,0.1); color:#1a1a1a; }
  .platform-missing { font-family:'Lexend',sans-serif; font-size:12px; color:rgba(0,0,0,0.3); font-style:italic; }
</style>
