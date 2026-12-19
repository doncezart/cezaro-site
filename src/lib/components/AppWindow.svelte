<script module lang="ts">
  // Without view transitions: set by onNavigate when going app→app so the
  // incoming window appears at once, with no wallpaper flash in between.
  let skipNextAnimation = false;
</script>

<script lang="ts">
  import { goto, onNavigate } from '$app/navigation';
  import type { Snippet } from 'svelte';
  import { transitionRunning } from '$lib/transitions';
  import { wallpaper } from '$lib/stores/wallpaper.svelte';

  let {
    title,
    icon,
    accentColor,
    scrollable = true,
    onMenuClick,
    children
  }: {
    title: string;
    icon?: string;
    accentColor?: string;
    scrollable?: boolean;
    onMenuClick?: () => void;
    children: Snippet;
  } = $props();

  let isClosing = $state(false);

  // Opening, closing and switching are normally view transitions (see
  // $lib/transitions), which animate this window from the outside; then it
  // must not also play its own entrance. Its own animations are the fallback.
  const noAnimate = skipNextAnimation || transitionRunning();
  skipNextAnimation = false;

  onNavigate((nav) => {
    if (typeof document.startViewTransition === 'function') return;

    const from = nav.from?.url.pathname ?? '/';
    const to   = nav.to?.url.pathname   ?? '/';

    // Same URL — do nothing (prevents disappear-without-close bug)
    if (from === to) return;

    // Moving inside the same app (e.g. note to note): the window stays.
    const appOf = (path: string) => path.split('/')[1] ?? '';
    if (appOf(from) !== '' && appOf(from) === appOf(to)) return;

    // Going home — play close animation then allow navigation
    if (to === '/') {
      return new Promise<void>(resolve => {
        isClosing = true;
        setTimeout(resolve, 220);
      });
    }

    // App → app: tell next mount to skip window-in animation so it appears
    // at opacity:1 instantly — no wallpaper flash between unmount and mount.
    skipNextAnimation = true;
  });

  function close() {
    goto('/');
  }
</script>

<div class="window" class:closing={isClosing} class:no-animate={noAnimate} aria-modal="true" role="dialog" aria-label={title}>
  <div
    class="frost"
    class:visible={wallpaper.loaded}
    style={wallpaper.src ? `background-image: url('${wallpaper.src}')` : ''}
    aria-hidden="true"
  ></div>
  <header class="titlebar" style={accentColor ? `--accent: ${accentColor}` : ''}>
    {#if onMenuClick}
      <button class="titlebar-btn menu" onclick={onMenuClick} aria-label="Open menu">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M3.5 6h13M3.5 10h13M3.5 14h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
    {/if}
    {#if icon}
      <img src={icon} alt="" class="titlebar-icon" width="24" height="24" aria-hidden="true" />
    {/if}
    <span class="titlebar-title">{title}</span>
    <button class="titlebar-btn close" onclick={close} aria-label="Close {title}">
      <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>
  </header>

  <div class="body" class:no-scroll={!scrollable}>
    {@render children()}
  </div>
</div>

<style>
  /* On desktop: a window floating over the wallpaper, a gap from the screen
     edges, ending just above the dock. On phones: the whole screen, with the
     dock floating over the bottom of it. The box comes from the --window-*
     tokens. */
  .window {
    position: fixed;
    top: var(--window-gap);
    left: var(--window-gap);
    right: var(--window-gap);
    bottom: var(--window-bottom);
    z-index: var(--z-content);

    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--window-corner);

    background: var(--window-base);
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.18),
      0 28px 80px rgba(0, 0, 0, 0.45);
    color: #12151c;

    transform-origin: 50% 70%;
    animation: window-in 360ms var(--ease-out) both;
    /* Morphs with the icon it was opened from (see /css/transitions.css). */
    view-transition-name: app-window;
  }

  .window.closing {
    animation: window-out 200ms cubic-bezier(0.4, 0, 1, 1) both;
  }

  /* Arriving from another app, or under the launch rectangle: already open. */
  .window.no-animate {
    animation: none;
  }

  @keyframes window-in {
    from { transform: scale(0.96) translateY(12px); opacity: 0; }
  }

  @keyframes window-out {
    to { transform: scale(0.96) translateY(12px); opacity: 0; }
  }

  /* The frosted glass: a blurred copy of the wallpaper, lined up with the real
     one behind the window, under a light tint. Drawn by the window itself
     rather than with backdrop-filter, because a view transition animates a
     picture of the window, and that picture would lose the blur. */
  .frost {
    position: absolute;
    z-index: -1;
    top: calc(var(--window-gap) * -1);
    left: calc(var(--window-gap) * -1);
    width: 100vw;
    height: 100vh;
    background-size: cover;
    background-position: center;
    /* Scaled up a little so the blur's soft edge stays out of view. */
    transform: scale(1.12);
    /* Lower contrast, then brighter: lifts the dark parts of a wallpaper, so
       they read as tinted glass rather than grey smudges. */
    filter: blur(var(--window-frost-blur)) contrast(60%) brightness(130%) saturate(240%);
    opacity: 0;
    transition: opacity 400ms ease-out;
    pointer-events: none;
  }

  .frost.visible {
    opacity: 1;
  }

  /* The tint. ::after, so it paints over .frost at the same z-index. */
  .window::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: var(--window-surface);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.55);
    pointer-events: none;
  }

  /* ── Title bar ────────────────────────────────────────────────────── */
  .titlebar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 52px;
    padding: 0 12px 0 16px;
    flex-shrink: 0;
    border-bottom: 1px solid rgba(15, 20, 30, 0.07);
  }

  .titlebar-icon {
    display: block;
    flex: none;
  }

  .titlebar-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: 'Lexend', sans-serif;
    font-size: 14.5px;
    font-weight: 500;
    color: #12151c;
  }

  .titlebar-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: rgba(18, 21, 28, 0.62);
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
  }

  .titlebar-btn:hover {
    background: rgba(18, 21, 28, 0.07);
    color: #12151c;
  }

  .titlebar-btn:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }

  .close {
    background: rgba(18, 21, 28, 0.06);
  }

  .menu {
    display: none;
    margin-left: -6px;
  }

  /* ── Content body ─────────────────────────────────────────────────── */
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-gutter: stable;
    padding-bottom: 40px;
  }

  .body { scrollbar-width: thin; scrollbar-color: rgba(0, 0, 0, 0.2) transparent; }

  .body.no-scroll {
    overflow: hidden;
    scrollbar-gutter: auto;
    padding-bottom: 0;
  }

  /* Phones and small tablets: full screen, like an app on a phone. The dock
     floats over the bottom, so scrolling content clears it. */
  @media (max-width: 768px) {
    .window {
      box-shadow: none;
    }

    .titlebar {
      height: 54px;
      padding: 0 12px;
    }

    .titlebar-title {
      font-size: 16px;
    }

    .menu {
      display: flex;
    }

    .close {
      display: none;
    }

    .body {
      padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin) * 2 + 24px);
    }
  }
</style>
