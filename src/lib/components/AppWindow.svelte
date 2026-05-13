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
  <!-- Minimal top bar -->
  <header class="titlebar" style={accentColor ? `--accent: ${accentColor}` : ''}>
    {#if icon}
      <img src={icon} alt="" class="titlebar-icon" width="18" height="18" aria-hidden="true" />
    {/if}
    <span class="titlebar-title">{title}</span>
    <button class="close-btn" onclick={close} aria-label="Close {title}">✕</button>
  </header>

  <!-- Scrollable content — extends behind taskbar -->
  <div class="body">
    {@render children()}
  </div>

  <!-- Bottom fade: content dissolves before the taskbar -->
  <div class="bottom-fade" aria-hidden="true"></div>
</div>

<style>
  .window {
    position: fixed;
    inset: 0;
    z-index: var(--z-content);

    display: flex;
    flex-direction: column;

    /* 90% transparent white — wallpaper shows through */
    background: rgba(255, 255, 255, 0.10);
    backdrop-filter: blur(28px);
    -webkit-backdrop-filter: blur(28px);

    animation: window-in 380ms var(--spring) both;
  }

  .window.closing {
    animation: window-out 200ms var(--ease-out) both;
  }

  @keyframes window-in {
    from { transform: translateY(48px); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }

  @keyframes window-out {
    from { transform: translateY(0);    opacity: 1; }
    to   { transform: translateY(48px); opacity: 0; }
  }

  /* ── Title bar ────────────────────────────────────────────────────── */
  .titlebar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
    height: var(--window-titlebar-height);
    padding: 0 20px;
    flex-shrink: 0;
    background: linear-gradient(to bottom, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 100%);
  }

  .titlebar-icon {
    opacity: 0.75;
  }

  .titlebar-title {
    font-family: 'Lexend', sans-serif;
    font-size: 15px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.9);
    text-shadow: 0 1px 4px rgba(0,0,0,0.4);
    flex: 1;
  }

  .close-btn {
    background: rgba(255, 255, 255, 0.15);
    border: 1px solid rgba(255, 255, 255, 0.25);
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: rgba(255, 255, 255, 0.85);
    font-size: 13px;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.28);
    color: white;
  }

  /* ── Content body ─────────────────────────────────────────────────── */
  .body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    /* Padding so last content clears the taskbar + gradient */
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 64px);
  }

  /* ── Bottom fade ──────────────────────────────────────────────────── */
  .bottom-fade {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 80px);
    background: linear-gradient(
      to top,
      rgba(255, 255, 255, 0.14) 0%,
      rgba(255, 255, 255, 0.06) 40%,
      transparent 100%
    );
    pointer-events: none;
    z-index: 1;
  }
</style>
