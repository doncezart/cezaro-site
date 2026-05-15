<script lang="ts">
  /**
   * Renders an icon that is either:
   *   - a file path  ("/icons/discord.svg")  → <img>
   *   - an Iconify name ("fa-brands:discord") → <Icon> from @iconify/svelte
   *
   * Pass `class` via the `cls` prop (Svelte doesn't forward class on components by default).
   */
  import Icon from '@iconify/svelte';

  let {
    src,
    cls = '',
    width = 40,
    height = 40,
    alt = ''
  }: {
    src: string;
    cls?: string;
    width?: number;
    height?: number;
    alt?: string;
  } = $props();

  const isPath = $derived(src.startsWith('/'));
</script>

{#if isPath}
  <img {src} {alt} class={cls} width={width} height={height} aria-hidden={alt ? undefined : 'true'} />
{:else}
  <Icon icon={src} class={cls} {width} {height} aria-hidden={alt ? undefined : 'true'} />
{/if}
