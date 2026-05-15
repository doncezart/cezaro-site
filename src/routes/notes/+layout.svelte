<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

{@render children()}

<style>
  /* ── Prose: applied to .note-body injected HTML ─────────────────────────── */
  :global(.note-body) {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    line-height: 1.75;
    color: #111;
    max-width: 680px;
  }
  :global(.note-body h1),
  :global(.note-body h2),
  :global(.note-body h3),
  :global(.note-body h4) {
    font-family: 'Funnel Display', Lexend, sans-serif;
    font-weight: 600;
    line-height: 1.3;
    margin-top: 2em;
    margin-bottom: 0.5em;
    color: #000;
  }
  :global(.note-body h1) { font-size: 28px; }
  :global(.note-body h2) { font-size: 22px; }
  :global(.note-body h3) { font-size: 18px; }
  :global(.note-body p)  { margin-bottom: 1em; }
  :global(.note-body ul),
  :global(.note-body ol) {
    padding-left: 1.5em;
    margin-bottom: 1em;
  }
  :global(.note-body li) { margin-bottom: 0.25em; }
  :global(.note-body blockquote) {
    border-left: 3px solid rgba(0, 0, 0, 0.15);
    padding-left: 1em;
    color: rgba(0, 0, 0, 0.55);
    margin: 1.5em 0;
  }
  :global(.note-body code) {
    font-size: 0.875em;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 3px;
    padding: 2px 5px;
  }
  :global(.note-body pre) {
    background: #f6f8fa;
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    margin-bottom: 1.5em;
  }
  :global(.note-body pre code) {
    background: none;
    padding: 0;
    font-size: 14px;
    line-height: 1.6;
  }
  :global(.note-body table) {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 1.5em;
    font-size: 14px;
  }
  :global(.note-body th),
  :global(.note-body td) {
    border: 1px solid rgba(0, 0, 0, 0.12);
    padding: 6px 12px;
    text-align: left;
  }
  :global(.note-body th) {
    background: rgba(0, 0, 0, 0.04);
    font-weight: 600;
  }
  :global(.note-body hr) {
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.1);
    margin: 2em 0;
  }
  :global(.note-body a) {
    color: #000;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  :global(.note-body .heading-anchor) {
    opacity: 0;
    margin-left: 6px;
    text-decoration: none;
    font-size: 0.8em;
    color: rgba(0, 0, 0, 0.3);
    transition: opacity 0.15s;
  }
  :global(.note-body h2:hover .heading-anchor),
  :global(.note-body h3:hover .heading-anchor) {
    opacity: 1;
  }

  /* ── Download block ──────────────────────────────────────────────────────── */
  :global(.download-block) {
    display: flex;
    align-items: center;
    gap: 12px;
    background: rgba(255, 255, 255, 0.75);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 10px;
    padding: 14px 18px;
    text-decoration: none;
    color: #111;
    margin: 1.5em 0;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    transition: box-shadow 0.15s, transform 0.15s;
  }
  :global(.download-block::before) {
    content: '⬇';
    font-size: 20px;
    flex-shrink: 0;
  }
  :global(.download-block:hover) {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-1px);
  }
  :global(.download-block__label) {
    font-weight: 600;
    font-size: 14px;
    flex: 1;
  }
  :global(.download-block__filename) {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
    font-family: monospace;
  }
</style>
