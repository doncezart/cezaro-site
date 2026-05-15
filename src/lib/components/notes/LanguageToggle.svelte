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

<div class="lang-toggle" role="navigation" aria-label="Language switcher">
  {#each languages as lang (lang.code)}
    {#if lang.code === currentLang}
      <span class="lang-pill lang-pill--active" aria-current="true">
        {lang.code.toUpperCase()}
      </span>
    {:else if hasTranslation(lang.code)}
      <a class="lang-pill" href={hrefFor(lang.code)}>
        {lang.code.toUpperCase()}
      </a>
    {:else}
      <span class="lang-pill lang-pill--disabled" aria-disabled="true" title="No translation">
        {lang.code.toUpperCase()}
      </span>
    {/if}
  {/each}
</div>

<style>
  .lang-toggle {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .lang-pill {
    font-family: Lexend, sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 20px;
    background: rgba(0, 0, 0, 0.06);
    color: rgba(0, 0, 0, 0.55);
    text-decoration: none;
    transition: background 0.15s;
    letter-spacing: 0.04em;
  }
  .lang-pill:hover {
    background: rgba(0, 0, 0, 0.12);
    color: #000;
  }
  .lang-pill--active {
    background: #000;
    color: #fff;
  }
  .lang-pill--disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
