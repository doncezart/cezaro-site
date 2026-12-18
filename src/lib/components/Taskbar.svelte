<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { noteOrigin } from '$lib/transitions';
  import { clock, useClock, formatTime, formatDate } from '$lib/stores/clock.svelte';

  let { user = null }: { user: { id: string; username: string } | null } = $props();

  // Cezar's local time (Romania), not the visitor's.
  onMount(() => useClock());
  const timeStr = $derived(formatTime(clock.now));
  const dateStr = $derived(formatDate(clock.now));

  // Debug mode
  let debug = $state(false);
  function toggleDebug() {
    debug = !debug;
    if (debug) {
      document.querySelectorAll<HTMLElement>('*').forEach((el) => {
        const tag = el.tagName.toLowerCase();
        const cls =
          typeof el.className === 'string' && el.className.trim()
            ? el.className.trim().split(/\s+/).join('.')
            : '';
        el.setAttribute('data-dbg', cls ? `${tag}.${cls}` : tag);
        const hue = (Math.abs(el.tagName.charCodeAt(0) * 47 + el.className.length * 73)) % 360;
        el.style.setProperty('--dbg-clr', `hsl(${hue}, 75%, 45%)`);
      });
      document.body.classList.add('debug-mode');
    } else {
      document.querySelectorAll<HTMLElement>('[data-dbg]').forEach((el) => {
        el.removeAttribute('data-dbg');
        el.style.removeProperty('--dbg-clr');
      });
      document.body.classList.remove('debug-mode');
    }
  }

  const navItems: { id: string; href: string; icon: string; label: string; authOnly?: boolean }[] = [
    { id: 'notes',     href: '/notes',      icon: '/icons/app/notes.svg',   label: 'Notes'     },
    { id: 'media',     href: '/media',      icon: '/icons/app/media.svg',  label: 'Media'     },
    { id: 'home',      href: '/',           icon: '',                    label: 'Home'      },
    { id: 'music',     href: '/music',      icon: '/icons/app/music.svg',   label: 'Music'     },
    { id: 'tools',     href: '/tools',      icon: '/icons/app/tools.svg',   label: 'Tools'     },

  ];

  function isActive(href: string): boolean {
    if (href === '/') return page.url.pathname === '/';
    return page.url.pathname.startsWith(href);
  }

  // Opening an app from the dock grows its window out of the dock icon.
  function launch(event: MouseEvent) {
    noteOrigin((event.currentTarget as HTMLElement).querySelector('img'));
  }
</script>

