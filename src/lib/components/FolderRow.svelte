<script lang="ts">
  /** One app inside an open desktop folder: its icon, its name and what it does. */
  import IcoImg from './IcoImg.svelte';

  let {
    icon,
    label,
    description,
    href,
    external = false
  }: {
    icon: string;
    label: string;
    description?: string;
    href: string;
    external?: boolean;
  } = $props();
</script>

<a
  class="row"
  {href}
  target={external ? '_blank' : undefined}
  rel={external ? 'noopener noreferrer' : undefined}
>
  <IcoImg src={icon} cls="row-icon" width={56} height={56} />
  <span class="text">
    <span class="name">{label}</span>
    {#if description}
      <span class="description">{description}</span>
    {/if}
  </span>
</a>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px;
    border-radius: 20px;
    color: #fff;
    text-decoration: none;
    transition: background 150ms ease;
  }

  .row:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  .row:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.7);
    outline-offset: -2px;
    border-radius: 20px;
  }

  .row :global(.row-icon) {
    width: 56px;
    height: 56px;
    flex: none;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.32));
  }

  .text {
    min-width: 0;
  }

  .name {
    display: block;
    font-size: 16px;
    line-height: 21px;
    font-weight: 500;
  }

  .description {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 18px;
    color: rgba(255, 255, 255, 0.86);
  }
</style>
