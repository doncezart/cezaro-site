<!-- src/lib/components/media/MediaUploader.svelte -->
<script lang="ts">
  /**
   * MediaUploader
   *
   * Manages file selection + direct-to-R2 upload via pre-signed URL.
   *
   * Props:
   *   onUploaded(results) — called once all files are uploaded.
   *     results: Array<{ key: string; publicUrl: string; contentType: string; filename: string }>
   *   onYoutube(youtubeInput) — called when YouTube mode is submitted.
   *     youtubeInput: string (URL or ID)
   *
   * The parent form should NOT have enctype="multipart/form-data" — no file bytes go
   * through SvelteKit. The parent renders hidden inputs with the resolved publicUrl/key
   * values after onUploaded fires.
   */

  type UploadResult = {
    key: string;
    publicUrl: string;
    contentType: string;
    filename: string;
  };

  let {
    onUploaded,
    onYoutube,
  }: {
    onUploaded: (results: UploadResult[]) => void;
    onYoutube: (input: string) => void;
  } = $props();

  let useYoutube = $state(false);
  let youtubeInput = $state('');
  let youtubeThumbnail = $state<string | null>(null);
  let selectedFiles = $state<File[]>([]);
  let dragOver = $state(false);
  let uploading = $state(false);
  let uploadProgress = $state(0); // 0–100
  let uploadError = $state<string | null>(null);

  // Derived media type from selected files
  let detectedType = $derived.by(() => {
    if (selectedFiles.length === 0) return null;
    const first = selectedFiles[0];
    if (first.type.startsWith('video/')) return 'video';
    if (selectedFiles.length > 1) return 'carousel';
    return 'image';
  });

  // Parse YouTube ID for thumbnail preview
  function parseYoutubeId(input: string): string | null {
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    try {
      const url = new URL(trimmed);
      if (url.hostname.includes('youtube.com')) return url.searchParams.get('v');
      if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('?')[0];
    } catch { /* invalid URL */ }
    return null;
  }

  $effect(() => {
    const id = parseYoutubeId(youtubeInput);
    youtubeThumbnail = id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null;
  });

  function handleFileInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    addFiles(Array.from(input.files ?? []));
  }

  function handleDrop(e: DragEvent): void {
    e.preventDefault();
    dragOver = false;
    addFiles(Array.from(e.dataTransfer?.files ?? []));
  }

  function addFiles(files: File[]): void {
    if (files.length === 0) return;
    const isVideo = files[0].type.startsWith('video/');
    if (isVideo) {
      // Only one video at a time
      selectedFiles = [files[0]];
    } else {
      // Multiple images allowed (carousel)
      selectedFiles = [...selectedFiles, ...files.filter((f) => !f.type.startsWith('video/'))];
    }
    uploadError = null;
  }

  function removeFile(index: number): void {
    selectedFiles = selectedFiles.filter((_, i) => i !== index);
  }

  function clearAll(): void {
    selectedFiles = [];
    uploadError = null;
    uploadProgress = 0;
  }

  /** Upload a single file via presign + XHR, returns publicUrl/key. */
  async function uploadFile(file: File, progressCallback: (pct: number) => void): Promise<UploadResult> {
    // 1. Get presigned URL
    const res = await fetch('/api/media/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, contentType: file.type, contentLength: file.size }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Presign failed: ${text}`);
    }

    const { presignedUrl, key, publicUrl } = await res.json() as {
      presignedUrl: string;
      key: string;
      publicUrl: string;
    };

    // 2. Upload directly to R2 via XHR (for progress)
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', presignedUrl);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          progressCallback(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Upload failed: HTTP ${xhr.status}`));
      };
      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.send(file);
    });

    return { key, publicUrl, contentType: file.type, filename: file.name };
  }

  async function handleUploadClick(): Promise<void> {
    if (selectedFiles.length === 0) return;
    uploading = true;
    uploadError = null;
    uploadProgress = 0;

    try {
      const results: UploadResult[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const result = await uploadFile(file, (pct) => {
          // Overall progress: each file is equal weight
          uploadProgress = Math.round(((i + pct / 100) / selectedFiles.length) * 100);
        });
        results.push(result);
      }
      uploadProgress = 100;
      onUploaded(results);
    } catch (err) {
      uploadError = err instanceof Error ? err.message : 'Upload failed';
    } finally {
      uploading = false;
    }
  }

  function handleYoutubeSubmit(): void {
    const trimmed = youtubeInput.trim();
    if (!trimmed) return;
    onYoutube(trimmed);
  }
</script>

