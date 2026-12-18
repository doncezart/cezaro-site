<script lang="ts">
  let {
    languages,
    currentLang,
    otherTranslations = [],
  }: {
    languages: { code: string; name: string }[];
    currentLang: string;
    otherTranslations?: { lang: string; slug: string }[];
  } = $props();

  function hrefFor(code: string): string {
    if (code === currentLang) return '#';
    const sibling = otherTranslations.find((t) => t.lang === code);
    return sibling ? `/notes/${code}/${sibling.slug}` : `/notes/${code}`;
  }

  function hasTranslation(code: string): boolean {
    if (code === currentLang) return true;
    return otherTranslations.some((t) => t.lang === code);
  }
</script>

<div class="segmented lang-toggle" role="navigation" aria-label="Language">
  {#each languages as lang (lang.code)}
    {#if lang.code === currentLang}
      <span class="segment" aria-current="true" title={lang.name}>{lang.code.toUpperCase()}</span>
    {:else if hasTranslation(lang.code)}
      <a class="segment" href={hrefFor(lang.code)} title={lang.name}>{lang.code.toUpperCase()}</a>
    {:else}
      <span class="segment" aria-disabled="true" title="No {lang.name} version">{lang.code.toUpperCase()}</span>
    {/if}
  {/each}
</div>

<style>
  .lang-toggle {
    display: flex;
  }

  .lang-toggle .segment {
    flex: 1;
    letter-spacing: 0.02em;
  }
</style>
