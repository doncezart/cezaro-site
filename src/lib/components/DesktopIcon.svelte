<script lang="ts">
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import type { DesktopIcon } from '$lib/types/desktop';
  import { noteOrigin, appOf, hasBooted } from '$lib/transitions';
  import DesktopSheet from './DesktopSheet.svelte';
  import FolderRow from './FolderRow.svelte';
  import IcoImg from './IcoImg.svelte';

  let { icon, index = 0 }: { icon: DesktopIcon; index?: number } = $props();

  // The app icon that grows into the app's window when it opens.
  let tileEl = $state<HTMLElement | null>(null);

  // The start-up entrance plays on the first visit only; coming back from an
  // app, the desktop settles in as a whole instead (see $lib/transitions).
  const intro = !hasBooted();

  // Folders open with shallow routing, so the phone's back gesture closes them.
  function openFolder() {
    pushState('', { openFolder: icon.id });
  }

  function closeFolder() {
    history.back();
  }

  const isOpen = $derived(page.state.openFolder === icon.id);

  // The small icons drawn on a folder's tile. A folder shows up to four,
  // filled from the top, so one with two apps has them along its top row.
  const minis = $derived(
    icon.type === 'grid-folder'
      ? icon.children.map((child) => child.icon).slice(0, 4)
      : icon.type === 'list-folder'
        ? icon.children.map((child) => child.icon).slice(0, 4)
        : []
  );
</script>

{#if icon.type === 'simple'}
  {#if icon.external}
    <a
      href={icon.target}
      class="cell"
      class:intro
      style="--i: {index}"
      target="_blank"
      rel="noopener noreferrer"
      title={icon.description}
    >
      <span class="tile">
        <IcoImg src={icon.icon} cls="app-icon" width={64} height={64} />
      </span>
      <span class="label">{icon.label}</span>
    </a>
  {:else}
    <a
      href={icon.target}
      class="cell"
      class:intro
      style="--i: {index}"
      title={icon.description}
      onclick={() => noteOrigin(tileEl)}
    >
      <span class="tile" bind:this={tileEl} data-app-icon="desktop" data-app={appOf(icon.target)}>
        <IcoImg src={icon.icon} cls="app-icon" width={64} height={64} />
      </span>
      <span class="label">{icon.label}</span>
    </a>
  {/if}
{:else}
  <button
    class="cell"
    class:intro
    style="--i: {index}"
    onclick={openFolder}
    aria-haspopup="dialog"
    aria-expanded={isOpen}
  >
    <span class="tile folder" aria-hidden="true">
      {#each minis as mini}
        <IcoImg src={mini} cls="mini" width={24} height={24} />
      {/each}
    </span>
    <span class="label">{icon.label}</span>
  </button>

  {#if isOpen}
    <DesktopSheet title={icon.label} onclose={closeFolder}>
      {#if icon.type === 'grid-folder'}
        {#each icon.children as child (child.id)}
          <FolderRow
            icon={child.icon}
            label={child.label}
            description={child.description}
            href={child.target}
            external={child.external}
          />
        {/each}
      {:else}
        {#each icon.children as child}
          <FolderRow
            icon={child.icon}
            label={child.title}
            description={child.subtitle}
            href={child.url}
            external={/^https?:/.test(child.url)}
          />
        {/each}
      {/if}
    </DesktopSheet>
  {/if}
{/if}

<style>
  .cell {
    /* Set by the desktop: 56px on computers, 62px on phones. */
    --icon: var(--desktop-icon, 56px);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--desktop-icon-gap, 5px);
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: #fff;
    font: inherit;
    text-decoration: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  /* Start-up: rises into place, one after another down the column. */
  .cell.intro {
    animation: icon-in 520ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
    animation-delay: calc(140ms + (var(--i, 0) + var(--stagger-offset, 0)) * 45ms);
  }

  @keyframes icon-in {
    from {
      opacity: 0;
      transform: translateY(12px) scale(0.92);
    }
  }

  .cell:focus-visible {
    outline: none;
  }

  .cell:focus-visible .tile {
    outline: 2px solid rgba(255, 255, 255, 0.85);
    outline-offset: 3px;
    border-radius: 27%;
  }

  .tile {
    position: relative;
    display: block;
    width: var(--icon);
    height: var(--icon);
    flex: none;
    transition: transform 180ms var(--ease-out);
  }

  @media (hover: hover) {
    .cell:hover .tile {
      transform: scale(1.06);
    }
  }

  .cell:active .tile {
    transform: scale(0.94);
    transition-duration: 80ms;
  }

  .tile :global(.app-icon) {
    display: block;
    width: 100%;
    height: 100%;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.32));
  }

  /* Folder: a frosted tile holding small copies of the apps inside it,
     laid out as a 2×2 grid that fills from the top. */
  .tile.folder {
    display: grid;
    grid-template-columns: repeat(2, 34.5%);
    grid-auto-rows: 34.5%;
    gap: 7.5%;
    justify-content: center;
    align-content: start;
    /* Space above the first row, as if the grid had two rows centred. */
    padding-top: calc((100% - 2 * 34.5% - 7.5%) / 2);
    border-radius: 27%;
    background: rgba(214, 226, 246, 0.26);
    backdrop-filter: blur(16px) saturate(150%);
    -webkit-backdrop-filter: blur(16px) saturate(150%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.28),
      0 4px 10px rgba(0, 0, 0, 0.28);
  }

  .tile.folder :global(.mini) {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* Room for two lines, so long names wrap instead of being cut. */
  .label {
    display: block;
    max-width: 88px;
    height: 29px;
    overflow: hidden;
    font-family: 'Lexend', sans-serif;
    font-size: 12.5px;
    font-weight: 400;
    line-height: 14.5px;
    text-align: center;
    text-wrap: balance;
    text-shadow: 0 0 2px rgba(0, 0, 0, 0.55), 0 1px 6px rgba(0, 0, 0, 0.75);
  }
</style>
