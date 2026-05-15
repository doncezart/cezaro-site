<script lang="ts">
  import type { ListFolderItem } from '$lib/types/desktop';
  import IcoImg from './IcoImg.svelte';

  let {
    id,
    label,
    children,
    onclose
  }: {
    id: string;
    label: string;
    children: ListFolderItem[];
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

  <ul class="list" role="list">
    {#each children as item}
      <li>
        <a
          href={item.url}
          class="row"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="{item.title} — {item.subtitle ?? ''}"
        >
          <IcoImg src={item.icon} cls="row-icon" />
          <div class="row-text">
            <span class="row-title">{item.title}</span>
            {#if item.subtitle}
              <span class="row-subtitle">{item.subtitle}</span>
            {/if}
          </div>
          <span class="arrow" aria-hidden="true">↗</span>
        </a>
      </li>
    {/each}
  </ul>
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

    width: min(400px, calc(100vw - 48px));
    max-height: 60vh;
    overflow-y: auto;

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
    position: sticky;
    top: 0;
    background: rgba(20, 20, 20, 0.8);
    backdrop-filter: blur(8px);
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

  .list {
    list-style: none;
    padding: 8px 0;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    text-decoration: none;
    transition: background 150ms ease;
  }

  .row:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  .row :global(.row-icon) {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    flex-shrink: 0;
  }

  .row-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .row-title {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 400;
    color: white;
  }

  .row-subtitle {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.5);
  }

  .arrow {
    font-size: 14px;
    color: rgba(255, 255, 255, 0.4);
  }
</style>
