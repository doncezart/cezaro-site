<script lang="ts">
  /**
   * The white "My websites & projects" card at the top of the desktop. It
   * opens a menu with a card for each site, so the desktop stays the same
   * size however many sites there are.
   */
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import type { Website } from '$lib/types/desktop';
  import DesktopSheet from './DesktopSheet.svelte';
  import WebsiteCard from './WebsiteCard.svelte';

  let { websites }: { websites: Website[] } = $props();

  const MENU_ID = 'websites';
  const isOpen = $derived(page.state.openFolder === MENU_ID);

  function open() {
    pushState('', { openFolder: MENU_ID });
  }

  function close() {
    history.back();
  }
</script>

<button class="widget" onclick={open} aria-haspopup="dialog" aria-expanded={isOpen}>
  <span class="text">
    <span class="title">My websites &amp; projects</span>
    <span class="subtitle">Things I work on, outside of this website</span>
  </span>
  <svg class="caret" viewBox="0 0 256 256" width="18" height="18" aria-hidden="true">
    <path
      d="M216.49 104.49l-80 80a12 12 0 0 1-17 0l-80-80a12 12 0 0 1 17-17L128 159l71.51-71.52a12 12 0 0 1 17 17Z"
      fill="currentColor"
    />
  </svg>
</button>

{#if isOpen}
  <DesktopSheet title="My websites & projects" width={924} onclose={close}>
    <div class="sites">
      {#each websites as site (site.id)}
        <WebsiteCard {site} />
      {/each}
    </div>
  </DesktopSheet>
{/if}

<style>
  .widget {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    /* The card sizes itself here rather than from the desktop's layout: a
       rule there would tie on specificity with this one, and whichever
       stylesheet loaded last would win, so it flashed full width. */
    width: 100%;
    max-width: 432px;
    min-height: 84px;
    padding: 14px 22px 14px 20px;
    border: 0;
    border-radius: 24px;
    background: linear-gradient(180deg, #ffffff, #f0f3f8);
    color: #0d121d;
    text-align: left;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    transition: transform 180ms var(--ease-out), box-shadow 180ms ease;
  }

  @media (hover: hover) {
    .widget:hover {
      transform: translateY(-1px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.34);
    }
  }

  .widget:active {
    transform: scale(0.985);
  }

  .widget:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 3px;
    border-radius: 24px;
  }

  .text {
    min-width: 0;
  }

  .title {
    display: block;
    font-family: 'Funnel Display', sans-serif;
    font-weight: 600;
    font-size: 21px;
    line-height: 24px;
    letter-spacing: -0.02em;
  }

  .subtitle {
    display: block;
    margin-top: 5px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    line-height: 17px;
    color: #465063;
  }

  .caret {
    flex: none;
  }

  .sites {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding: 0 4px 4px;
  }

  @media (max-width: 760px) {
    .sites {
      grid-template-columns: minmax(0, 1fr);
      padding: 0;
    }
  }

  @media (max-width: 640px) {
    .widget {
      gap: 8px;
      padding: 14px 16px 14px 20px;
    }
  }
</style>
