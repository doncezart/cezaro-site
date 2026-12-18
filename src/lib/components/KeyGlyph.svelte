<script lang="ts">
  /**
   * Keycap legends: the glyph from the matching dock icon, printed in ink on
   * the cap.
   *
   * The paths and transforms are copied verbatim from `static/icons/*.svg`,
   * which are the app tiles the dock buttons use, so the symbols on the keys
   * are the same shapes the dock shows. Only the tile's coloured rounded-square
   * background is left out; the glyphs are re-filled with `currentColor` so the
   * cap decides the ink.
   *
   * The 60x60 viewBox is the tiles' own, so the copied coordinates need no
   * conversion.
   */
  let { glyph }: { glyph: string } = $props();
</script>

<svg class="key-glyph" viewBox="0 0 60 60" aria-hidden="true">
  {#if glyph === 'notes'}
    <!-- From notes.svg: the four text lines -->
    <g fill="currentColor">
      <rect x="14" y="16" width="32" height="4" rx="2" />
      <rect x="14" y="24" width="26" height="3.5" rx="1.75" />
      <rect x="14" y="31" width="28" height="3.5" rx="1.75" />
      <rect x="14" y="38" width="20" height="3.5" rx="1.75" />
    </g>
  {:else if glyph === 'photos'}
    <!-- From photos.svg: stacked photos, back frame and front frame -->
    <g transform="translate(8,8) scale(0.171875)" fill="currentColor">
      <path
        d="M160,88a16,16,0,1,1,16,16A16,16,0,0,1,160,88Zm76-32V160a20,20,0,0,1-20,20H204v20a20,20,0,0,1-20,20H40a20,20,0,0,1-20-20V88A20,20,0,0,1,40,68H60V56A20,20,0,0,1,80,36H216A20,20,0,0,1,236,56ZM180,180H80a20,20,0,0,1-20-20V92H44V196H180Zm-21.66-24L124,121.66,89.66,156ZM212,60H84v67.72l25.86-25.86a20,20,0,0,1,28.28,0L192.28,156H212Z"
      />
    </g>
  {:else if glyph === 'music'}
    <!-- From music.svg: the double note -->
    <g transform="translate(8,8) scale(0.171875)" fill="currentColor">
      <path
        d="M211.45,52.51l-80-24A12,12,0,0,0,116,40V140.22A52,52,0,1,0,140,184V104.13l64.55,19.36A12,12,0,0,0,220,112V64A12,12,0,0,0,211.45,52.51ZM88,212a28,28,0,1,1,28-28A28,28,0,0,1,88,212ZM196,95.87l-56-16.8V56.13l56,16.8Z"
      />
    </g>
  {:else if glyph === 'tools'}
    <!-- From tools.svg: the wrench -->
    <g transform="translate(8,8) scale(0.171875)" fill="currentColor">
      <path
        d="M230.47,67.5a12,12,0,0,0-19.26-4.32L172.43,99l-12.68-2.72L157,83.57l35.79-38.78a12,12,0,0,0-4.32-19.26A76.07,76.07,0,0,0,88.41,121.64L30.92,174.18a4.68,4.68,0,0,0-.39.38,36,36,0,0,0,50.91,50.91l.38-.39,52.54-57.49A76.05,76.05,0,0,0,230.47,67.5ZM160,148a51.5,51.5,0,0,1-23.35-5.52,12,12,0,0,0-14.26,2.62L64.31,208.66a12,12,0,0,1-17-17l63.55-58.07a12,12,0,0,0,2.62-14.26A51.5,51.5,0,0,1,108,96a52.06,52.06,0,0,1,52-52h.89L135.17,71.87a12,12,0,0,0-2.91,10.65l5.66,26.35a12,12,0,0,0,9.21,9.21l26.35,5.66a12,12,0,0,0,10.65-2.91L212,95.12c0,.3,0,.59,0,.89A52.06,52.06,0,0,1,160,148Z"
      />
    </g>
  {:else if glyph === 'mail'}
    <!-- From mail.svg: the envelope -->
    <g transform="translate(8,8) scale(0.171875)" fill="currentColor">
      <path
        d="M224,44H32A12,12,0,0,0,20,56V192a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A12,12,0,0,0,224,44Zm-96,83.72L62.85,68h130.3ZM92.79,128,44,172.72V83.28Zm17.76,16.28,9.34,8.57a12,12,0,0,0,16.22,0l9.34-8.57L193.15,188H62.85ZM163.21,128,212,83.28v89.44Z"
      />
    </g>
  {/if}
</svg>

<style>
  /* Flat ink legend, as printed on a white Apple key. Scaled with the 40px cap
     it sits on. */
  .key-glyph {
    width: 28px;
    height: 28px;
    display: block;
    color: #1d1d1f;
  }
</style>
