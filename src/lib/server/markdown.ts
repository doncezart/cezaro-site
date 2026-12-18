import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkSmartypants from 'remark-smartypants';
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
 * Must run AFTER rehype-slug (ids present) and BEFORE rehype-autolink-headings
 * (so the anchor child hasn't been appended — keeps extracted text clean).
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
 * rehype plugin: transform <download url="…" filename="…" label="…"> elements
 * into styled <a class="download-block"> anchors.
 * Runs BEFORE rehype-sanitize so the output <a> passes through cleanly.
 */
function rehypeDownloadBlock() {
	return (tree: Root) => {
		visit(tree, 'element', (node: Element, index, parent) => {
			if (node.tagName !== 'download' || !parent || index == null) return;
			const props = node.properties as Record<string, string>;
			const { url, filename } = props;
			if (!url || !filename) return;

			// Block javascript:, data:, vbscript:, etc. — only http(s) and same-origin/protocol-relative paths allowed.
			const trimmed = url.trim();
			const safe =
				trimmed.startsWith('/') ||
				trimmed.startsWith('./') ||
				trimmed.startsWith('../') ||
				/^https?:\/\//i.test(trimmed);
			if (!safe) return;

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

const sanitizeSchema = {
	...defaultSchema,
	clobberPrefix: '',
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
		// Override a: allow className with any value (not restricted to footnote class)
		a: [
			'ariaDescribedBy',
			'ariaLabel',
			'ariaLabelledBy',
			'dataFootnoteBackref',
			'dataFootnoteRef',
			'className',
			'href',
			'download',
			'ariaHidden',
			'tabIndex',
			'rel',
			'target',
		],
		download: ['url', 'filename', 'label'],
	},
};

// ── Public API ────────────────────────────────────────────────────────────────

export async function renderMarkdown(content: string): Promise<{ html: string; toc: TocEntry[] }> {
	const toc: TocEntry[] = [];

	const file = await unified()
		.use(remarkParse)
		.use(remarkGfm)
		.use(remarkSmartypants)
		.use(remarkRehype, { allowDangerousHtml: true })
		.use(rehypeRaw)
		.use(rehypeSlug)
		.use(() => rehypeCollectToc(toc)) // AFTER slug, BEFORE autolink
		.use(rehypeAutolinkHeadings, {
			behavior: 'append',
			properties: { ariaHidden: true, tabIndex: -1, className: ['heading-anchor'] },
		})
		.use(rehypeHighlight, { detect: false })
		.use(() => rehypeDownloadBlock())
		.use(rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] })
		.use(rehypeSanitize, sanitizeSchema)
		.use(rehypeStringify)
		.process(content);

	return { html: String(file), toc };
}
