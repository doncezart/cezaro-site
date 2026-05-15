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

  const navItems: { id: string; href: string; icon: string; label: string; authOnly?: boolean }[] = [
    { id: 'notes',     href: '/notes',      icon: '/icons/notes.svg',   label: 'Notes'     },
    { id: 'media',     href: '/media',      icon: '/icons/photos.svg',  label: 'Media'     },
    { id: 'home',      href: '/',           icon: '',                    label: 'Home'      },
    { id: 'music',     href: '/music',      icon: '/icons/music.svg',   label: 'Music'     },
    { id: 'tools',     href: '/tools',      icon: '/icons/tools.svg',   label: 'Tools'     },

  ];

  function isActive(href: string): boolean {
    if (href === '/') return page.url.pathname === '/';
    return page.url.pathname.startsWith(href);
  }

  // True when an app page is open (not the desktop home)
  const onPage = $derived(page.url.pathname !== '/');
</script>

<nav class="taskbar glass" class:on-page={onPage} aria-label="App dock">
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
      >
        {#if item.id === 'home'}
          <svg class="home-orb" width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="orb-body" cx="42%" cy="38%" r="58%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.92)"/>
                <stop offset="60%" stop-color="rgba(220,235,255,0.55)"/>
                <stop offset="100%" stop-color="rgba(180,210,255,0.25)"/>
              </radialGradient>
              <radialGradient id="orb-shine" cx="38%" cy="28%" r="38%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.85)"/>
                <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
              </radialGradient>
            </defs>
            <circle cx="11" cy="11" r="10" fill="url(#orb-body)"/>
            <circle cx="11" cy="11" r="10" fill="url(#orb-shine)"/>
            <circle cx="11" cy="11" r="10" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="0.8"/>
          </svg>
        {:else}
          <img src={item.icon} alt={item.label} width="24" height="24" />
        {/if}
        <span class="dot" aria-hidden="true"></span>
        <span class="tooltip">{item.label}</span>
      </a>
    {/each}
  </div>

  <!-- Right: clock -->
  <div class="side right" aria-hidden="true">
    <span>{hours}:{minutes} {meridiem}</span>
    <span>{dateStr}</span>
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
    color: rgba(255, 255, 255, 0.95);
    white-space: nowrap;
    transition: color 300ms ease;
  }

  /* When an app page is open, text goes dark to read against white bg */
  .on-page .side span {
    color: rgba(0, 0, 0, 0.82);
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

  @media (max-width: 640px) {
    .taskbar {
      display: flex;
    }

    .side.left,
    .side.right {
      display: none;
    }

    .center {
      flex: 1;
      justify-content: space-around;
    }
  }
</style>
