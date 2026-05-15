<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  let {
    initialContent = '',
    onUpdate,
  }: {
    initialContent?: string;
    onUpdate?: (markdown: string) => void;
  } = $props();

  let editorEl: HTMLDivElement;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let editor: any = $state(null);

  // Toolbar active states — updated on every transaction
  let isBold        = $state(false);
  let isItalic      = $state(false);
  let isStrike      = $state(false);
  let isCode        = $state(false);
  let isH1          = $state(false);
  let isH2          = $state(false);
  let isH3          = $state(false);
  let isBlockquote  = $state(false);
  let isBullet      = $state(false);
  let isOrdered     = $state(false);
  let isTask        = $state(false);
  let wordCount     = $state(0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function syncToolbar(e: any) {
    isBold       = e.isActive('bold');
    isItalic     = e.isActive('italic');
    isStrike     = e.isActive('strike');
    isCode       = e.isActive('code');
    isH1         = e.isActive('heading', { level: 1 });
    isH2         = e.isActive('heading', { level: 2 });
    isH3         = e.isActive('heading', { level: 3 });
    isBlockquote = e.isActive('blockquote');
    isBullet     = e.isActive('bulletList');
    isOrdered    = e.isActive('orderedList');
    isTask       = e.isActive('taskList');
    // @ts-expect-error tiptap-markdown adds storage.markdown
    wordCount    = e.storage.characterCount?.words() ?? 0;
  }

  export function getMarkdown(): string {
    if (!editor) return '';
    // @ts-expect-error tiptap-markdown adds .storage.markdown
    return editor.storage.markdown.getMarkdown();
  }

  export function setMarkdown(md: string): void {
    if (!editor) return;
    editor.commands.setContent(md);
  }

  onMount(async () => {
    const { Editor } = await import('@tiptap/core');
    const { default: StarterKit } = await import('@tiptap/starter-kit');
    const { default: TaskList } = await import('@tiptap/extension-task-list');
    const { default: TaskItem } = await import('@tiptap/extension-task-item');
    const { default: Table } = await import('@tiptap/extension-table');
    const { default: TableRow } = await import('@tiptap/extension-table-row');
    const { default: TableHeader } = await import('@tiptap/extension-table-header');
    const { default: TableCell } = await import('@tiptap/extension-table-cell');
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
        Link.configure({ openOnClick: false }),
        Image,
        CodeBlockLowlight.configure({ lowlight }),
        Typography,
        CharacterCount,
        Markdown.configure({ transformPastedText: true }),
      ],
      content: initialContent,
      editorProps: {
        attributes: {
          class: 'tiptap-content',
          spellcheck: 'true',
        },
      },
      onUpdate: ({ editor: e }: { editor: typeof editor }) => {
        syncToolbar(e);
        if (onUpdate) {
          // @ts-expect-error tiptap-markdown adds storage.markdown
          onUpdate(e.storage.markdown.getMarkdown());
        }
      },
      onSelectionUpdate: ({ editor: e }: { editor: typeof editor }) => {
        syncToolbar(e);
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });

  function cmd(fn: () => void) {
    fn();
  }

  function promptLink() {
    if (!editor) return;
    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run();
    } else {
      const url = window.prompt('URL:');
      if (url) editor.chain().focus().setLink({ href: url }).run();
    }
  }
</script>

