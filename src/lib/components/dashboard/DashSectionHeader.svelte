<script lang="ts">
  let {
    title,
    actionLabel,
    actionHref
  }: {
    title: string;
    actionLabel?: string;
    actionHref?: string;
  } = $props();
</script>

<div class="header">
  <h1 class="title">{title}</h1>
  {#if actionLabel && actionHref}
    <a href={actionHref} class="action-btn">{actionLabel}</a>
  {/if}
</div>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
    gap: 16px;
  }

  .title {
    font-family: 'Lexend', sans-serif;
    font-size: 20px;
    font-weight: 500;
    color: #1a1a1a;
  }

  .action-btn {
    padding: 8px 16px;
    background: #1a1a1a;
    color: white;
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    font-weight: 400;
    text-decoration: none;
    flex-shrink: 0;
    transition: background 150ms ease;
  }

  .action-btn:hover {
    background: #333;
  }
</style>
