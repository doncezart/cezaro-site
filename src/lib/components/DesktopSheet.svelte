<script lang="ts">
  /**
   * A folder or menu opened from the desktop. Everything behind it, the dock
   * included, is frosted over, and the panel opens in the middle of the
   * screen. Clicking outside, the close button or Escape closes it.
   */
  import { onMount, type Snippet } from 'svelte';
  import { portal } from '$lib/actions/portal';

  let {
    title,
    width = 420,
    onclose,
    children
  }: {
    title: string;
    /** Panel width in px on screens wide enough for it. */
    width?: number;
    onclose: () => void;
    children: Snippet;
  } = $props();

  let panel = $state<HTMLElement | null>(null);

  onMount(() => {
    // Give focus to the panel, and back to whatever opened it afterwards.
    const opener = document.activeElement as HTMLElement | null;
    panel?.focus();
    return () => opener?.focus?.();
  });

  function focusables(): HTMLElement[] {
    if (!panel) return [];
    return Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onclose();
      return;
    }
    // Keep Tab inside the panel while it is open.
    if (event.key === 'Tab') {
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="sheet" use:portal>
  <button class="scrim" onclick={onclose} aria-label="Close {title}" tabindex="-1"></button>
  <div
    class="panel"
    style="--sheet-width: {width}px"
    role="dialog"
    aria-modal="true"
    aria-label={title}
    tabindex="-1"
    bind:this={panel}
  >
    <header class="head">
      <h2>{title}</h2>
      <button class="close" onclick={onclose} aria-label="Close">
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </button>
    </header>
    <div class="body">
      {@render children()}
    </div>
  </div>
</div>

<style>
  .sheet {
    position: fixed;
    inset: 0;
    z-index: var(--z-sheet);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    font-family: 'Lexend', sans-serif;
    color: #fff;
  }

  /* Frosts the wallpaper, the desktop and the dock behind the panel. */
  .scrim {
    position: absolute;
    inset: 0;
    border: 0;
    padding: 0;
    cursor: default;
    background: linear-gradient(180deg, rgba(22, 30, 48, 0.46), rgba(12, 17, 29, 0.46));
    backdrop-filter: blur(16px) saturate(130%);
    -webkit-backdrop-filter: blur(16px) saturate(130%);
    animation: scrim-in 220ms ease-out both;
  }

  .panel {
    position: relative;
    width: min(var(--sheet-width), 100%);
    max-height: calc(100dvh - 32px);
    display: flex;
    flex-direction: column;
    padding: 8px 10px 10px;
    border-radius: 34px;
    background: rgba(17, 23, 38, 0.7);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.24),
      inset 0 0 0 1px rgba(255, 255, 255, 0.09),
      0 30px 80px rgba(0, 0, 0, 0.4);
    animation: panel-in 280ms cubic-bezier(0.2, 0.9, 0.3, 1) both;
    outline: none;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    height: 52px;
    padding-left: 10px;
  }

  h2 {
    font-size: 17px;
    line-height: 22px;
    font-weight: 500;
  }

  .close {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 50%;
    background: none;
    color: #fff;
    cursor: pointer;
    transition: background 150ms ease;
  }

  .close:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .body {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
  }

  @media (max-width: 640px) {
    .sheet {
      padding: 8px;
    }
  }

  @keyframes scrim-in {
    from { opacity: 0; }
  }

  @keyframes panel-in {
    from { opacity: 0; transform: scale(0.94); }
  }
</style>