<div class="uploader">
  <!-- Toggle row -->
  <div class="toggle-row">
    <button
      class="toggle-btn"
      class:toggle-btn--active={!useYoutube}
      onclick={() => { useYoutube = false; }}
      type="button"
    >Upload file</button>
    <button
      class="toggle-btn"
      class:toggle-btn--active={useYoutube}
      onclick={() => { useYoutube = true; clearAll(); }}
      type="button"
    >YouTube URL</button>
  </div>

  {#if useYoutube}
    <!-- YouTube mode -->
    <div class="youtube-section">
      <label class="field-label">
        YouTube URL or video ID
        <input
          type="text"
          class="text-input"
          bind:value={youtubeInput}
          placeholder="https://youtu.be/... or video ID"
        />
      </label>
      {#if youtubeThumbnail}
        <div class="yt-preview">
          <img src={youtubeThumbnail} alt="YouTube thumbnail preview" class="yt-thumb" />
          <button class="confirm-btn" onclick={handleYoutubeSubmit} type="button">
            Use this video
          </button>
        </div>
      {/if}
    </div>
  {:else}
    <!-- File upload mode -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="dropzone"
      class:dropzone--over={dragOver}
      ondragover={(e) => { e.preventDefault(); dragOver = true; }}
      ondragleave={() => (dragOver = false)}
      ondrop={handleDrop}
    >
      {#if selectedFiles.length === 0}
        <div class="dropzone-inner">
          <span class="dropzone-icon">📂</span>
          <p class="dropzone-text">Drag files here or <label class="file-label">browse<input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" onchange={handleFileInput} class="file-input" /></label></p>
          <p class="dropzone-hint">Images (jpg, png, webp, gif, avif) or one video (mp4, webm, mov). Multiple images = carousel.</p>
        </div>
      {:else}
        <div class="file-list">
          {#each selectedFiles as file, i}
            <div class="file-row">
              <span class="file-icon">{file.type.startsWith('video/') ? '🎬' : '🖼'}</span>
              <span class="file-name">{file.name}</span>
              <span class="file-size">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
              {#if !uploading}
                <button class="remove-btn" onclick={() => removeFile(i)} type="button" aria-label="Remove">✕</button>
              {/if}
            </div>
          {/each}
          {#if !uploading}
            <label class="add-more-label">
              + Add more images
              <input type="file" multiple accept="image/*" onchange={handleFileInput} class="file-input" />
            </label>
          {/if}
        </div>

        {#if detectedType}
          <p class="detected-type">Type detected: <strong>{detectedType}</strong></p>
        {/if}
      {/if}
    </div>

    {#if uploadError}
      <p class="upload-error">{uploadError}</p>
    {/if}

    {#if uploading}
      <div class="progress-wrap">
        <progress value={uploadProgress} max="100" class="progress-bar"></progress>
        <span class="progress-label">{uploadProgress}%</span>
      </div>
    {:else if selectedFiles.length > 0}
      <button class="upload-btn" onclick={handleUploadClick} type="button">
        Upload {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''}
      </button>
    {/if}
  {/if}
</div>

<style>
  .uploader { display: flex; flex-direction: column; gap: 12px; }
  .toggle-row { display: flex; gap: 4px; }
  .toggle-btn {
    font-family: Lexend, sans-serif;
    font-size: 12px;
    padding: 5px 14px;
    border-radius: 6px;
    border: 1px solid rgba(0,0,0,0.15);
    background: transparent;
    cursor: pointer;
    color: rgba(0,0,0,0.6);
  }
  .toggle-btn--active { background: #1a1a1a; color: #fff; border-color: #1a1a1a; }

  .youtube-section { display: flex; flex-direction: column; gap: 10px; }
  .field-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.55); display: flex; flex-direction: column; gap: 4px; }
  .text-input { padding: 8px 10px; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px; font-family: Lexend, sans-serif; font-size: 13px; }
  .yt-preview { display: flex; align-items: center; gap: 12px; }
  .yt-thumb { width: 120px; height: 68px; object-fit: cover; border-radius: 6px; }
  .confirm-btn { padding: 6px 14px; border-radius: 6px; background: #1a1a1a; color: #fff; border: none; font-family: Lexend, sans-serif; font-size: 12px; cursor: pointer; }

  .dropzone {
    border: 2px dashed rgba(0,0,0,0.15);
    border-radius: 8px;
    padding: 20px;
    transition: border-color 0.15s, background 0.15s;
  }
  .dropzone--over { border-color: #1a1a1a; background: rgba(0,0,0,0.03); }
  .dropzone-inner { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .dropzone-icon { font-size: 32px; }
  .dropzone-text { font-family: Lexend, sans-serif; font-size: 13px; color: rgba(0,0,0,0.6); margin: 0; }
  .dropzone-hint { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.35); margin: 0; text-align: center; }
  .file-label { color: #1a1a1a; text-decoration: underline; cursor: pointer; }
  .file-input { display: none; }

  .file-list { display: flex; flex-direction: column; gap: 6px; }
  .file-row { display: flex; align-items: center; gap: 8px; font-family: Lexend, sans-serif; font-size: 12px; }
  .file-icon { font-size: 14px; }
  .file-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #1a1a1a; }
  .file-size { color: rgba(0,0,0,0.4); flex-shrink: 0; }
  .remove-btn { width: 20px; height: 20px; border-radius: 50%; border: none; background: rgba(0,0,0,0.08); cursor: pointer; font-size: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .add-more-label { font-family: Lexend, sans-serif; font-size: 11px; color: rgba(0,0,0,0.45); cursor: pointer; text-decoration: underline; }

  .detected-type { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.5); margin: 6px 0 0; }
  .upload-error { font-family: Lexend, sans-serif; font-size: 12px; color: #c53030; margin: 0; }

  .progress-wrap { display: flex; align-items: center; gap: 10px; }
  .progress-bar { flex: 1; height: 6px; border-radius: 3px; accent-color: #1a1a1a; }
  .progress-label { font-family: Lexend, sans-serif; font-size: 12px; color: rgba(0,0,0,0.5); width: 36px; }

  .upload-btn {
    padding: 8px 18px;
    background: #1a1a1a;
    color: #fff;
    border: none;
    border-radius: 6px;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    cursor: pointer;
    align-self: flex-start;
  }
  .upload-btn:hover { background: #000; }
</style>