<nav class="taskbar glass" aria-label="App dock">
  <!-- Left: owner name (hidden dashboard link) -->
  <div class="side left" aria-hidden="true">
    <a href="/dashboard" class="name-link" tabindex="-1">
      <span>Ținiu</span>
      <span>Cezar Gabriel</span>
    </a>
  </div>

  <!-- Center: app icons -->
  <div class="center">
    {#each navItems.filter(item => !item.authOnly || user !== null) as item}
      <a
        href={item.href}
        class="app-icon"
        class:active={isActive(item.href)}
        aria-label={item.label}
        onclick={launch}
      >
        {#if item.id === 'home'}
          <span class="home-orb" aria-hidden="true"></span>
        {:else}
          <img src={item.icon} alt="" width="44" height="44" data-app-icon="dock" data-app={item.href.slice(1)} />
        {/if}
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">{item.label}</span>
      </a>
    {/each}
  </div>

  <!-- Right: clock -->
  <div class="side right" aria-hidden="true">
    <span>{timeStr}</span>
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <span class="date-btn" onclick={toggleDebug}>{dateStr}</span>
  </div>
</nav>

<style>
  .taskbar {
    position: fixed;
    bottom: var(--taskbar-margin);
    left: var(--taskbar-margin);
    right: var(--taskbar-margin);
    height: var(--taskbar-height);
    z-index: var(--z-taskbar);

    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    padding: 0 20px;

    background: rgba(12, 17, 28, 0.58);
    backdrop-filter: blur(28px) saturate(140%);
    -webkit-backdrop-filter: blur(28px) saturate(140%);
    border-radius: var(--taskbar-radius);

    /* Glass edge highlight — top border gradient */
    border-top: 1px solid rgba(255, 255, 255, 0.3);

    /* Corner inner glow */
    box-shadow:
      inset 2px 2px 0 rgba(255, 255, 255, 0.08),
      inset -2px 0 0 rgba(255, 255, 255, 0.04),
      0 4px 32px rgba(0, 0, 0, 0.3);

    /* Start-up: slides up from the bottom edge. The dock mounts once, so
       this plays on the first load only. */
    animation: dock-in 700ms cubic-bezier(0.16, 1, 0.3, 1) 80ms backwards;
  }

  @keyframes dock-in {
    from {
      opacity: 0;
      transform: translateY(calc(100% + var(--taskbar-margin) + 12px));
    }
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  /* The dock is its own dark glass panel, so its labels stay white on every
     page rather than switching with the page behind them. */
  .side span {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    color: rgba(255, 255, 255, 0.95);
    white-space: nowrap;
  }

  .name-link {
    display: contents;
    text-decoration: none;
    color: inherit;
    pointer-events: auto;
    cursor: default;
  }

  .right {
    align-items: flex-end;
  }

  .center {
    display: flex;
    justify-content: center;
    gap: 14px;
    align-items: center;
  }

  .app-icon {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    transition: transform 200ms var(--ease-out), background 200ms ease;
    text-decoration: none;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    outline: none;
  }
  .app-icon:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.5);
    outline-offset: 2px;
  }
  @media (hover: none) {
    .app-icon:active {
      background: rgba(255, 255, 255, 0.18);
      transform: scale(0.9);
      transition-duration: 60ms;
    }
  }

  .app-icon img {
    display: block;
    width: 44px;
    height: 44px;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  }

  /* Home: a small glass sphere instead of an app tile. */
  .home-orb {
    display: block;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: radial-gradient(circle at 38% 30%, #fff 0%, #c9d6ee 38%, #6f8fc4 72%, #2c4a80 100%);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  }

  @media (hover: hover) {
    .app-icon:hover {
      transform: translateY(-4px);
    }
    .app-icon:hover .tooltip {
      opacity: 1;
    }
  }

  /* Active dot */
  .dot {
    position: absolute;
    bottom: -7px;
    left: 50%;
    translate: -50% 0;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: white;
    opacity: 0;
    transition: opacity 200ms ease;
  }

  .app-icon.active .dot {
    opacity: 1;
  }

  /* Tooltip */
  .tooltip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    translate: -50% 0;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    padding: 4px 8px;
    border-radius: 6px;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition: opacity 150ms ease;
    border: 1px solid rgba(255, 255, 255, 0.15);
  }

  .date-btn {
    cursor: default;
    user-select: none;
  }

  /* ── Debug mode global styles ── */
  :global(body.debug-mode [data-dbg]) {
    outline: 1px solid var(--dbg-clr, red) !important;
    outline-offset: -1px;
  }
  :global(body.debug-mode [data-dbg]::before) {
    content: attr(data-dbg);
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    z-index: 999999 !important;
    font: 700 8px/1.3 monospace !important;
    color: #fff !important;
    background: var(--dbg-clr, red) !important;
    padding: 1px 4px !important;
    border-radius: 0 0 3px 0 !important;
    pointer-events: none !important;
    white-space: nowrap !important;
    max-width: 220px !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
  }

  @media (max-width: 640px) {
    .taskbar {
      display: flex;
    }

    .side.left,
    .side.right {
      display: none;
    }

    .taskbar {
      padding: 0 12px;
    }

    .center {
      flex: 1;
      justify-content: space-between;
    }

    .app-icon,
    .app-icon img {
      width: 48px;
      height: 48px;
    }

    .home-orb {
      width: 40px;
      height: 40px;
    }
  }
</style>
