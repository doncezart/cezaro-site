<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { Editor } from '@tiptap/core';

  let {
    initialContent = '',
    onUpdate,
  }: {
    initialContent?: string;
    onUpdate?: (markdown: string) => void;
  } = $props();

  let editorEl: HTMLDivElement;
  let editor: Editor | null = null;

  export function getMarkdown(): string {
    if (!editor) return '';
    // @ts-expect-error tiptap-markdown adds .storage.markdown
    return editor.storage.markdown.getMarkdown();
  }

  export function setMarkdown(md: string): void {
    if (!editor) return;
    // @ts-expect-error tiptap-markdown adds .commands.setContent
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
      onUpdate: ({ editor: e }) => {
        if (onUpdate) {
          // @ts-expect-error tiptap-markdown adds storage.markdown
          onUpdate(e.storage.markdown.getMarkdown());
        }
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });
</script>

<div class="tiptap-wrap">
  <div bind:this={editorEl} class="tiptap-editor"></div>
</div>

<style>
  .tiptap-wrap {
    flex: 1;
    overflow-y: auto;
    padding: 32px 40px;
    background: rgba(255, 255, 255, 0.6);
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
