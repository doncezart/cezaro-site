<script lang="ts">
  import StatCard from '$lib/components/dashboard/StatCard.svelte';
  import DashSectionHeader from '$lib/components/dashboard/DashSectionHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Dashboard — ceza.ro</title></svelte:head>

<DashSectionHeader title="Overview" />

<div class="stats-row">
  <StatCard label="Posts" value={data.counts.posts} />
  <StatCard label="Media" value={data.counts.media} />
  <StatCard label="Songs" value={data.counts.songs} />
  <StatCard label="Wallpapers" value={data.counts.wallpapers} />
</div>

<section class="quick-actions">
  <h2 class="section-label">Quick Actions</h2>
  <div class="actions-row">
    <a href="/dashboard/notes/new" class="action">New post</a>
    <a href="/dashboard/media" class="action">Upload media</a>
    <a href="/dashboard/music/new" class="action">Add song</a>
  </div>
</section>

<style>
  .stats-row {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 40px;
  }

  .quick-actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .section-label {
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 400;
    color: rgba(0, 0, 0, 0.45);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .actions-row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .action {
    padding: 10px 18px;
    background: rgba(0, 0, 0, 0.05);
    border: 1px solid rgba(0, 0, 0, 0.09);
    border-radius: 8px;
    font-family: 'Lexend', sans-serif;
    font-size: 13px;
    color: #1a1a1a;
    text-decoration: none;
    transition: background 120ms ease;
  }

  .action:hover {
    background: rgba(0, 0, 0, 0.09);
  }
</style>
