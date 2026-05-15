<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';

  let {
    initialContent = '',
    onUpdate,
  }: {
    initialContent?: string;
    onUpdate?: (markdown: string) => void;
  } = $props();

  // ── Mode ──────────────────────────────────────────────────────────────────
  let mode = $state<'visual' | 'raw'>('visual');

  // ── Tiptap ────────────────────────────────────────────────────────────────
  let editorEl: HTMLDivElement;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let editor: any = $state(null);

  let isBold       = $state(false);
  let isItalic     = $state(false);
  let isStrike     = $state(false);
  let isCode       = $state(false);
  let isH1         = $state(false);
  let isH2         = $state(false);
  let isH3         = $state(false);
  let isH4         = $state(false);
  let isBlockquote = $state(false);
  let isBullet     = $state(false);
  let isOrdered    = $state(false);
  let isTask       = $state(false);
  let isLink       = $state(false);
  let isTable      = $state(false);
  let isCodeBlock  = $state(false);
  let wordCount    = $state(0);
  let charCount    = $state(0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function syncToolbar(e: any) {
    isBold       = e.isActive('bold');
    isItalic     = e.isActive('italic');
    isStrike     = e.isActive('strike');
    isCode       = e.isActive('code');
    isH1         = e.isActive('heading', { level: 1 });
    isH2         = e.isActive('heading', { level: 2 });
    isH3         = e.isActive('heading', { level: 3 });
    isH4         = e.isActive('heading', { level: 4 });
    isBlockquote = e.isActive('blockquote');
    isBullet     = e.isActive('bulletList');
    isOrdered    = e.isActive('orderedList');
    isTask       = e.isActive('taskList');
    isLink       = e.isActive('link');
    isTable      = e.isActive('table');
    isCodeBlock  = e.isActive('codeBlock');
    wordCount    = e.storage.characterCount?.words() ?? 0;
    charCount    = e.storage.characterCount?.characters() ?? 0;
  }

  // ── CodeMirror ────────────────────────────────────────────────────────────
  let rawEl: HTMLDivElement;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cmView: any = null;

  // ── Public API ────────────────────────────────────────────────────────────
  export function getMarkdown(): string {
    if (mode === 'raw' && cmView) return cmView.state.doc.toString();
    if (!editor) return '';
    return editor.storage.markdown.getMarkdown();
  }

  export function setMarkdown(md: string): void {
    if (editor) editor.commands.setContent(md);
    if (cmView) cmView.dispatch({ changes: { from: 0, to: cmView.state.doc.length, insert: md } });
  }

  // ── Mode switching ────────────────────────────────────────────────────────
  async function switchToRaw() {
    const md = editor ? editor.storage.markdown.getMarkdown() : '';
    mode = 'raw';
    await tick();
    if (!cmView && rawEl) {
      await mountCodeMirror(md);
    } else if (cmView) {
      cmView.dispatch({ changes: { from: 0, to: cmView.state.doc.length, insert: md } });
    }
  }

  async function switchToVisual() {
    const md = cmView ? cmView.state.doc.toString() : '';
    // Destroy cmView so it's remounted fresh in the new rawEl next time
    cmView?.destroy();
    cmView = null;
    mode = 'visual';
    await tick();
    if (editor) editor.commands.setContent(md);
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  onMount(async () => {
    const { Editor } = await import('@tiptap/core');
    const { default: StarterKit } = await import('@tiptap/starter-kit');
    const { default: TaskList } = await import('@tiptap/extension-task-list');
    const { default: TaskItem } = await import('@tiptap/extension-task-item');
    const { Table } = await import('@tiptap/extension-table');
    const { TableRow } = await import('@tiptap/extension-table-row');
    const { TableHeader } = await import('@tiptap/extension-table-header');
    const { TableCell } = await import('@tiptap/extension-table-cell');
    const { default: Link } = await import('@tiptap/extension-link');
    const { default: Image } = await import('@tiptap/extension-image');
    const { default: CodeBlockLowlight } = await import('@tiptap/extension-code-block-lowlight');
    const { default: Typography } = await import('@tiptap/extension-typography');
    const { default: CharacterCount } = await import('@tiptap/extension-character-count');
    const { Markdown } = await import('tiptap-markdown');
    const { common, createLowlight } = await import('lowlight');

    const lowlight = createLowlight(common);

    editor = new Editor({
      element: editorEl,
      extensions: [
        StarterKit.configure({ codeBlock: false }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Table.configure({ resizable: false }),
        TableRow,
        TableHeader,
        TableCell,
        Link.configure({ openOnClick: false, autolink: true }),
        Image,
        CodeBlockLowlight.configure({ lowlight }),
        Typography,
        CharacterCount,
        Markdown.configure({ transformPastedText: true }),
      ],
      content: initialContent,
      editorProps: { attributes: { class: 'tiptap-content', spellcheck: 'true' } },
      onUpdate: ({ editor: e }: { editor: typeof editor }) => {
        syncToolbar(e);
        if (onUpdate) onUpdate(e.storage.markdown.getMarkdown());
      },
      onSelectionUpdate: ({ editor: e }: { editor: typeof editor }) => syncToolbar(e),
      onCreate: ({ editor: e }: { editor: typeof editor }) => syncToolbar(e),
    });
  });

  async function mountCodeMirror(initialMd: string) {
    const { EditorState } = await import('@codemirror/state');
    const { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection, rectangularSelection } = await import('@codemirror/view');
    const { defaultKeymap, history, historyKeymap, indentWithTab } = await import('@codemirror/commands');
    const { markdown, markdownLanguage } = await import('@codemirror/lang-markdown');
    const { syntaxHighlighting, defaultHighlightStyle, bracketMatching, foldGutter, foldKeymap } = await import('@codemirror/language');

    cmView = new EditorView({
      state: EditorState.create({
        doc: initialMd,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          drawSelection(),
          rectangularSelection(),
          bracketMatching(),
          foldGutter(),
          history(),
          syntaxHighlighting(defaultHighlightStyle),
          markdown({ base: markdownLanguage }),
          keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap, ...foldKeymap]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && onUpdate) onUpdate(update.state.doc.toString());
          }),
          EditorView.theme({
            '&': { height: '100%' },
            '.cm-scroller': {
              fontFamily: "'JetBrains Mono','Fira Code',monospace",
              fontSize: '14px',
              lineHeight: '1.65',
              overflow: 'auto',
            },
            '.cm-content': { padding: '12px 24px 12px 6px', minHeight: '400px' },
            '.cm-gutters': { background: 'rgba(0,0,0,0.02)', borderRight: '1px solid rgba(0,0,0,0.07)', color: 'rgba(0,0,0,0.25)' },
            '.cm-activeLine': { background: 'rgba(0,0,0,0.025)' },
            '.cm-activeLineGutter': { background: 'rgba(0,0,0,0.04)' },
          }),
        ],
      }),
      parent: rawEl,
    });
  }

  onDestroy(() => {
    editor?.destroy();
    cmView?.destroy();
  });

  // ── Table dropdown ────────────────────────────────────────────────────────
  let showTableMenu = $state(false);

  function promptLink() {
    if (!editor) return;
    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run();
    } else {
      const url = window.prompt('Enter URL:');
      if (url) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    }
  }

  function promptImage() {
    if (!editor) return;
    const url = window.prompt('Image URL:');
    if (url) editor.chain().focus().setImage({ src: url }).run();
  }
