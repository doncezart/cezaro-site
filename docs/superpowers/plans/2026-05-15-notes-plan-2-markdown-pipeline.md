# Notes — Markdown Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the server-side markdown-to-HTML pipeline that converts note content into sanitized HTML plus an extracted table-of-contents array, ready to be used by the public reader and the dashboard preview endpoint in later plans.

**Architecture:** A single exported function `renderMarkdown(content)` in `src/lib/server/markdown.ts` runs a unified → remark → rehype plugin chain. A custom inline plugin collects `h2`/`h3` headings into a TOC array before stringify; another inline plugin transforms `<download>` custom elements into styled anchors. The highlight.js `github` CSS theme is imported globally in the root layout. Everything is TDD: tests first.

**Tech Stack:** unified 11, remark-parse, remark-gfm (already installed), @silvenon/remark-smartypants, remark-rehype, rehype-raw, rehype-slug, rehype-autolink-headings, rehype-highlight, rehype-external-links, rehype-sanitize, rehype-stringify, unist-util-visit, hast (types)

**Prerequisite:** Plan 1 must be executed first (Vitest must be set up, `pnpm test` must work).

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `src/lib/server/markdown.ts` | **Create** | `renderMarkdown(content): Promise<{html, toc}>` |
| `src/lib/server/markdown.test.ts` | **Create** | Vitest unit tests for the pipeline |
| `src/routes/+layout.svelte` | **Modify** | Import `highlight.js/styles/github.css` |

---

### Task 1: Install markdown pipeline dependencies

**Files:**
- Modify: `package.json` (via pnpm)

- [ ] **Step 1: Install runtime packages**

```bash
cd /home/cezar/ceza.ro-site
pnpm add unified remark-parse remark-rehype "@silvenon/remark-smartypants" rehype-raw rehype-slug rehype-autolink-headings rehype-highlight rehype-external-links rehype-sanitize rehype-stringify unist-util-visit
```

Expected: packages installed, `pnpm-lock.yaml` updated. No errors.

- [ ] **Step 2: Install hast type package (dev)**

```bash
pnpm add -D hast
```

Expected: `hast` added to devDependencies. Used for TypeScript types in the custom rehype plugins.

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: install markdown pipeline dependencies (unified, remark, rehype)"
```

---

### Task 2: Write failing tests for `renderMarkdown`

**Files:**
- Create: `src/lib/server/markdown.test.ts`

- [ ] **Step 1: Create the test file**

```typescript
import { describe, it, expect } from 'vitest';
import { renderMarkdown } from './markdown.js';

