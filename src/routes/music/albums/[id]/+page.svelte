<script lang="ts">
  /** One album: a header taking its colours from the cover, then the track list. */
  import SongTable from '$lib/components/music/SongTable.svelte';
  import StreamingPopup from '$lib/components/music/StreamingPopup.svelte';
  import { player, type SnippetWithSong } from '$lib/stores/player.svelte';
  import { formatTotal } from '$lib/music-format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let album = $derived(data.album);
  let streamingOpen = $state(false);

  let allSnippets = $derived<SnippetWithSong[]>(
    album.songs.flatMap((song) => song.snippets.map((s) => ({ ...s, song })))
  );

  let isPlayingAlbum = $derived(player.playing && allSnippets.some((s) => s.id === player.currentItem?.id));

  let hasStreaming = $derived(
    !!(album.spotifyUrl || album.appleMusicUrl || album.youtubeUrl || album.tidalUrl || album.soundcloudUrl || album.bandcampUrl)
  );

  let genres = $derived([...new Set(album.songs.flatMap((s) => s.genres))].slice(0, 2));

  let meta = $derived(
    [
      genres.join(', '),
      album.year,
      `${album.songs.length} song${album.songs.length === 1 ? '' : 's'}`,
      formatTotal(album.songs)
    ]
      .filter(Boolean)
      .join(', ')
  );

  function playAlbum() {
    if (allSnippets.length === 0) return;
    if (isPlayingAlbum) player.pause();
    else player.playQueue(allSnippets, true);
  }
</script>

<svelte:head>
  <title>{album.title} — Music — ceza.ro</title>
  <meta name="description" content="{album.title}{album.artist ? ` by ${album.artist}` : ''}: listen to previews and find it on streaming services." />
</svelte:head>

<div class="album">
  <header class="hero" class:has-cover={!!album.thumbnailUrl}>
    {#if album.thumbnailUrl}
      <img class="backdrop" src={album.thumbnailUrl} alt="" aria-hidden="true" />
    {/if}

    <a href="/music/albums" class="back">
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      Albums
    </a>

    <div class="head">
      <span class="cover">
        {#if album.thumbnailUrl}
          <img src={album.thumbnailUrl} alt="{album.title} cover" />
        {:else}
          <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.2" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          </svg>
        {/if}
      </span>

      <div class="info">
        <h1>{album.title}</h1>
        {#if album.artist}<p class="artist">{album.artist}</p>{/if}
        <p class="meta">{meta}</p>

        <div class="btns">
          {#if allSnippets.length > 0}
            <button class="btn primary" onclick={playAlbum}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                {#if isPlayingAlbum}
                  <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                {:else}
                  <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.36.77l8.2-5.1a.9.9 0 0 0 0-1.54l-8.2-5.1A.9.9 0 0 0 4.5 2.9Z" fill="currentColor" />
                {/if}
              </svg>
              {isPlayingAlbum ? 'Pause' : 'Play preview'}
            </button>
          {/if}
          {#if hasStreaming}
            <button class="btn" onclick={() => (streamingOpen = true)}>Listen on…</button>
          {/if}
        </div>
      </div>
    </div>
  </header>

  <section class="tracks">
    {#if album.songs.length}
      <SongTable songs={album.songs} numbered />
    {:else}
      <p class="empty">This album has no songs yet.</p>
    {/if}
  </section>
</div>

<StreamingPopup {album} bind:open={streamingOpen} />

<style>
  .album {
    font-family: 'Lexend', sans-serif;
  }

  /* The cover, blurred huge behind a light veil: the header picks up the
     album's colours while staying light like the rest of the window. */
  .hero {
    position: relative;
    padding: 18px 28px 30px;
    overflow: hidden;
    isolation: isolate;
    background: linear-gradient(180deg, rgba(229, 32, 62, 0.12), rgba(229, 32, 62, 0));
  }

  .hero.has-cover {
    background: none;
  }

  .backdrop {
    position: absolute;
    inset: -40% -10%;
    z-index: -2;
    width: 120%;
    height: 180%;
    object-fit: cover;
    filter: blur(70px) saturate(170%);
    opacity: 0.55;
  }

  .hero.has-cover::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.2), rgba(250, 250, 252, 0.85) 92%);
  }

  .back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 20px;
    font-size: 13.5px;
    color: #c4142f;
    text-decoration: none;
  }

  .back:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .head {
    display: flex;
    align-items: flex-end;
    gap: 28px;
  }

  .cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 220px;
    height: 220px;
    overflow: hidden;
    border-radius: 16px;
    background: linear-gradient(160deg, #ff6b81, #c2142f);
    color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 0 0 1px rgba(18, 21, 28, 0.06), 0 22px 48px rgba(18, 21, 28, 0.24);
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
    padding-bottom: 4px;
  }

  h1 {
    font-family: var(--ui-heading);
    font-size: 40px;
    font-weight: 650;
    line-height: 1.05;
    letter-spacing: -0.03em;
    color: var(--ui-ink);
    text-wrap: balance;
  }

  .artist {
    margin-top: 6px;
    font-size: 19px;
    color: #d01a36;
  }

  .meta {
    margin-top: 4px;
    font-size: 13px;
    color: var(--ui-muted);
  }

  .btns {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 20px;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 38px;
    padding: 0 18px;
    border: 0;
    border-radius: 999px;
    background: rgba(18, 21, 28, 0.07);
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 500;
    color: var(--ui-ink);
    cursor: pointer;
    transition: background 120ms ease, transform 120ms ease;
  }

  .btn:hover {
    background: rgba(18, 21, 28, 0.11);
  }

  .btn:active {
    transform: scale(0.97);
  }

  .btn.primary {
    background: #e5203e;
    color: #fff;
  }

  .btn.primary:hover {
    background: #cc1733;
  }

  .tracks {
    padding: 4px 18px 36px;
  }

  .empty {
    padding: 0 10px;
    font-size: 14px;
    color: var(--ui-faint);
  }

  @media (max-width: 768px) {
    .hero {
      padding: 12px 16px 22px;
    }

    .head {
      flex-direction: column;
      align-items: center;
      gap: 18px;
      text-align: center;
    }

    .cover {
      width: 200px;
      height: 200px;
    }

    .info {
      align-items: center;
    }

    h1 {
      font-size: 28px;
    }

    .btns {
      justify-content: center;
    }

    .tracks {
      padding: 0 10px 24px;
    }
  }
</style>
