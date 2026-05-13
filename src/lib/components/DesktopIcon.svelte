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
      <div class="icon-wrap" style:background={icon.bgColor ?? 'rgba(255,255,255,0.15)'}>
        <img src={icon.icon} alt={icon.label} class="icon-img" style:filter={icon.iconColor === '#000000' ? 'invert(1)' : undefined} />
        {#if icon.badge !== undefined}
          <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
        {/if}
      </div>
      <span class="label">{icon.label}</span>
    </a>
  {:else}
    <a href={icon.target} class="cell" aria-label={icon.label}>
      <div class="icon-wrap" style:background={icon.bgColor ?? 'rgba(255,255,255,0.15)'}>
        <img src={icon.icon} alt={icon.label} class="icon-img" />
        {#if icon.badge !== undefined}
          <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
        {/if}
      </div>
      <span class="label">{icon.label}</span>
    </a>
  {/if}

<!-- Grid folder -->
{:else if icon.type === 'grid-folder'}
  <button class="cell" onclick={openFolder} aria-label="Open {icon.label} folder" aria-expanded={isOpen}>
    <div class="icon-wrap" style:background={icon.bgColor ?? 'rgba(255,255,255,0.15)'}>
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      {#if icon.badge !== undefined}
        <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
      {/if}
    </div>
    <span class="label">{icon.label}</span>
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
    <div class="icon-wrap" style:background={icon.bgColor ?? 'rgba(255,255,255,0.15)'}>
      <img src={icon.icon} alt={icon.label} class="icon-img" />
      {#if icon.badge !== undefined}
        <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
      {/if}
    </div>
    <span class="label">{icon.label}</span>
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
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    width: 64px;
    padding: 6px 2px;
    border-radius: 10px;
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: transform 200ms var(--ease-spring), background 150ms ease;
    -webkit-tap-highlight-color: transparent;
  }

  .cell:hover {
    transform: scale(1.08);
  }

  .cell:active {
    transform: scale(0.93);
  }

  .icon-wrap {
    position: relative;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  }

  .icon-img {
    width: 26px;
    height: 26px;
    display: block;
    object-fit: contain;
  }

  .badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #ff3b30;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 9px;
    font-weight: 600;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    border: 2px solid rgba(0, 0, 0, 0.3);
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 300;
    color: white;
    text-align: center;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
    line-height: 1.3;
    word-break: break-word;
    max-width: 60px;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
</style>
