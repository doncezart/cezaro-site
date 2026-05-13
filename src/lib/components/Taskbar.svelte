<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';

  let { user = null }: { user: { id: string; username: string } | null } = $props();

  // Live clock
  let now = $state(new Date());
  onMount(() => {
    const id = setInterval(() => { now = new Date(); }, 1000);
    return () => clearInterval(id);
  });

  const hours = $derived(now.getHours() % 12 || 12);
  const minutes = $derived(now.getMinutes().toString().padStart(2, '0'));
  const meridiem = $derived(now.getHours() < 12 ? 'AM' : 'PM');
  const dateStr = $derived(
    now.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
  );

  // Debug mode
  let debug = $state(false);
  function toggleDebug() {
    debug = !debug;
    document.querySelectorAll<HTMLElement>('*').forEach(el => {
      if (debug) {
        el.style.setProperty('--debug-color', '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'));
      } else {
        el.style.removeProperty('--debug-color');
      }
    });
  }

  const navItems = [
    { id: 'home',   href: '/',       icon: '/icons/home.svg',   label: 'Home'   },
    { id: 'notes',  href: '/notes',  icon: '/icons/notes.svg',  label: 'Notes'  },
    { id: 'photos', href: '/photos', icon: '/icons/photos.svg', label: 'Photos' },
    { id: 'music',  href: '/music',  icon: '/icons/music.svg',  label: 'Music'  },
    { id: 'tools',  href: '/tools',  icon: '/icons/tools.svg',  label: 'Tools'  },
  ] as const;

  function isActive(href: string): boolean {
    if (href === '/') return page.url.pathname === '/';
    return page.url.pathname.startsWith(href);
  }
</script>

<nav class="taskbar glass" aria-label="App dock">
  <!-- Left: owner name -->
  <div class="side left" aria-hidden="true">
    <span>Ținiu</span>
    <span>Cezar Gabriel</span>
  </div>

  <!-- Center: app icons -->
  <div class="center">
    {#each navItems as item}
      <a
        href={item.href}
        class="app-icon"
        class:active={isActive(item.href)}
        aria-label={item.label}
      >
        <img src={item.icon} alt={item.label} width="24" height="24" />
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">{item.label}</span>
      </a>
    {/each}

    {#if user}
      <a href="/dashboard" class="app-icon" class:active={isActive('/dashboard')} aria-label="Dashboard">
        <img src="/icons/tools.svg" alt="Dashboard" width="24" height="24" />
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">Dashboard</span>
      </a>
    {/if}
  </div>

  <!-- Right: clock + debug -->
  <div class="side right" aria-hidden="true">
    <button class="debug-btn" onclick={toggleDebug} aria-label="Toggle debug mode">
      <img src="/icons/bug.svg" alt="Debug" width="16" height="16" />
    </button>
    <span>{hours}:{minutes} {meridiem}</span>
    <span>{dateStr}</span>
  </div>
</nav>

<style>
  :global(*[style*="--debug-color"]) {
    box-shadow: inset 0 0 0 2px var(--debug-color) !important;
  }

  .taskbar {
    position: fixed;
    bottom: var(--taskbar-margin);
    left: var(--taskbar-margin);
    right: var(--taskbar-margin);
    height: var(--taskbar-height);
    z-index: var(--z-taskbar);

    display: grid;
    grid-template-columns: 150px 1fr 150px;
    align-items: center;

    background: var(--glass-bg);
    backdrop-filter: blur(var(--glass-blur));
    -webkit-backdrop-filter: blur(var(--glass-blur));
    border-radius: var(--taskbar-radius);

    /* Glass edge highlight — top border gradient */
    border-top: 1px solid rgba(255, 255, 255, 0.3);

    /* Corner inner glow */
    box-shadow:
      inset 2px 2px 0 rgba(255, 255, 255, 0.08),
      inset -2px 0 0 rgba(255, 255, 255, 0.04),
      0 4px 32px rgba(0, 0, 0, 0.3);
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0 16px;
  }

  .side span {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.7);
    white-space: nowrap;
  }

  .right {
    align-items: flex-end;
    flex-direction: row;
    gap: 8px;
    justify-content: flex-end;
  }

  .center {
    display: flex;
    justify-content: center;
    gap: 4px;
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
    border-radius: 10px;
    transition: transform 200ms var(--ease-out), background 200ms ease;
    text-decoration: none;
  }

  .app-icon:hover {
    transform: translateY(-4px);
    background: rgba(255, 255, 255, 0.12);
  }

  .app-icon img {
    width: 24px;
    height: 24px;
  }

  /* Active dot */
  .dot {
    position: absolute;
    bottom: 3px;
    left: 50%;
    translate: -50% 0;
    width: 4px;
    height: 4px;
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

  .app-icon:hover .tooltip {
    opacity: 1;
  }

  .debug-btn {
    background: none;
    border: none;
    padding: 4px;
    cursor: pointer;
    opacity: 0.5;
    transition: opacity 150ms ease;
  }

  .debug-btn:hover {
    opacity: 1;
  }

  @media (max-width: 640px) {
    .taskbar {
      display: flex;
    }

    .side.left,
    .side.right,
    .debug-btn {
      display: none;
    }

    .center {
      flex: 1;
      justify-content: space-around;
    }
  }
</style>
