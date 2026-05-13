<script lang="ts">
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import type { DesktopIcon } from '$lib/types/desktop';
  import GridFolderOverlay from './GridFolderOverlay.svelte';
  import ListFolderOverlay from './ListFolderOverlay.svelte';

  let { icon }: { icon: DesktopIcon } = $props();

  function openFolder() {
    pushState('', { openFolder: icon.id });
  }

  function closeFolder() {
    history.back();
  }

  const isOpen = $derived(page.state.openFolder === icon.id);

  // List-folder with exactly 1 child → direct external link
  const singleTarget = $derived(
    icon.type === 'list-folder' && icon.children.length === 1
      ? icon.children[0].url
      : null
  );

  const childCount = $derived(
    icon.type === 'list-folder' ? icon.children.length : 0
  );

  function splitLabel(text: string): string {
    if (text.length <= 10) return text;
    const words = text.split(' ');
    if (words.length >= 2) {
      let best = 0;
      let bestDiff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const diff = Math.abs(
          words.slice(0, i).join(' ').length - words.slice(i).join(' ').length
        );
        if (diff < bestDiff) { bestDiff = diff; best = i; }
      }
      return words.slice(0, best).join(' ') + '\n' + words.slice(best).join(' ');
    }
    const sep = text.lastIndexOf('_', Math.floor(text.length / 2) + 2);
    if (sep > 0) return text.slice(0, sep + 1) + '\n' + text.slice(sep + 1);
    const mid = Math.ceil(text.length / 2);
    return text.slice(0, mid) + '\n' + text.slice(mid);
  }
</script>

<!-- Simple icon (internal nav) -->
{#if icon.type === 'simple' && !icon.external}
  <a href={icon.target} class="cell" aria-label={icon.label}>
    <div class="icon-wrap">
      <img src={icon.icon} alt="" class="icon-img" />
    </div>
    <span class="label">{splitLabel(icon.label)}</span>
  </a>

<!-- Simple icon (external link) -->
{:else if icon.type === 'simple' && icon.external}
  <a href={icon.target} class="cell" target="_blank" rel="noopener noreferrer" aria-label={icon.label}>
    <div class="icon-wrap">
      <img src={icon.icon} alt="" class="icon-img" />
      <svg class="ext-badge" viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="10" height="10" rx="2" fill="rgba(0,0,0,0.65)"/>
        <path d="M2.5 7.5 L7 3 M4.5 3 H7 V5.5" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    </div>
    <span class="label">{splitLabel(icon.label)}</span>
  </a>

<!-- Grid folder -->
{:else if icon.type === 'grid-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label}" aria-expanded={isOpen}>
    <div class="icon-wrap">
      <img src={icon.icon} alt="" class="icon-img" />
    </div>
    <span class="label">{splitLabel(icon.label)}</span>
  </button>
  {#if isOpen}
    <GridFolderOverlay id={icon.id} label={icon.label} children={icon.children} onclose={closeFolder} />
  {/if}

<!-- List folder — single child → direct external link -->
{:else if icon.type === 'list-folder' && singleTarget}
  <a href={singleTarget} class="cell" target="_blank" rel="noopener noreferrer" aria-label={icon.label}>
    <div class="icon-wrap">
      <img src={icon.icon} alt="" class="icon-img" />
      <svg class="ext-badge" viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="10" height="10" rx="2" fill="rgba(0,0,0,0.65)"/>
        <path d="M2.5 7.5 L7 3 M4.5 3 H7 V5.5" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    </div>
    <span class="label">{splitLabel(icon.label)}</span>
  </a>

<!-- List folder — multiple children → count badge, overlay -->
{:else if icon.type === 'list-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label}" aria-expanded={isOpen}>
    <div class="icon-wrap">
      <img src={icon.icon} alt="" class="icon-img" />
      <span class="count-badge" aria-hidden="true">{childCount}</span>
    </div>
    <span class="label">{splitLabel(icon.label)}</span>
  </button>
  {#if isOpen}
    <ListFolderOverlay id={icon.id} label={icon.label} children={icon.children} onclose={closeFolder} />
  {/if}
{/if}

<style>
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    width: 72px;
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: transform 180ms var(--ease-spring);
    -webkit-tap-highlight-color: transparent;
    padding: 0;
  }

  .cell:hover { transform: scale(1.1); }
  .cell:active { transform: scale(0.92); transition-duration: 80ms; }

  .icon-wrap {
    position: relative;
    width: 58px;
    height: 58px;
    flex-shrink: 0;
  }

  .icon-img {
    width: 58px;
    height: 58px;
    display: block;
    object-fit: contain;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
  }

  .ext-badge {
    position: absolute;
    bottom: -2px;
    right: -2px;
    width: 14px;
    height: 14px;
    pointer-events: none;
  }

  .count-badge {
    position: absolute;
    top: -4px;
    right: -6px;
    background: #ff3b30;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 9px;
    font-weight: 700;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
    pointer-events: none;
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 10.5px;
    font-weight: 400;
    color: white;
    text-align: center;
    white-space: pre-line;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 1), 0 0 8px rgba(0, 0, 0, 0.6);
    line-height: 1.35;
    height: calc(10.5px * 1.35 * 2);
    overflow: hidden;
    width: 72px;
  }
</style>