<div class="tiptap-wrap">
  {#if editor}
    <div class="tiptap-toolbar" role="toolbar" aria-label="Formatting">
      <button
        class="tb-btn" class:tb-btn--active={isBold}
        onclick={() => cmd(() => editor.chain().focus().toggleBold().run())}
        title="Bold (Ctrl+B)"
        aria-pressed={isBold}
      ><strong>B</strong></button>

      <button
        class="tb-btn tb-btn--italic" class:tb-btn--active={isItalic}
        onclick={() => cmd(() => editor.chain().focus().toggleItalic().run())}
        title="Italic (Ctrl+I)"
        aria-pressed={isItalic}
      ><em>I</em></button>

      <button
        class="tb-btn tb-btn--strike" class:tb-btn--active={isStrike}
        onclick={() => cmd(() => editor.chain().focus().toggleStrike().run())}
        title="Strikethrough"
        aria-pressed={isStrike}
      ><s>S</s></button>

      <span class="tb-sep"></span>

      <button
        class="tb-btn" class:tb-btn--active={isH1}
        onclick={() => cmd(() => editor.chain().focus().toggleHeading({ level: 1 }).run())}
        title="Heading 1"
        aria-pressed={isH1}
      >H1</button>

      <button
        class="tb-btn" class:tb-btn--active={isH2}
        onclick={() => cmd(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        title="Heading 2"
        aria-pressed={isH2}
      >H2</button>

      <button
        class="tb-btn" class:tb-btn--active={isH3}
        onclick={() => cmd(() => editor.chain().focus().toggleHeading({ level: 3 }).run())}
        title="Heading 3"
        aria-pressed={isH3}
      >H3</button>

      <span class="tb-sep"></span>

      <button
        class="tb-btn" class:tb-btn--active={isBlockquote}
        onclick={() => cmd(() => editor.chain().focus().toggleBlockquote().run())}
        title="Blockquote"
        aria-pressed={isBlockquote}
      >"</button>

      <button
        class="tb-btn tb-btn--mono" class:tb-btn--active={isCode}
        onclick={() => cmd(() => editor.chain().focus().toggleCode().run())}
        title="Inline code"
        aria-pressed={isCode}
      >`</button>

      <button
        class="tb-btn tb-btn--mono"
        onclick={() => cmd(() => editor.chain().focus().toggleCodeBlock().run())}
        title="Code block"
      >```</button>

      <span class="tb-sep"></span>

      <button
        class="tb-btn" class:tb-btn--active={isBullet}
        onclick={() => cmd(() => editor.chain().focus().toggleBulletList().run())}
        title="Bullet list"
        aria-pressed={isBullet}
      >•—</button>

      <button
        class="tb-btn" class:tb-btn--active={isOrdered}
        onclick={() => cmd(() => editor.chain().focus().toggleOrderedList().run())}
        title="Numbered list"
        aria-pressed={isOrdered}
      >1.</button>

      <button
        class="tb-btn" class:tb-btn--active={isTask}
        onclick={() => cmd(() => editor.chain().focus().toggleTaskList().run())}
        title="Task list"
        aria-pressed={isTask}
      >☐</button>

      <span class="tb-sep"></span>

      <button
        class="tb-btn"
        onclick={promptLink}
        title="Link"
      >🔗</button>

      <button
        class="tb-btn"
        onclick={() => cmd(() => editor.chain().focus().setHorizontalRule().run())}
        title="Horizontal rule"
      >—</button>

      <span class="tb-sep"></span>

      <button
        class="tb-btn"
        onclick={() => cmd(() => editor.chain().focus().undo().run())}
        title="Undo (Ctrl+Z)"
        disabled={!editor.can().undo()}
      >↶</button>

      <button
        class="tb-btn"
        onclick={() => cmd(() => editor.chain().focus().redo().run())}
        title="Redo (Ctrl+Shift+Z)"
        disabled={!editor.can().redo()}
      >↷</button>

      <span class="tb-spacer"></span>

      {#if wordCount > 0}
        <span class="tb-words">{wordCount} words</span>
      {/if}
    </div>
  {:else}
    <div class="tiptap-loading">Loading editor…</div>
  {/if}

  <div bind:this={editorEl} class="tiptap-editor"></div>
</div>

<style>
  .tiptap-wrap {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.6);
  }
  /* Toolbar */
  .tiptap-toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px;
    padding: 6px 10px;
    border-bottom: 1px solid rgba(0,0,0,0.09);
    background: rgba(255,255,255,0.85);
    flex-shrink: 0;
  }
  .tb-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 28px;
    height: 28px;
    padding: 0 6px;
    border: none;
    border-radius: 4px;
    background: none;
    cursor: pointer;
    font-family: Lexend, sans-serif;
    font-size: 13px;
    color: rgba(0,0,0,0.6);
    transition: background 0.1s, color 0.1s;
    white-space: nowrap;
  }
  .tb-btn:hover:not(:disabled) { background: rgba(0,0,0,0.07); color: #111; }
  .tb-btn--active { background: rgba(0,0,0,0.1); color: #111; }
  .tb-btn--italic { font-style: italic; }
  .tb-btn--strike { text-decoration: line-through; }
  .tb-btn--mono { font-family: monospace; }
  .tb-btn:disabled { opacity: 0.3; cursor: default; }
  .tb-sep {
    display: inline-block;
    width: 1px;
    height: 18px;
    background: rgba(0,0,0,0.12);
    margin: 0 4px;
  }
  .tb-spacer { flex: 1; }
  .tb-words { font-size: 11px; color: rgba(0,0,0,0.35); white-space: nowrap; }
  /* Loading state */
  .tiptap-loading {
    padding: 40px;
    font-size: 13px;
    color: rgba(0,0,0,0.4);
    font-family: Lexend, sans-serif;
  }
  /* Scrollable content area */
  .tiptap-editor {
    flex: 1;
    overflow-y: auto;
    padding: 32px 40px;
  }
  :global(.tiptap-content) {
    font-family: Lexend, sans-serif;
    font-size: 15px;
    line-height: 1.75;
    color: #111;
    min-height: 400px;
    outline: none;
  }
  :global(.tiptap-content h1) { font-size: 26px; font-weight: 600; margin: 1.5em 0 0.5em; }
  :global(.tiptap-content h2) { font-size: 20px; font-weight: 600; margin: 1.5em 0 0.5em; }
  :global(.tiptap-content h3) { font-size: 17px; font-weight: 600; margin: 1.2em 0 0.4em; }
  :global(.tiptap-content p) { margin-bottom: 0.9em; }
  :global(.tiptap-content ul, .tiptap-content ol) { padding-left: 1.4em; margin-bottom: 0.9em; }
  :global(.tiptap-content code) {
    font-size: 0.87em;
    background: rgba(0,0,0,0.06);
    border-radius: 3px;
    padding: 2px 5px;
  }
  :global(.tiptap-content pre) {
    background: #f6f8fa;
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    margin-bottom: 1.2em;
  }
  :global(.tiptap-content pre code) { background: none; padding: 0; font-size: 14px; }
  :global(.tiptap-content blockquote) {
    border-left: 3px solid rgba(0,0,0,0.15);
    padding-left: 1em;
    color: rgba(0,0,0,0.55);
    margin: 1.2em 0;
  }
  :global(.tiptap-content table) {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 1.2em;
    font-size: 14px;
  }
  :global(.tiptap-content th, .tiptap-content td) {
    border: 1px solid rgba(0,0,0,0.15);
    padding: 6px 12px;
  }
  :global(.tiptap-content th) { background: rgba(0,0,0,0.04); font-weight: 600; }
  :global(.tiptap-content p.is-editor-empty:first-child::before) {
    content: 'Start writing…';
    color: rgba(0,0,0,0.25);
    pointer-events: none;
    float: left;
    height: 0;
  }
</style>
