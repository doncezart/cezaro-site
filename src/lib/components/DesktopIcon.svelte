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
      <div class="icon-wrap">
        <img src={icon.icon} alt={icon.label} class="icon-img" />
        {#if icon.badge !== undefined}
          <span class="badge" aria-label="{icon.badge} items">{icon.badge}</span>
        {/if}
      </div>
      <span class="label">{icon.label}</span>
    </a>
  {:else}
    <a href={icon.target} class="cell" aria-label={icon.label}>
      <div class="icon-wrap">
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
    <div class="icon-wrap">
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
    <div class="icon-wrap">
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
    gap: 6px;
    width: 80px;
    padding: 8px 4px;
    border-radius: 12px;
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: background 150ms ease;
    -webkit-tap-highlight-color: transparent;
  }

  .cell:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .cell:active {
    background: rgba(255, 255, 255, 0.2);
    transform: scale(0.95);
  }

  .icon-wrap {
    position: relative;
    width: 64px;
    height: 64px;
  }

  .icon-img {
    width: 64px;
    height: 64px;
    border-radius: 14px;
    display: block;
  }

  .badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #ff3b30;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 600;
    min-width: 18px;
    height: 18px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    border: 2px solid rgba(0, 0, 0, 0.3);
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: white;
    text-align: center;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
    line-height: 1.3;
    word-break: break-word;
    max-width: 72px;
  }
</style>
