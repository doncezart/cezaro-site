<script lang="ts">
  /**
   * The big banner at the top of Music: the newest album (or, with no albums,
   * the newest song). Its cover, blown up and blurred, becomes the backdrop,
   * so the banner takes on the colours of the release.
   */
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import StreamingPopup from '$lib/components/music/StreamingPopup.svelte';
  import type { AlbumWithSongs, SongWithSnippets } from '$lib/server/music-queries';
  import { formatTotal } from '$lib/music-format';

  let { album, song }: { album: AlbumWithSongs | null; song: SongWithSnippets | null } = $props();

  let streamingOpen = $state(false);

  let title = $derived(album?.title ?? song?.title ?? '');
  let artist = $derived(album?.artist ?? song?.artist ?? '');
  let cover = $derived(album?.thumbnailUrl ?? song?.thumbnailUrl ?? null);
  let year = $derived(album?.year ?? song?.year ?? null);
  let href = $derived(album ? `/music/albums/${album.id}` : null);

  let snippets = $derived<SnippetWithSong[]>(
    album
      ? album.songs.flatMap((s) => s.snippets.map((sn) => ({ ...sn, song: s })))
      : song
        ? song.snippets.map((sn) => ({ ...sn, song }))
        : []
  );

  let isPlaying = $derived(player.playing && snippets.some((s) => s.id === player.currentItem?.id));

  function play() {
    if (isPlaying) player.pause();
    else if (album) player.playQueue(snippets, true);
    else if (snippets[0]) player.play(snippets[0]);
  }

  let meta = $derived(
    album
      ? [year, `${album.songs.length} song${album.songs.length === 1 ? '' : 's'}`, formatTotal(album.songs)]
          .filter(Boolean)
          .join(', ')
      : [year, song?.genres[0]].filter(Boolean).join(', ')
  );
</script>

<section class="featured" class:has-cover={!!cover}>
  {#if cover}
    <img class="backdrop" src={cover} alt="" aria-hidden="true" />
  {/if}
  <span class="shade" aria-hidden="true"></span>

  <svelte:element this={href ? 'a' : 'span'} class="cover" {href} aria-label={href ? `Open ${title}` : undefined}>
    {#if cover}
      <img src={cover} alt="" />
    {:else}
      <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.2" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    {/if}
  </svelte:element>

  <div class="info">
    <span class="kicker">{album ? 'Latest album' : 'Latest song'}</span>
    {#if href}
      <a class="title" {href}>{title}</a>
    {:else}
      <span class="title">{title}</span>
    {/if}
    {#if artist}<span class="artist">{artist}</span>{/if}
    {#if meta}<span class="meta">{meta}</span>{/if}

    <div class="actions">
      {#if snippets.length > 0}
        <button class="btn primary" onclick={play}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            {#if isPlaying}
              <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
            {:else}
              <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
            {/if}
          </svg>
          {isPlaying ? 'Pause' : 'Play preview'}
        </button>
      {/if}
      {#if album}
        <button class="btn" onclick={() => (streamingOpen = true)}>Listen on…</button>
      {:else if song?.externalUrl}
        <a class="btn" href={song.externalUrl} target="_blank" rel="noopener noreferrer">Full song</a>
      {/if}
    </div>
  </div>
</section>

{#if album}
  <StreamingPopup {album} bind:open={streamingOpen} />
{/if}

<style>
  .featured {
    position: relative;
    display: flex;
    align-items: center;
    gap: 30px;
    min-height: 268px;
    padding: 30px;
    overflow: hidden;
    isolation: isolate;
    border-radius: 24px;
    /* Without a cover: the Music red, deepened. */
    background:
      radial-gradient(120% 140% at 0% 0%, #ff5a73 0%, rgba(255, 90, 115, 0) 55%),
      radial-gradient(120% 160% at 100% 100%, #5d0a1c 0%, rgba(93, 10, 28, 0) 60%),
      #c2142f;
    color: #fff;
    box-shadow: 0 18px 50px rgba(120, 10, 30, 0.25);
  }

  .has-cover {
    background: #1a1d24;
    box-shadow: 0 18px 50px rgba(18, 21, 28, 0.25);
  }

  .backdrop {
    position: absolute;
    inset: -30%;
    z-index: -2;
    width: 160%;
    height: 160%;
    object-fit: cover;
    filter: blur(60px) saturate(160%);
    transform: scale(1.1);
  }

  .shade {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.1) 60%, rgba(0, 0, 0, 0.25));
  }

  .cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 208px;
    height: 208px;
    overflow: hidden;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.14);
    color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 20px 44px rgba(0, 0, 0, 0.35);
    transition: transform 240ms var(--ease-out);
  }

  a.cover:hover {
    transform: scale(1.02);
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-family: 'Lexend', sans-serif;
  }

  .kicker {
    margin-bottom: 8px;
    font-size: 13px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.75);
  }

  .title {
    font-family: var(--ui-heading);
    font-size: 44px;
    font-weight: 650;
    line-height: 1.02;
    letter-spacing: -0.03em;
    color: #fff;
    text-decoration: none;
    text-wrap: balance;
  }

  a.title:hover {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }

  .artist {
    margin-top: 8px;
    font-size: 17px;
    color: rgba(255, 255, 255, 0.92);
  }

  .meta {
    margin-top: 3px;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.65);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 20px;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 18px;
    border: 0;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 500;
    color: #fff;
    text-decoration: none;
    cursor: pointer;
    transition: background 120ms ease, transform 120ms ease;
  }

  .btn:hover {
    background: rgba(255, 255, 255, 0.28);
  }

  .btn:active {
    transform: scale(0.97);
  }

  .btn.primary {
    background: #fff;
    color: #12151c;
  }

  .btn.primary:hover {
    background: rgba(255, 255, 255, 0.88);
  }

  @media (max-width: 768px) {
    .featured {
      flex-direction: column;
      align-items: flex-start;
      gap: 18px;
      min-height: 0;
      padding: 20px;
    }

    .cover {
      width: 132px;
      height: 132px;
    }

    .title {
      font-size: 32px;
    }
  }
</style>
