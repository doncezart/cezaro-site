<script lang="ts">
  import { player } from '$lib/stores/player.svelte';
  import { snippetHighlights } from '$lib/music-utils';
  import type { SnippetLike } from '$lib/music-utils';

  type Props = {
    snippets: SnippetLike[];
    fullDuration: number;
    class?: string;
  };

  let { snippets, fullDuration, class: extraClass = '' }: Props = $props();

  const highlights = $derived(snippetHighlights(snippets, fullDuration));

  /**
   * Current thumb position as a fraction [0,1] of the full song.
   * Uses fullSongTimeSec (startSec + clipTimeSec) divided by fullDuration.
   */
  const thumbFrac = $derived(
    fullDuration > 0 ? Math.min(1, player.fullSongTimeSec / fullDuration) : 0,
  );

  let barEl: HTMLDivElement;
  let dragging = $state(false);

  function seekFromEvent(e: { clientX: number }): void {
    if (!barEl || !player.currentItem) return;
    const rect = barEl.getBoundingClientRect();
    const songFrac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const songSec = songFrac * fullDuration;

    // Map the full-song position to a clip-relative fraction for seekClip
    const item = player.currentItem;
    const clipDur = item.endSec - item.startSec;
    if (clipDur <= 0) return;
    const clipSec = Math.max(0, Math.min(clipDur, songSec - item.startSec));
    const clipFrac = clipSec / clipDur;
    player.seekClip(clipFrac);
  }

  function onMouseDown(e: MouseEvent): void {
    dragging = true;
    seekFromEvent(e);
  }

  function onMouseMove(e: MouseEvent): void {
    if (dragging) seekFromEvent(e);
  }

  function onMouseUp(e: MouseEvent): void {
    if (dragging) {
      seekFromEvent(e);
      dragging = false;
    }
  }
</script>

<svelte:window onmousemove={onMouseMove} onmouseup={onMouseUp} />

<div
  bind:this={barEl}
  role="slider"
  aria-label="Song progress"
  aria-valuenow={Math.round(player.fullSongTimeSec)}
  aria-valuemin={0}
  aria-valuemax={fullDuration}
  tabindex="0"
  class="progress-bar {extraClass}"
  onmousedown={onMouseDown}
  onkeydown={(e) => {
    if (e.key === 'ArrowRight') player.seekClip(Math.min(1, (player.clipTimeSec + 5) / (player.clipDurationSec || 1)));
    if (e.key === 'ArrowLeft') player.seekClip(Math.max(0, (player.clipTimeSec - 5) / (player.clipDurationSec || 1)));
  }}
>
  <!-- Track -->
  <div class="track">
    <!-- Snippet highlight regions -->
    {#each highlights as h}
      <div
        class="snippet-region"
        style="left: {h.startFrac * 100}%; width: {(h.endFrac - h.startFrac) * 100}%"
      ></div>
    {/each}
    <!-- Playhead thumb -->
    <div class="thumb" style="left: {thumbFrac * 100}%"></div>
  </div>
</div>

<style>
  .progress-bar {
    position: relative;
    width: 100%;
    height: 20px;
    display: flex;
    align-items: center;
    cursor: pointer;
    user-select: none;
  }

  .track {
    position: relative;
    width: 100%;
    height: 4px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
    overflow: visible;
  }

  .snippet-region {
    position: absolute;
    top: 0;
    height: 100%;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 2px;
    pointer-events: none;
  }

  .thumb {
    position: absolute;
    top: 50%;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: white;
    transform: translate(-50%, -50%);
    pointer-events: none;
    transition: transform 0.1s ease;
  }

  .progress-bar:hover .thumb {
    transform: translate(-50%, -50%) scale(1.3);
  }
</style>
