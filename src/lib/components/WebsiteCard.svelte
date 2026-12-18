<script lang="ts">
  /** One site in the "My websites & projects" menu, dressed in that site's own look. */
  import type { Website } from '$lib/types/desktop';

  let { site }: { site: Website } = $props();
</script>

<a class="card {site.theme}" href={site.url} target="_blank" rel="noopener noreferrer">
  <span class="text">
    {#if site.theme === 'doncezart'}
      <img class="logo" src="/sites/doncezart-logo.svg" alt={site.name} width="156" height="12" />
    {:else if site.theme === 'pandami'}
      <span class="name">
        <svg class="mark" viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="#fff" />
          <circle cx="16" cy="16" r="9.5" fill="none" stroke="#2A48F5" stroke-opacity=".35" />
          <circle cx="16" cy="16" r="5" fill="#2A48F5" />
        </svg>
        {site.name}
      </span>
    {:else if site.theme === 'cameretrafic'}
      <span class="name">
        <span class="dot" aria-hidden="true"></span>
        <span>Camere<span class="red">Trafic</span></span>
      </span>
    {:else if site.theme === 'umami'}
      <span class="name">
        <img class="mark" src="/sites/umami-logo.svg" alt="" width="22" height="20" />
        umami
      </span>
    {:else}
      <span class="name">{site.name}</span>
    {/if}
    <span class="description">{site.description}</span>
  </span>
  <svg class="arrow" viewBox="0 0 256 256" width="18" height="18" aria-hidden="true">
    <path
      d="M204 64v104a12 12 0 0 1-24 0V93L72.5 200.5a12 12 0 0 1-17-17L163 76H88a12 12 0 0 1 0-24h104a12 12 0 0 1 12 12Z"
      fill="currentColor"
    />
  </svg>
</a>

<style>
  .card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 88px;
    padding: 0 20px;
    border-radius: 22px;
    overflow: hidden;
    text-decoration: none;
    color: #fff;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12), 0 10px 30px rgba(0, 0, 0, 0.35);
    transition: transform 180ms var(--ease-out);
  }

  @media (hover: hover) {
    .card:hover {
      transform: translateY(-2px);
    }
  }

  .card:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }

  .text {
    display: block;
    min-width: 0;
  }

  .description {
    display: block;
    margin-top: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    line-height: 17px;
  }

  .arrow {
    flex: none;
  }

  .name {
    display: flex;
    align-items: center;
  }

  /* Each site keeps its own colours and type. */
  .doncezart {
    background:
      radial-gradient(42% 190% at 100% 100%, #ff6a24 0%, #c81400 36%, rgba(60, 4, 0, 0.6) 72%, transparent 100%),
      #000;
  }

  .logo {
    display: block;
    width: 156px;
    height: auto;
  }

  .designerultau {
    background: linear-gradient(155deg, #eef1f8, #cfd8e8);
    color: #0c111c;
    box-shadow: inset 0 1px 0 #fff, 0 10px 30px rgba(0, 0, 0, 0.3);
  }

  .designerultau .name {
    font-family: 'Funnel Display', sans-serif;
    font-weight: 700;
    font-size: 21px;
    line-height: 18px;
    letter-spacing: -0.03em;
  }

  .pandami {
    background: #2a48f5;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14), 0 10px 30px rgba(0, 0, 0, 0.3);
  }

  .pandami .name {
    gap: 8px;
    font-family: 'Geist', 'Lexend', sans-serif;
    font-weight: 500;
    font-size: 21px;
    line-height: 22px;
    letter-spacing: -0.02em;
  }

  .mark {
    display: block;
    flex: none;
  }

  .cameretrafic {
    background: #0d1117;
  }

  .cameretrafic .name {
    gap: 9px;
    font-family: 'Inter', 'Lexend', sans-serif;
    font-weight: 600;
    font-size: 20px;
    line-height: 22px;
    letter-spacing: -0.03em;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ef4444;
    flex: none;
  }

  .red {
    color: #f0504f;
  }

  .umami {
    background: #fff;
    color: #000;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06), 0 10px 30px rgba(0, 0, 0, 0.3);
  }

  .umami .name {
    gap: 8px;
    font-family: 'Inter', 'Lexend', sans-serif;
    font-weight: 700;
    font-size: 21px;
    line-height: 22px;
    letter-spacing: -0.03em;
  }

  .umami .description {
    color: #3a3a3a;
  }

  .plain {
    background: rgba(255, 255, 255, 0.09);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  .plain .name {
    font-family: 'Funnel Display', sans-serif;
    font-weight: 600;
    font-size: 20px;
    line-height: 22px;
    letter-spacing: -0.02em;
  }

  @media (max-width: 640px) {
    .card {
      height: 80px;
      gap: 10px;
      padding: 0 16px;
    }

    .description {
      font-size: 12.5px;
    }
  }
</style>