</script>

<div class="tiptap-wrap">
  <!-- ── Toolbar ──────────────────────────────────────────────────────── -->
  <div class="tiptap-toolbar" role="toolbar" aria-label="Formatting">

    {#if mode === 'visual' && editor}
      <!-- Inline formatting -->
      <button class="tb-btn" class:tb-btn--active={isBold}    onclick={() => editor.chain().focus().toggleBold().run()}    title="Bold (Ctrl+B)"    aria-pressed={isBold}   ><strong>B</strong></button>
      <button class="tb-btn tb-i" class:tb-btn--active={isItalic}  onclick={() => editor.chain().focus().toggleItalic().run()}  title="Italic (Ctrl+I)"  aria-pressed={isItalic} ><em>I</em></button>
      <button class="tb-btn tb-s" class:tb-btn--active={isStrike}  onclick={() => editor.chain().focus().toggleStrike().run()}  title="Strikethrough"    aria-pressed={isStrike} ><s>S</s></button>
      <button class="tb-btn tb-mono" class:tb-btn--active={isCode} onclick={() => editor.chain().focus().toggleCode().run()}   title="Inline code"      aria-pressed={isCode}   >`code`</button>

      <span class="tb-sep"></span>

      <!-- Headings -->
      <button class="tb-btn" class:tb-btn--active={isH1} onclick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1" aria-pressed={isH1}>H1</button>
      <button class="tb-btn" class:tb-btn--active={isH2} onclick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2" aria-pressed={isH2}>H2</button>
      <button class="tb-btn" class:tb-btn--active={isH3} onclick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3" aria-pressed={isH3}>H3</button>
      <button class="tb-btn" class:tb-btn--active={isH4} onclick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()} title="Heading 4" aria-pressed={isH4}>H4</button>

      <span class="tb-sep"></span>

      <!-- Block types -->
      <button class="tb-btn" class:tb-btn--active={isBlockquote}  onclick={() => editor.chain().focus().toggleBlockquote().run()}  title="Blockquote"   aria-pressed={isBlockquote}>❝</button>
      <button class="tb-btn tb-mono" class:tb-btn--active={isCodeBlock} onclick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block" aria-pressed={isCodeBlock}>```</button>
      <button class="tb-btn" onclick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule">―</button>

      <span class="tb-sep"></span>

      <!-- Lists -->
      <button class="tb-btn" class:tb-btn--active={isBullet}  onclick={() => editor.chain().focus().toggleBulletList().run()}  title="Bullet list"   aria-pressed={isBullet} >• List</button>
      <button class="tb-btn" class:tb-btn--active={isOrdered} onclick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list"  aria-pressed={isOrdered}>1. List</button>
      <button class="tb-btn" class:tb-btn--active={isTask}    onclick={() => editor.chain().focus().toggleTaskList().run()}    title="Task list"      aria-pressed={isTask}   >☐ Tasks</button>

      <span class="tb-sep"></span>

      <!-- Indent / outdent -->
      <button class="tb-btn" onclick={() => editor.chain().focus().sinkListItem('listItem').run()}  title="Indent"  disabled={!editor.can().sinkListItem('listItem')}>→ In</button>
      <button class="tb-btn" onclick={() => editor.chain().focus().liftListItem('listItem').run()}  title="Outdent" disabled={!editor.can().liftListItem('listItem')}>← Out</button>

      <span class="tb-sep"></span>

      <!-- Insert -->
      <button class="tb-btn" class:tb-btn--active={isLink} onclick={promptLink}  title="Link / Unlink" aria-pressed={isLink}>🔗 Link</button>
      <button class="tb-btn" onclick={promptImage} title="Insert image from URL">🖼 Image</button>

      <span class="tb-sep"></span>

      <!-- Table dropdown -->
      <div class="tb-dropdown">
        <button
          class="tb-btn" class:tb-btn--active={isTable || showTableMenu}
          onclick={() => (showTableMenu = !showTableMenu)}
          title="Table options"
        >⊞ Table ▾</button>
        {#if showTableMenu}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="dd-backdrop" onclick={() => (showTableMenu = false)}></div>
          <div class="dd-menu">
            {#if !isTable}
              <button class="dd-item" onclick={() => { editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); showTableMenu = false; }}>Insert 3×3 table</button>
              <button class="dd-item" onclick={() => { editor.chain().focus().insertTable({ rows: 2, cols: 4, withHeaderRow: true }).run(); showTableMenu = false; }}>Insert 2×4 table</button>
            {:else}
              <button class="dd-item" onclick={() => { editor.chain().focus().addRowBefore().run();    showTableMenu = false; }}>Add row above</button>
              <button class="dd-item" onclick={() => { editor.chain().focus().addRowAfter().run();     showTableMenu = false; }}>Add row below</button>
              <button class="dd-item dd-danger" onclick={() => { editor.chain().focus().deleteRow().run();       showTableMenu = false; }}>Delete row</button>
              <hr class="dd-hr"/>
              <button class="dd-item" onclick={() => { editor.chain().focus().addColumnBefore().run(); showTableMenu = false; }}>Add column left</button>
              <button class="dd-item" onclick={() => { editor.chain().focus().addColumnAfter().run();  showTableMenu = false; }}>Add column right</button>
              <button class="dd-item dd-danger" onclick={() => { editor.chain().focus().deleteColumn().run();    showTableMenu = false; }}>Delete column</button>
              <hr class="dd-hr"/>
              <button class="dd-item dd-danger" onclick={() => { editor.chain().focus().deleteTable().run();     showTableMenu = false; }}>Delete table</button>
            {/if}
          </div>
        {/if}
      </div>

      <span class="tb-sep"></span>

      <!-- History -->
      <button class="tb-btn" onclick={() => editor.chain().focus().undo().run()} title="Undo (Ctrl+Z)"        disabled={!editor.can().undo()}>↶ Undo</button>
      <button class="tb-btn" onclick={() => editor.chain().focus().redo().run()} title="Redo (Ctrl+Shift+Z)"  disabled={!editor.can().redo()}>↷ Redo</button>

      <span class="tb-spacer"></span>

      {#if wordCount > 0}
        <span class="tb-stat">{wordCount} words · {charCount} chars</span>
      {/if}

    {:else if mode === 'raw'}
      <span class="tb-hint">Raw markdown — Ctrl+Z to undo, Tab to indent</span>
      <span class="tb-spacer"></span>

    {:else}
      <span class="tb-hint">Loading editor…</span>
      <span class="tb-spacer"></span>
    {/if}

    <!-- Mode toggle pill — always visible -->
    <div class="mode-toggle">
      <button
        class="mode-btn" class:mode-btn--active={mode === 'visual'}
        onclick={() => mode === 'raw' && switchToVisual()}
        title="Visual (WYSIWYG)"
      >Visual</button>
      <button
        class="mode-btn" class:mode-btn--active={mode === 'raw'}
        onclick={() => mode === 'visual' && switchToRaw()}
        title="Raw markdown"
      >Markdown</button>
    </div>
  </div>

  <!-- ── Editor panels ────────────────────────────────────────────────── -->
  <div class="editor-area">
    <div bind:this={editorEl} class="tiptap-editor" class:editor--hidden={mode === 'raw'}></div>
    {#if mode === 'raw'}
      <div bind:this={rawEl} class="cm-wrap"></div>
    {/if}
  </div>
</div>

<style>
  .tiptap-wrap {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.6);
  }

  /* ── Toolbar ─────────────────────────────────────────────────────── */
  .tiptap-toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px;
    padding: 5px 10px;
    border-bottom: 1px solid rgba(0,0,0,0.09);
    background: rgba(255,255,255,0.92);
    flex-shrink: 0;
    min-height: 40px;
  }

  .tb-btn {
    display: inline-flex; align-items: center; justify-content: center;
    height: 26px; padding: 0 7px;
    border: none; border-radius: 4px; background: none;
    cursor: pointer; font-family: Lexend, sans-serif; font-size: 12px;
    color: rgba(0,0,0,0.6);
    transition: background 0.1s, color 0.1s;
    white-space: nowrap; gap: 2px;
  }
  .tb-btn:hover:not(:disabled) { background: rgba(0,0,0,0.07); color: #111; }
  .tb-btn--active { background: rgba(0,0,0,0.1); color: #111; font-weight: 500; }
  .tb-btn:disabled { opacity: 0.3; cursor: default; }
  .tb-i { font-style: italic; }
  .tb-s { text-decoration: line-through; }
  .tb-mono { font-family: monospace; }

  .tb-sep { display: inline-block; width: 1px; height: 16px; background: rgba(0,0,0,0.12); margin: 0 3px; flex-shrink: 0; }
  .tb-spacer { flex: 1; min-width: 4px; }
  .tb-stat  { font-size: 11px; color: rgba(0,0,0,0.35); white-space: nowrap; margin-right: 8px; font-family: Lexend, sans-serif; }
  .tb-hint  { font-size: 11px; color: rgba(0,0,0,0.35); font-family: Lexend, sans-serif; }

  /* Table dropdown */
  .tb-dropdown { position: relative; }
  .dd-backdrop { position: fixed; inset: 0; z-index: 10; }
  .dd-menu {
    position: absolute; top: calc(100% + 4px); left: 0; z-index: 20;
    background: #fff; border: 1px solid rgba(0,0,0,0.12); border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.12); padding: 4px; min-width: 180px;
    display: flex; flex-direction: column; gap: 1px;
  }
  .dd-item {
    padding: 7px 12px; border: none; background: none; border-radius: 5px;
    text-align: left; font-family: Lexend, sans-serif; font-size: 13px;
    color: #111; cursor: pointer; transition: background 0.1s;
  }
  .dd-item:hover { background: rgba(0,0,0,0.05); }
  .dd-danger { color: #b91c1c; }
  .dd-danger:hover { background: #fee2e2; }
  .dd-hr { border: none; border-top: 1px solid rgba(0,0,0,0.08); margin: 2px 0; }

  /* Mode toggle pill */
  .mode-toggle {
    display: flex; border: 1px solid rgba(0,0,0,0.15); border-radius: 6px;
    overflow: hidden; flex-shrink: 0;
  }
  .mode-btn {
    padding: 4px 10px; border: none; background: none; cursor: pointer;
    font-family: Lexend, sans-serif; font-size: 11px; font-weight: 500;
    color: rgba(0,0,0,0.5); transition: background 0.1s, color 0.1s; white-space: nowrap;
  }
  .mode-btn:hover { background: rgba(0,0,0,0.05); color: #111; }
  .mode-btn--active { background: #111; color: #fff; cursor: default; }

  /* ── Editor area ──────────────────────────────────────────────────── */
  .editor-area { flex: 1; overflow: hidden; display: flex; flex-direction: column; }

  .tiptap-editor { flex: 1; overflow-y: auto; padding: 32px 40px; }
  .editor--hidden { display: none; }

  .cm-wrap { flex: 1; overflow: hidden; }

  /* Tiptap prose styles */
  :global(.tiptap-content) {
    font-family: Lexend, sans-serif; font-size: 15px; line-height: 1.75;
    color: #111; min-height: 400px; outline: none;
  }
  :global(.tiptap-content h1) { font-size: 26px; font-weight: 700; margin: 1.4em 0 0.5em; }
  :global(.tiptap-content h2) { font-size: 21px; font-weight: 600; margin: 1.4em 0 0.4em; }
  :global(.tiptap-content h3) { font-size: 17px; font-weight: 600; margin: 1.2em 0 0.4em; }
  :global(.tiptap-content h4) { font-size: 15px; font-weight: 600; margin: 1em 0 0.3em; }
  :global(.tiptap-content p)  { margin-bottom: 0.9em; }
  :global(.tiptap-content ul, .tiptap-content ol) { padding-left: 1.5em; margin-bottom: 0.9em; }
  :global(.tiptap-content li) { margin-bottom: 0.25em; }
  :global(.tiptap-content li > p) { margin-bottom: 0; }
  :global(.tiptap-content code) {
    font-size: 0.86em; font-family: 'JetBrains Mono', monospace;
    background: rgba(0,0,0,0.06); border-radius: 3px; padding: 2px 5px;
  }
  :global(.tiptap-content pre) {
    background: #f6f8fa; border-radius: 8px; padding: 16px;
    overflow-x: auto; margin-bottom: 1.2em;
  }
  :global(.tiptap-content pre code) { background: none; padding: 0; font-size: 13px; }
  :global(.tiptap-content blockquote) {
    border-left: 3px solid rgba(0,0,0,0.15); padding-left: 1em;
    color: rgba(0,0,0,0.55); margin: 1.2em 0; font-style: italic;
  }
  :global(.tiptap-content hr) { border: none; border-top: 2px solid rgba(0,0,0,0.1); margin: 2em 0; }
  :global(.tiptap-content a) { color: #0066cc; text-decoration: underline; }
  :global(.tiptap-content img) { max-width: 100%; border-radius: 6px; margin: 0.5em 0; }
  :global(.tiptap-content table) { border-collapse: collapse; width: 100%; margin-bottom: 1.2em; font-size: 14px; }
  :global(.tiptap-content th, .tiptap-content td) { border: 1px solid rgba(0,0,0,0.15); padding: 7px 12px; }
  :global(.tiptap-content th) { background: rgba(0,0,0,0.04); font-weight: 600; }
  :global(.tiptap-content td.selectedCell, .tiptap-content th.selectedCell) { background: rgba(0,102,204,0.08); }
  :global(.tiptap-content ul[data-type="taskList"]) { list-style: none; padding-left: 0.5em; }
  :global(.tiptap-content ul[data-type="taskList"] li) { display: flex; align-items: flex-start; gap: 0.5em; }
  :global(.tiptap-content ul[data-type="taskList"] li > label) { margin-top: 3px; flex-shrink: 0; }
  :global(.tiptap-content p.is-editor-empty:first-child::before) {
    content: 'Start writing…'; color: rgba(0,0,0,0.25); pointer-events: none; float: left; height: 0;
  }
  /* CodeMirror host */
  :global(.cm-wrap .cm-editor) { height: 100%; }
  :global(.cm-wrap .cm-editor.cm-focused) { outline: none; }
</style>
