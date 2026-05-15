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
    { href: '/dashboard/media',   label: 'Media',    icon: '/icons/photos.svg'              },
    { href: '/dashboard/music',   label: 'Music',    icon: '/icons/music.svg'               },
    { href: '/dashboard/desktop', label: 'Desktop',  icon: '/icons/home.svg'                },
  ];

  const notesSubItems = [
    { href: '/dashboard/notes',             label: 'All Notes',  exact: true },
    { href: '/dashboard/notes/categories',  label: 'Categories'              },
    { href: '/dashboard/settings/languages', label: 'Languages'              },
  ];

  let notesOpen = $derived(page.url.pathname.startsWith('/dashboard/notes') || page.url.pathname.startsWith('/dashboard/settings/languages'));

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

    <!-- Notes with expandable sub-menu -->
    <li>
      <a
        href="/dashboard/notes"
        class="nav-item"
        class:active={page.url.pathname.startsWith('/dashboard/notes')}
        onclick={onclose}
      >
        <img src="/icons/notes.svg" alt="" class="nav-icon" width="18" height="18" aria-hidden="true" />
        <span>Notes</span>
        <span class="chevron" class:chevron--open={notesOpen}>›</span>
      </a>

      {#if notesOpen}
        <ul class="sub-list" role="list">
          {#each notesSubItems as sub}
            <li>
              <a
                href={sub.href}
                class="sub-item"
                class:active={isActive(sub)}
                onclick={onclose}
              >{sub.label}</a>
            </li>
          {/each}
        </ul>
      {/if}
    </li>
  </ul>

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
    margin: 0;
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

  .chevron {
    margin-left: auto;
    font-size: 16px;
    color: rgba(0,0,0,0.3);
    line-height: 1;
    transition: transform 0.15s;
    display: inline-block;
    transform: rotate(0deg);
  }
  .chevron--open {
    transform: rotate(90deg);
  }

  /* Sub-menu */
  .sub-list {
    list-style: none;
    margin: 0 0 4px 0;
    padding: 0 0 0 28px;
  }
  .sub-item {
    display: block;
    padding: 5px 10px;
    border-radius: 6px;
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.55);
    text-decoration: none;
    transition: background 120ms ease;
  }
  .sub-item:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #1a1a1a;
  }
  .sub-item.active {
    color: #1a1a1a;
    font-weight: 500;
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
</style>
