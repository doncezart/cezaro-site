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

  onNavigate((nav) => {
    const from = nav.from?.url.pathname ?? '/';
    const to   = nav.to?.url.pathname   ?? '/';

    // Same URL — do nothing (prevents disappear-without-close bug)
    if (from === to) return;

    // Going home — play close animation then allow navigation
    if (to === '/') {
      return new Promise<void>(resolve => {
        isClosing = true;
        setTimeout(resolve, 220);
      });
    }

    // Page-to-page — navigate instantly, no delay (prevents wallpaper flash)
    return;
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

    /* 5% transparent — wallpaper barely peeks through */
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);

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
    background: none;
  }

  .titlebar-icon {
    opacity: 0.75;
  }

  .titlebar-title {
    font-family: 'Lexend', sans-serif;
    font-size: 15px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.75);
    flex: 1;
  }

  .close-btn {
    background: rgba(0, 0, 0, 0.06);
    border: 1px solid rgba(0, 0, 0, 0.12);
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: rgba(0, 0, 0, 0.55);
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    flex-shrink: 0;
  }

  .close-btn:hover {
    background: rgba(0, 0, 0, 0.12);
    color: rgba(0, 0, 0, 0.8);
  }

  /* ── Content body ─────────────────────────────────────────────────── */
  .body {
    flex: 1;
    overflow-y: scroll;
    overflow-x: hidden;
    /* Reserve scrollbar gutter so content width never shifts */
    scrollbar-gutter: stable;
    /* Padding so last content clears the taskbar + gradient */
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 64px);
  }

  /* Webkit scrollbar — thin, subtle, matches white bg */
  .body::-webkit-scrollbar { width: 6px; }
  .body::-webkit-scrollbar-track { background: transparent; }
  .body::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.18);
    border-radius: 3px;
  }
  .body::-webkit-scrollbar-thumb:hover { background: rgba(0, 0, 0, 0.32); }

  /* Firefox */
  .body { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.18) transparent; }

  /* ── Bottom fade ──────────────────────────────────────────────────── */
  .bottom-fade {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 80px);
    background: linear-gradient(
      to top,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.80) 35%,
      rgba(255, 255, 255, 0) 100%
    );
    pointer-events: none;
    z-index: 1;
  }
</style>
