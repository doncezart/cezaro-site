<script lang="ts">
  import { goto, onNavigate } from '$app/navigation';
  import type { Snippet } from 'svelte';

  let {
    title,
    icon,
    accentColor,
    children
  }: {
    title: string;
    icon?: string;
    accentColor?: string;
    children: Snippet;
  } = $props();

  let isClosing = $state(false);

  // Hold navigation for 200ms to let the close animation play
  onNavigate(() => {
    return new Promise<void>(resolve => {
      isClosing = true;
      setTimeout(resolve, 200);
    });
  });

  function close() {
    goto('/');
  }
</script>

<div class="window" class:closing={isClosing} aria-modal="true" role="dialog" aria-label={title}>
  <!-- Title bar -->
  <header class="titlebar" style={accentColor ? `background: ${accentColor}` : ''}>
    {#if icon}
      <img src={icon} alt="" class="titlebar-icon" width="16" height="16" aria-hidden="true" />
    {/if}
    <span class="titlebar-title">{title}</span>
    <button class="close-btn" onclick={close} aria-label="Close {title}">
      <span class="close-desktop" aria-hidden="true">✕</span>
      <span class="close-mobile" aria-hidden="true">Done</span>
    </button>
  </header>

  <!-- Scrollable content area -->
  <div class="body">
    {@render children()}
  </div>
</div>

<style>
  .window {
    position: fixed;
    left: 16px;
    right: 16px;
    top: 8px;
    bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 8px);
    z-index: var(--z-content);

    display: flex;
    flex-direction: column;
    border-radius: var(--window-radius);
    overflow: hidden;

    background: var(--window-bg);
    backdrop-filter: blur(var(--window-blur));
    -webkit-backdrop-filter: blur(var(--window-blur));
    border-top: 1px solid var(--window-border);
    box-shadow: var(--window-shadow);

    /* Mount animation */
    animation: window-in 350ms var(--spring) both;
  }

  .window.closing {
    animation: window-out 200ms var(--ease-out) both;
  }

  @keyframes window-in {
    from {
      transform: translateY(60px) scale(0.97);
      opacity: 0;
    }
    to {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
  }

  @keyframes window-out {
    from {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    to {
      transform: translateY(60px) scale(0.97);
      opacity: 0;
    }
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--window-titlebar-height);
    padding: 0 16px;
    background: rgba(0, 0, 0, 0.15);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .titlebar-icon {
    opacity: 0.8;
  }

  .titlebar-title {
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    color: white;
    flex: 1;
  }

  .close-btn {
    background: none;
    border: none;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.7);
    font-size: 14px;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.15);
    color: white;
  }

  .close-mobile {
    display: none;
    font-family: 'Lexend', sans-serif;
    font-size: 14px;
    font-weight: 400;
    white-space: nowrap;
    width: auto;
  }

  .body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
  }

  /* Mobile: full-screen sheet */
  @media (max-width: 640px) {
    .window {
      left: 0;
      right: 0;
      top: 0;
      bottom: 0;
      border-radius: 0;
    }

    .close-desktop {
      display: none;
    }

    .close-mobile {
      display: flex;
    }

    .close-btn {
      width: auto;
      padding: 0 8px;
    }
  }
</style>
