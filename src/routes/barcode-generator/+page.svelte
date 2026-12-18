<script lang="ts">
  import JsBarcode from 'jsbarcode';
  import QRCode from 'qrcode-svg';
  import AppWindow from '$lib/components/AppWindow.svelte';

  type Format = 'QR' | 'CODE128' | 'CODE39' | 'EAN13' | 'UPC';

  const FORMATS: { id: Format; name: string; hint: string; error: string }[] = [
    {
      id: 'QR',
      name: 'QR code',
      hint: 'Phone cameras can scan it. Good for links and short text.',
      error: 'That is too much text for one QR code. Try a shorter link.'
    },
    {
      id: 'CODE128',
      name: 'Code 128',
      hint: 'The most common barcode. Takes letters, numbers and symbols.',
      error: 'Code 128 only takes standard keyboard characters.'
    },
    {
      id: 'CODE39',
      name: 'Code 39',
      hint: 'Capital letters, numbers, spaces and - . $ / + %',
      error: 'Code 39 only takes capital letters, numbers, spaces and - . $ / + %'
    },
    {
      id: 'EAN13',
      name: 'EAN-13',
      hint: '12 or 13 digits, like the barcodes on products in shops.',
      error: 'An EAN-13 code needs 12 or 13 digits, and a 13th digit has to be the right check digit.'
    },
    {
      id: 'UPC',
      name: 'UPC',
      hint: '11 or 12 digits, used on products in the US and Canada.',
      error: 'A UPC code needs 11 or 12 digits, and a 12th digit has to be the right check digit.'
    }
  ];

  let text = $state('');
  let format = $state<Format>('QR');
  let barcodeEl = $state<SVGSVGElement | null>(null);
  let barcodeValid = $state(true);

  const current = $derived(FORMATS.find((f) => f.id === format) ?? FORMATS[0]);
  const value = $derived(text.trim());

  function makeQr(content: string, size?: number): string {
    return new QRCode({
      content,
      padding: 2,
      width: size ?? 256,
      height: size ?? 256,
      ecl: 'M',
      join: true,
      xmlDeclaration: false,
      container: size ? 'svg' : 'svg-viewbox'
    }).svg();
  }

  // The QR code is drawn from a string; null means the text did not fit.
  const qrMarkup = $derived.by(() => {
    if (format !== 'QR' || !value) return '';
    try {
      return makeQr(value);
    } catch {
      return null;
    }
  });

  // Barcodes are drawn straight into their <svg> element.
  $effect(() => {
    if (format === 'QR' || !barcodeEl || !value) return;
    JsBarcode(barcodeEl, value, {
      format,
      width: 2,
      height: 96,
      margin: 12,
      displayValue: true,
      fontSize: 18,
      valid: (ok: boolean) => {
        barcodeValid = ok;
      }
    });
  });

  const hasCode = $derived(
    value !== '' && (format === 'QR' ? typeof qrMarkup === 'string' && qrMarkup !== '' : barcodeValid)
  );
  const showError = $derived(value !== '' && !hasCode);

  const fileName = $derived(format === 'QR' ? 'qr-code' : `barcode-${format.toLowerCase()}`);

  function svgSource(): string | null {
    if (!hasCode) return null;
    if (format === 'QR') return makeQr(value, 1024);
    if (!barcodeEl) return null;
    const clone = barcodeEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('class');
    clone.removeAttribute('aria-hidden');
    return new XMLSerializer().serializeToString(clone);
  }

  function save(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadSvg() {
    const source = svgSource();
    if (source) save(new Blob([source], { type: 'image/svg+xml' }), `${fileName}.svg`);
  }

  function downloadPng() {
    const source = svgSource();
    if (!source) return;
    const img = new Image();
    img.onload = () => {
      // QR codes are already drawn large; barcodes are scaled up so they stay sharp.
      const scale = format === 'QR' ? 1 : 4;
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => blob && save(blob, `${fileName}.png`), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  }
</script>

<svelte:head>
  <title>QR code generator — ceza.ro</title>
  <meta name="description" content="Make a QR code or a barcode from any text or link, and download it as a PNG or SVG." />
</svelte:head>

<AppWindow title="QR code generator" icon="/icons/app/qr.svg">
  <div class="tool">
    <section class="controls">
      <h1>Make a QR code or barcode</h1>
      <p class="lede">Type a link or some text. The code updates as you type, and nothing leaves your browser.</p>

      <label class="field-label" for="code-text">Text or link</label>
      <textarea
        id="code-text"
        rows="3"
        bind:value={text}
        placeholder="https://ceza.ro"
        spellcheck="false"
        autocomplete="off"
      ></textarea>

      <fieldset>
        <legend class="field-label">Type</legend>
        <div class="formats">
          {#each FORMATS as f (f.id)}
            <label class="format" class:selected={format === f.id}>
              <input type="radio" name="format" value={f.id} bind:group={format} />
              {f.name}
            </label>
          {/each}
        </div>
      </fieldset>
      <p class="hint">{current.hint}</p>
    </section>

    <section class="preview" aria-label="Your code">
      <div class="stage" class:empty={!hasCode}>
        {#if format === 'QR' && hasCode}
          <div class="qr">{@html qrMarkup}</div>
        {/if}
        <svg
          class="barcode"
          class:hidden={format === 'QR' || !hasCode}
          bind:this={barcodeEl}
          aria-hidden="true"
        ></svg>
        {#if !value}
          <p class="placeholder">Your code will show up here.</p>
        {:else if showError}
          <p class="error" role="alert">{current.error}</p>
        {/if}
      </div>

      <div class="actions">
        <button class="primary" onclick={downloadPng} disabled={!hasCode}>Download PNG</button>
        <button onclick={downloadSvg} disabled={!hasCode}>Download SVG</button>
      </div>
    </section>
  </div>
</AppWindow>

<style>
  .tool {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 40px;
    max-width: 920px;
    margin: 0 auto;
    padding: 40px 32px;
    font-family: 'Lexend', sans-serif;
    color: #0d121d;
  }

  h1 {
    font-family: 'Funnel Display', sans-serif;
    font-size: 30px;
    line-height: 1.1;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .lede {
    margin-top: 10px;
    font-size: 15px;
    line-height: 1.5;
    color: #465063;
  }

  .field-label {
    display: block;
    margin: 28px 0 8px;
    padding: 0;
    font-size: 13px;
    font-weight: 500;
    color: #2b3445;
  }

  textarea {
    display: block;
    width: 100%;
    min-height: 88px;
    padding: 12px 14px;
    border: 0;
    border-radius: 14px;
    box-shadow: var(--ui-card-shadow);
    background: #fff;
    color: inherit;
    font-size: 15px;
    line-height: 1.45;
    resize: vertical;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }

  textarea:focus {
    outline: none;
    box-shadow: 0 0 0 1px #2a6df4, 0 0 0 4px rgba(42, 109, 244, 0.18);
  }

  fieldset {
    border: 0;
    padding: 0;
    margin: 24px 0 0;
    min-width: 0;
  }

  /* A legend ignores its top margin, so the fieldset carries the gap. */
  legend.field-label {
    margin: 0 0 8px;
  }

  /* Segmented control: one track, the chosen type on a white thumb. */
  .formats {
    display: flex;
    gap: 2px;
    padding: 3px;
    border-radius: 12px;
    background: var(--ui-fill-hover);
  }

  .format {
    position: relative;
    flex: 1;
    padding: 7px 6px;
    border-radius: 9px;
    font-size: 13px;
    text-align: center;
    white-space: nowrap;
    color: var(--ui-muted);
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
  }

  .format:hover {
    color: var(--ui-ink);
  }

  .format.selected {
    background: #fff;
    color: var(--ui-ink);
    font-weight: 500;
    box-shadow: 0 1px 2px rgba(18, 21, 28, 0.12), 0 0 0 0.5px rgba(18, 21, 28, 0.06);
  }

  .format input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .format:has(input:focus-visible) {
    outline: 2px solid #2a6df4;
    outline-offset: 2px;
  }

  .hint {
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.5;
    color: #5b6578;
  }

  .preview {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .stage {
    display: grid;
    place-items: center;
    min-height: 320px;
    padding: 24px;
    border-radius: 24px;
    background: #fff;
    box-shadow: inset 0 0 0 1px #e3e8ef, 0 12px 32px rgba(13, 18, 29, 0.08);
  }

  .stage.empty {
    background: #f4f6fa;
    box-shadow: inset 0 0 0 1px #e3e8ef;
  }

  .qr {
    width: min(260px, 100%);
    aspect-ratio: 1;
  }

  .qr :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .barcode {
    max-width: 100%;
    height: auto;
  }

  .barcode.hidden {
    display: none;
  }

  .placeholder,
  .error {
    max-width: 280px;
    font-size: 14px;
    line-height: 1.5;
    text-align: center;
  }

  .placeholder {
    color: #6b7487;
  }

  .error {
    color: #b42318;
  }

  .actions {
    display: flex;
    gap: 10px;
  }

  .actions button {
    flex: 1;
    height: 46px;
    border: 0;
    border-radius: 14px;
    background: #eef1f6;
    color: #0d121d;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background 150ms ease, opacity 150ms ease;
  }

  .actions button:hover:not(:disabled) {
    background: #e2e7ef;
  }

  .actions button.primary {
    background: #0d121d;
    color: #fff;
  }

  .actions button.primary:hover:not(:disabled) {
    background: #252c3a;
  }

  .actions button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  @media (max-width: 760px) {
    .tool {
      grid-template-columns: minmax(0, 1fr);
      gap: 28px;
      padding: 28px 20px;
    }

    h1 {
      font-size: 26px;
    }

    .stage {
      min-height: 260px;
    }

    .format {
      padding: 7px 2px;
      font-size: 12px;
    }
  }
</style>
