<script lang="ts">
  import type { SimpleIcon } from '$lib/types/desktop';
  import IcoImg from './IcoImg.svelte';

  let {
    id,
    label,
    children,
    onclose
  }: {
    id: string;
    label: string;
    children: SimpleIcon[];
    onclose: () => void;
  } = $props();
</script>

<!-- Backdrop -->
<button class="backdrop" onclick={onclose} aria-label="Close folder" tabindex="-1"></button>

<!-- Overlay panel -->
<div class="overlay" role="dialog" aria-label="{label} folder" aria-modal="true">
  <header class="header">
    <span class="title">{label}</span>
    <button class="close" onclick={onclose} aria-label="Close">✕</button>
  </header>

  <div class="grid">
    {#each children as icon}
      {#if icon.external}
        <a
          href={icon.target}
          class="icon"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={icon.label}
        >
          <IcoImg src={icon.icon} cls="icon-img" alt={icon.label} />
          <span class="icon-label">{icon.label}</span>
        </a>
      {:else}
        <a href={icon.target} class="icon" aria-label={icon.label}>
          <IcoImg src={icon.icon} cls="icon-img" alt={icon.label} />
          <span class="icon-label">{icon.label}</span>
        </a>
      {/if}
    {/each}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-overlay);
    background: rgba(0, 0, 0, 0.4);
    border: none;
    cursor: default;
  }

  .overlay {
    position: fixed;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    z-index: calc(var(--z-overlay) + 1);

    background: rgba(20, 20, 20, 0.75);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 16px;
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);

    min-width: 320px;
    max-width: min(560px, calc(100vw - 48px));
    padding: 0 0 16px;

    animation: folder-in 350ms var(--spring) both;
  }

  @keyframes folder-in {
    from { transform: translateY(40px) scale(0.95); opacity: 0; }
    to   { transform: translateY(0) scale(1); opacity: 1; }
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .title {
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    color: white;
  }

  .close {
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    font-size: 14px;
    cursor: pointer;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 150ms ease;
  }

  .close:hover {
    background: rgba(255, 255, 255, 0.12);
    color: white;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 16px;
  }

  .icon {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 4px;
    border-radius: 10px;
    text-decoration: none;
    transition: background 150ms ease;
  }

  .icon:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .icon :global(.icon-img) {
    width: 48px;
    height: 48px;
    border-radius: 10px;
  }

  .icon-label {
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.8);
    text-align: center;
    word-break: break-word;
    max-width: 60px;
    line-height: 1.3;
  }
</style>