describe('renderMarkdown', () => {
  it('renders a basic paragraph', async () => {
    const { html } = await renderMarkdown('Hello world');
    expect(html).toContain('<p>Hello world</p>');
  });

  it('renders an h2 with an id attribute', async () => {
    const { html } = await renderMarkdown('## My Heading');
    expect(html).toContain('id="my-heading"');
    expect(html).toContain('<h2');
  });

  it('extracts an h2 into the toc array', async () => {
    const { toc } = await renderMarkdown('## My Heading');
    expect(toc).toHaveLength(1);
    expect(toc[0]).toEqual({ id: 'my-heading', depth: 2, text: 'My Heading' });
  });

  it('extracts h2 and h3 but ignores h1 and h4', async () => {
    const { toc } = await renderMarkdown('# One\n## Two\n### Three\n#### Four');
    expect(toc).toHaveLength(2);
    expect(toc[0]).toEqual({ id: 'two', depth: 2, text: 'Two' });
    expect(toc[1]).toEqual({ id: 'three', depth: 3, text: 'Three' });
  });

  it('renders a GFM table', async () => {
    const md = '| A | B |\n|---|---|\n| 1 | 2 |';
    const { html } = await renderMarkdown(md);
    expect(html).toContain('<table>');
    expect(html).toContain('<td>1</td>');
  });

  it('renders a fenced code block with a language class', async () => {
    const md = '```js\nconst x = 1;\n```';
    const { html } = await renderMarkdown(md);
    // rehype-highlight wraps code with language-* class
    expect(html).toContain('language-js');
  });

  it('adds target=_blank and rel to external links', async () => {
    const { html } = await renderMarkdown('[link](https://example.com)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('noopener');
    expect(html).toContain('noreferrer');
  });

  it('transforms <download> tags into download-block anchors', async () => {
    const md =
      '<download url="https://r2.ceza.ro/file.pdf" filename="file.pdf" label="Download PDF" />';
    const { html } = await renderMarkdown(md);
    expect(html).toContain('class="download-block"');
    expect(html).toContain('href="https://r2.ceza.ro/file.pdf"');
    expect(html).toContain('Download PDF');
    expect(html).toContain('file.pdf');
  });

  it('returns an empty toc array when there are no h2/h3 headings', async () => {
    const { toc } = await renderMarkdown('Just a paragraph.');
    expect(toc).toHaveLength(0);
  });

  it('uses filename as label when label is omitted', async () => {
    const md = '<download url="https://r2.ceza.ro/x.zip" filename="x.zip" />';
    const { html } = await renderMarkdown(md);
    // label defaults to filename
    expect(html.match(/x\.zip/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **FAIL** — `Cannot find module './markdown.js'` (or similar). All 10 tests failing.

---

### Task 3: Implement `src/lib/server/markdown.ts`

**Files:**
- Create: `src/lib/server/markdown.ts`

- [ ] **Step 1: Write the implementation**

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkSmartypants from '@silvenon/remark-smartypants';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeHighlight from 'rehype-highlight';
import rehypeExternalLinks from 'rehype-external-links';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import type { Root, Element, Text, ElementContent } from 'hast';

export type TocEntry = { id: string; depth: number; text: string };

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Recursively extract the plain text from an hast element node. */
function extractText(node: Element): string {
  return node.children
    .map((child: ElementContent) => {
      if (child.type === 'text') return (child as Text).value;
      if (child.type === 'element') return extractText(child as Element);
      return '';
    })
    .join('');
}

// ── Custom rehype plugins ─────────────────────────────────────────────────────

/**
 * rehype plugin: collect h2 and h3 headings into `toc`.
 * Must run AFTER rehype-slug (so ids are present) and BEFORE rehype-autolink-headings
 * (so the anchor child hasn't been appended yet — keeps extracted text clean).
 */
function rehypeCollectToc(toc: TocEntry[]) {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
      const id = String(node.properties?.id ?? '');
      const depth = parseInt(node.tagName[1], 10);
      const text = extractText(node);
      if (id) toc.push({ id, depth, text });
    });
  };
}

/**
 * rehype plugin: transform <download url="…" filename="…" label="…" /> elements
 * into styled <a class="download-block"> anchors.
 * Runs BEFORE rehype-sanitize so the output <a> passes through cleanly.
 */
function rehypeDownloadBlock() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'download' || !parent || index === null) return;
      const props = node.properties as Record<string, string>;
      const { url, filename } = props;
      if (!url || !filename) return;
      const label = props.label || filename;

      const anchor: Element = {
        type: 'element',
        tagName: 'a',
        properties: {
          className: ['download-block'],
          href: url,
          download: filename,
          rel: ['noopener', 'noreferrer'],
        },
        children: [
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['download-block__label'] },
            children: [{ type: 'text', value: label }],
          },
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['download-block__filename'] },
            children: [{ type: 'text', value: filename }],
          },
        ],
      };
      parent.children.splice(index, 1, anchor);
    });
  };
}

// ── Sanitize schema ───────────────────────────────────────────────────────────

/**
 * Extends rehype-sanitize's default schema to allow:
 * - className on code/span/pre/a (highlight.js + download-block)
 * - id on all heading levels (rehype-slug)
 * - download attribute on <a> (HTML download attribute)
 * - ariaHidden + tabIndex on <a> (rehype-autolink-headings)
 * - <download> tag + its attributes (untransformed fallback; normally removed)
 */
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'download'],
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes?.['*'] ?? []), 'className'],
    h1: [...(defaultSchema.attributes?.h1 ?? []), 'id'],
    h2: [...(defaultSchema.attributes?.h2 ?? []), 'id'],
    h3: [...(defaultSchema.attributes?.h3 ?? []), 'id'],
    h4: [...(defaultSchema.attributes?.h4 ?? []), 'id'],
    h5: [...(defaultSchema.attributes?.h5 ?? []), 'id'],
    h6: [...(defaultSchema.attributes?.h6 ?? []), 'id'],
    a: [
      ...(defaultSchema.attributes?.a ?? []),
      'download',
      'ariaHidden',
      'tabIndex',
      'className',
    ],
    download: ['url', 'filename', 'label'],
  },
};

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Convert markdown content to sanitized HTML and an extracted TOC.
 *
 * @returns `{ html, toc }` where `toc` is an array of `{ id, depth, text }` for h2/h3 headings.
 */
