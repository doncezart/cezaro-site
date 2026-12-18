<script lang="ts">
  import type { MusicAlbum } from '$lib/server/db/schema';
  import { portal } from '$lib/actions/portal';

  let { album, open = $bindable(false) }: { album: MusicAlbum; open: boolean } = $props();

  type Platform = { key: keyof MusicAlbum; label: string; color: string };
  const PLATFORMS: Platform[] = [
    { key: 'spotifyUrl', label: 'Spotify', color: '#1db954' },
    { key: 'appleMusicUrl', label: 'Apple Music', color: '#fa2d48' },
    { key: 'youtubeUrl', label: 'YouTube Music', color: '#ff0033' },
    { key: 'tidalUrl', label: 'Tidal', color: '#12151c' },
    { key: 'soundcloudUrl', label: 'SoundCloud', color: '#ff5500' },
    { key: 'bandcampUrl', label: 'Bandcamp', color: '#1da0c3' }
  ];

  // Only the platforms this album is actually on.
  let available = $derived(
    PLATFORMS.map((p) => ({ ...p, url: album[p.key] as string | null })).filter((p) => !!p.url)
  );

  function onKey(e: KeyboardEvent) {
    if (open && e.key === 'Escape') open = false;
  }
</script>

<svelte:window onkeydown={onKey} />

{#if open}
  <!-- Moved to <body> and frosted like the desktop's menus. Escape closes it (see svelte:window). -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="overlay" use:portal onclick={() => (open = false)}>
    <div class="popup" onclick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Listen to {album.title}" tabindex="-1">
      <div class="popup-header">
        <span class="popup-title">Listen to {album.title}</span>
        <button class="popup-close" onclick={() => (open = false)} aria-label="Close">
          <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
        </button>
      </div>
      {#if available.length === 0}
        <p class="none">This album isn't on any streaming service yet.</p>
      {:else}
        <ul class="platform-list">
          {#each available as p (p.key)}
            <li>
              <a href={p.url} target="_blank" rel="noopener noreferrer" class="platform">
                <span class="dot" style="background: {p.color}" aria-hidden="true"></span>
                <span class="name">{p.label}</span>
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                  <path d="M5 11 11 5M6.5 5H11v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: var(--z-sheet);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(6, 9, 16, 0.45);
    backdrop-filter: blur(16px) saturate(130%);
    -webkit-backdrop-filter: blur(16px) saturate(130%);
    animation: fade 180ms ease-out both;
  }

  .popup {
    width: min(360px, 100%);
    padding: 18px 14px 14px;
    border-radius: 22px;
    background: #f7f8fa;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 30px 80px rgba(0, 0, 0, 0.45);
    font-family: 'Lexend', sans-serif;
    animation: pop 260ms var(--ease-out) both;
  }

  @keyframes fade {
    from { opacity: 0; }
  }

  @keyframes pop {
    from { opacity: 0; transform: scale(0.95) translateY(8px); }
  }

  .popup-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 4px 14px 6px;
  }

  .popup-title {
    font-family: var(--ui-heading);
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ui-ink);
  }

  .popup-close {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ui-fill-hover);
    color: var(--ui-ink);
    cursor: pointer;
  }

  .platform-list {
    overflow: hidden;
    margin: 0;
    padding: 0;
    border-radius: 14px;
    background: var(--ui-card);
    box-shadow: var(--ui-card-shadow);
    list-style: none;
  }

  li + li {
    border-top: 1px solid var(--ui-line);
  }

  .platform {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 48px;
    padding: 0 14px;
    color: var(--ui-ink);
    text-decoration: none;
    transition: background 120ms ease;
  }

  .platform:hover {
    background: rgba(18, 21, 28, 0.03);
  }

  .platform svg {
    color: var(--ui-faint);
  }

  .dot {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }

  .name {
    flex: 1;
    font-size: 14px;
  }

  .none {
    margin: 0 6px 6px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--ui-muted);
  }
</style>
