<script lang="ts">
  import AppWindow from '$lib/components/AppWindow.svelte';
  import DashboardSidebar from '$lib/components/dashboard/DashboardSidebar.svelte';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();

  let sidebarOpen = $state(false);
</script>

<AppWindow title="Dashboard" icon="/icons/profile.svg" scrollable={false}>
  <div class="shell">
    <!-- Desktop sidebar — hidden on mobile via CSS -->
    <div class="sidebar-wrap">
      <DashboardSidebar username={data.user.username} />
    </div>

    <!-- Content area -->
    <div class="content-area">
      <!-- Mobile nav trigger -->
      <button
        class="menu-btn"
        onclick={() => (sidebarOpen = true)}
        aria-label="Open navigation"
        aria-expanded={sidebarOpen}
        aria-controls="dashboard-mobile-nav"
      >
        <span></span><span></span><span></span>
      </button>

      <div class="content-inner">
        {@render children()}
      </div>
    </div>
  </div>

  <!-- Mobile sidebar overlay — rendered at layout level so it covers full AppWindow body -->
  {#if sidebarOpen}
    <div class="mobile-overlay" id="dashboard-mobile-nav" role="dialog" aria-modal="true" aria-label="Navigation">
      <button
        class="overlay-backdrop"
        onclick={() => (sidebarOpen = false)}
        tabindex="-1"
        aria-hidden="true"
      ></button>
      <div class="overlay-panel">
        <DashboardSidebar
          username={data.user.username}
          onclose={() => (sidebarOpen = false)}
        />
      </div>
    </div>
  {/if}
</AppWindow>

<style>
  /* ── Shell ────────────────────────────────────────────────────────── */
  .shell {
    display: flex;
    height: 100%;
    overflow: hidden;
  }

  /* ── Desktop sidebar ──────────────────────────────────────────────── */
  .sidebar-wrap {
    height: 100%;
    flex-shrink: 0;
  }

  /* ── Content area ─────────────────────────────────────────────────── */
  .content-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.65);
    position: relative;
  }

  .content-inner {
    position: relative;
    flex: 1;
    overflow-y: auto;
    padding: 32px;
    padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin, 16px) * 2 + 64px);
  }

  /* ── Mobile hamburger ─────────────────────────────────────────────── */
  .menu-btn {
    display: none;
    flex-direction: column;
    gap: 4px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 12px 16px;
    flex-shrink: 0;
    align-self: flex-start;
  }

  .menu-btn span {
    display: block;
    width: 18px;
    height: 2px;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 1px;
  }

  /* ── Mobile overlay ───────────────────────────────────────────────── */
  .mobile-overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
  }

  .overlay-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    border: none;
    cursor: default;
  }

  .overlay-panel {
    position: relative;
    z-index: 1;
    height: 100%;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.15);
    animation: slide-in 220ms var(--ease-out) both;
  }

  @keyframes slide-in {
    from { transform: translateX(-100%); }
    to   { transform: translateX(0); }
  }

  /* ── Mobile breakpoint ────────────────────────────────────────────── */
  @media (max-width: 640px) {
    .sidebar-wrap {
      display: none;
    }

    .menu-btn {
      display: flex;
    }

    .content-inner {
      padding: 16px;
      padding-bottom: calc(var(--taskbar-height) + var(--taskbar-margin, 16px) * 2 + 48px);
    }
  }
</style>
