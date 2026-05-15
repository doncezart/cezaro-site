<script lang="ts">
  import { page } from '$app/state';

  let {
    username,
    onclose
  }: {
    username: string;
    onclose?: () => void;
  } = $props();

  const navItems = [
    { href: '/dashboard',         label: 'Overview', icon: '/icons/star-true.svg', exact: true },
    { href: '/dashboard/notes',   label: 'Notes',    icon: '/icons/notes.svg'               },
    { href: '/dashboard/media',   label: 'Media',    icon: '/icons/photos.svg'              },
    { href: '/dashboard/music',   label: 'Music',    icon: '/icons/music.svg'               },
    { href: '/dashboard/desktop', label: 'Desktop',  icon: '/icons/home.svg'                },
  ];

  const settingsItems = [
    { href: '/dashboard/settings/languages', label: 'Languages', icon: '/icons/settings.svg' }
  ];

  function isActive(item: { href: string; exact?: boolean }): boolean {
    if (item.exact) return page.url.pathname === item.href;
    return page.url.pathname.startsWith(item.href);
  }
</script>

<nav class="sidebar" aria-label="Dashboard navigation">
  <div class="top">
    <span class="site-name">ceza.ro</span>
    <span class="username">{username}</span>
  </div>

  <ul class="nav-list" role="list">
    {#each navItems as item}
      <li>
        <a
          href={item.href}
          class="nav-item"
          class:active={isActive(item)}
          onclick={onclose}
        >
          <img src={item.icon} alt="" class="nav-icon" width="18" height="18" aria-hidden="true" />
          <span>{item.label}</span>
        </a>
      </li>
    {/each}
  </ul>

  <div class="settings-section">
    <span class="settings-label">Settings</span>
    <ul class="nav-list" role="list">
      {#each settingsItems as item}
        <li>
          <a
            href={item.href}
            class="nav-item"
            class:active={isActive(item)}
            onclick={onclose}
          >
            <img src={item.icon} alt="" class="nav-icon" width="18" height="18" aria-hidden="true" />
            <span>{item.label}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>

  <div class="bottom">
    <form method="POST" action="/login?/logout">
      <button type="submit" class="logout-btn">Log out</button>
    </form>
  </div>
</nav>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 200px;
    height: 100%;
    flex-shrink: 0;
    background: rgba(0, 0, 0, 0.04);
    border-right: 1px solid rgba(0, 0, 0, 0.08);
    overflow-y: auto;
  }

  .top {
    padding: 16px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-shrink: 0;
  }

  .site-name {
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 500;
    color: #1a1a1a;
  }

  .username {
    font-family: 'Lexend', sans-serif;
    font-size: 11px;
    color: rgba(0, 0, 0, 0.45);
  }

  .nav-list {
    list-style: none;
    padding: 8px;
    flex: 1;
  }

  .nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: rgba(0, 0, 0, 0.65);
    text-decoration: none;
    transition: background 120ms ease;
  }

  .nav-item:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #1a1a1a;
  }

  .nav-item.active {
    background: rgba(0, 0, 0, 0.07);
    color: #1a1a1a;
    font-weight: 500;
  }

  .nav-item.active .nav-icon {
    opacity: 0.85;
  }

  .nav-icon {
    opacity: 0.5;
    flex-shrink: 0;
  }

  .bottom {
    padding: 12px 8px;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
    flex-shrink: 0;
  }

  .logout-btn {
    width: 100%;
    padding: 8px 10px;
    background: none;
    border: none;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: #cc2200;
    text-align: left;
    cursor: pointer;
    transition: background 120ms ease;
  }

  .logout-btn:hover {
    background: rgba(204, 34, 0, 0.06);
  }

  .settings-section {
    margin-top: auto;
    padding: 8px 0 0;
    border-top: 1px solid rgba(0, 0, 0, 0.08);
  }

  .settings-label {
    display: block;
    padding: 8px 16px 4px;
    font-family: 'Lexend', sans-serif;
    font-size: 10px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.35);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
</style>
