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

  /**
   * Split a label into at most 2 roughly-equal lines.
   * Prefers splitting on word boundaries; if no space, splits at midpoint.
   */
  function splitLabel(text: string): string {
    if (text.length <= 10) return text;
    const words = text.split(' ');
    if (words.length >= 2) {
      // find the split that makes lines most equal in length
      let best = 0;
      let bestDiff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' ').length;
        const b = words.slice(i).join(' ').length;
        const diff = Math.abs(a - b);
        if (diff < bestDiff) { bestDiff = diff; best = i; }
      }
      return words.slice(0, best).join(' ') + '\n' + words.slice(best).join(' ');
    }
    // no spaces — split at midpoint on _ or @ or midpoint
    const sep = text.lastIndexOf('_', Math.floor(text.length / 2) + 2);
    if (sep > 0) return text.slice(0, sep + 1) + '\n' + text.slice(sep + 1);
    const mid = Math.ceil(text.length / 2);
    return text.slice(0, mid) + '\n' + text.slice(mid);
  }
</script>

<!-- Simple icon -->
{#if icon.type === 'simple'}
  {#if icon.external}
    <a
      href={icon.target}
      class="cell"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={icon.label}
    >
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      <span class="label">{splitLabel(icon.label)}</span>
    </a>
  {:else}
    <a href={icon.target} class="cell" aria-label={icon.label}>
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      <span class="label">{splitLabel(icon.label)}</span>
    </a>
  {/if}

<!-- Grid folder -->
{:else if icon.type === 'grid-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label} folder" aria-expanded={isOpen}>
    <img src={icon.icon} alt={icon.label} class="icon-img" />
    <span class="label">{splitLabel(icon.label)}</span>
  </button>

  {#if isOpen}
    <GridFolderOverlay
      id={icon.id}
      label={icon.label}
      children={icon.children}
      onclose={closeFolder}
    />
  {/if}

<!-- List folder -->
{:else if icon.type === 'list-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label} folder" aria-expanded={isOpen}>
    <img src={icon.icon} alt={icon.label} class="icon-img" />
    <span class="label">{splitLabel(icon.label)}</span>
  </button>

  {#if isOpen}
    <ListFolderOverlay
      id={icon.id}
      label={icon.label}
      children={icon.children}
      onclose={closeFolder}
    />
  {/if}
{/if}

<style>
  .cell {
    /* Fixed outer size — label never changes the cell footprint */
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    width: 72px;
    /* Height = icon(52) + gap(5) + label(2×13px line-height + 4px padding) = ~87px */
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: transform 180ms var(--ease-spring);
    -webkit-tap-highlight-color: transparent;
    padding: 0;
  }

  .cell:hover {
    transform: scale(1.1);
  }

  .cell:active {
    transform: scale(0.92);
    transition-duration: 80ms;
  }

  .icon-img {
    width: 52px;
    height: 52px;
    display: block;
    object-fit: contain;
    /* Subtle drop shadow matching iOS icon style */
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
    flex-shrink: 0;
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 10.5px;
    font-weight: 400;
    color: white;
    text-align: center;
    /* Preserve newlines from splitLabel */
    white-space: pre-line;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 1), 0 0 8px rgba(0, 0, 0, 0.6);
    line-height: 1.35;
    /* Fixed height for exactly 2 lines — grid never shifts */
    height: calc(10.5px * 1.35 * 2);
    overflow: hidden;
    width: 72px;
  }
</style>