export async function renderMarkdown(content: string): Promise<{ html: string; toc: TocEntry[] }> {
  const toc: TocEntry[] = [];

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeCollectToc(toc))       // AFTER slug (ids exist), BEFORE autolink (text is clean)
    .use(rehypeAutolinkHeadings, {
      behavior: 'append',
      properties: { ariaHidden: true, tabIndex: -1, className: ['heading-anchor'] },
    })
    .use(rehypeHighlight, { detect: false })
    .use(rehypeDownloadBlock)
    .use(rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] })
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeStringify)
    .process(content);

  return { html: String(file), toc };
}
```

- [ ] **Step 2: Run the tests**

```bash
cd /home/cezar/ceza.ro-site && pnpm test
```

Expected: **10 tests pass, 0 failures.**

If any test fails, the most likely causes are:
- `rehype-highlight` doesn't add `language-js` to the outer `<pre>` — it adds it to the inner `<code>`. The test checks for presence in html (any element), so this should pass.
- The `<download>` test fails if `rehype-raw` doesn't parse the self-closing tag. Ensure the markdown string uses `<download ... />` (self-closing). If it fails, try `<download ...></download>`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/server/markdown.ts src/lib/server/markdown.test.ts
git commit -m "feat: add renderMarkdown — unified/remark/rehype pipeline with TOC extraction"
```

---

### Task 4: Import highlight.js CSS theme globally

**Files:**
- Modify: `src/routes/+layout.svelte`

Without the highlight.js CSS, code blocks render as unstyled text — no colors.

- [ ] **Step 1: Add the theme import to the root layout**

In `src/routes/+layout.svelte`, add one import line at the top of the `<script>` block:

```svelte
<script lang="ts">
  import 'highlight.js/styles/github.css';
  import Wallpaper from '$lib/components/Wallpaper.svelte';
  import Taskbar from '$lib/components/Taskbar.svelte';
  import type { LayoutData } from './$types';

  let { children, data }: { children: import('svelte').Snippet; data: LayoutData } = $props();
</script>
```

The rest of the file is unchanged.

- [ ] **Step 2: Verify the site builds without errors**

```bash
cd /home/cezar/ceza.ro-site && pnpm build 2>&1 | tail -20
```

Expected: build succeeds. No `Cannot resolve` errors. The CSS from `highlight.js/styles/github.css` is bundled by Vite automatically.

- [ ] **Step 3: Commit**

```bash
git add src/routes/+layout.svelte
git commit -m "feat: import highlight.js github CSS theme in root layout"
```

---

## Self-Review

### Spec §9 coverage

| Spec requirement | Covered by |
|---|---|
| `remark-parse` | Task 1 install, Task 3 pipeline |
| `remark-gfm` (already installed) | Task 3 pipeline |
| `@silvenon/remark-smartypants` | Task 1 install, Task 3 pipeline |
| `remark-rehype` with `allowDangerousHtml: true` | Task 1 install, Task 3 pipeline |
| `rehype-raw` | Task 1 install, Task 3 pipeline |
| `rehype-slug` | Task 1 install, Task 3 pipeline |
| `rehype-autolink-headings` | Task 1 install, Task 3 pipeline |
| `rehype-highlight` (highlight.js, no auto-detect) | Task 1 install, Task 3 pipeline |
| Custom `rehype-download-block` | Task 3 inline plugin |
| `rehype-external-links` | Task 1 install, Task 3 pipeline |
| `rehype-sanitize` with extended schema | Task 1 install, Task 3 pipeline |
| `rehype-stringify` | Task 1 install, Task 3 pipeline |
| TOC extracted as `Array<{ id, depth, text }>` | Task 2 tests, Task 3 `rehypeCollectToc` |
| Returns `{ html, toc }` shape | Task 2 tests, Task 3 `renderMarkdown` |
| TOC collected after slug, before autolink | Task 3 plugin order (comment documents this) |
| highlight.js `github` theme CSS imported globally | Task 4 |
| `<download>` → `<a class="download-block">` with label+filename spans | Task 2 test, Task 3 plugin |
| label defaults to filename when omitted | Task 2 test, Task 3 plugin |

### Not in this plan (deferred)

- `/notes/+page.server.js` DB-driven redirect → Plan 3
- `/notes/[lang]/+page.server.ts` full query → Plan 3
- All public Svelte page/component files → Plan 3
- Dashboard preview endpoint → Plan 4
