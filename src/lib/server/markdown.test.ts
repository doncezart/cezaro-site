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
		// rehype-highlight adds language-* class to the inner <code>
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
			'<download url="https://r2.ceza.ro/file.pdf" filename="file.pdf" label="Download PDF"></download>';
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
		const md = '<download url="https://r2.ceza.ro/x.zip" filename="x.zip"></download>';
		const { html } = await renderMarkdown(md);
		// filename appears at least twice: in href-like area and in the label span
		expect(html.match(/x\.zip/g)?.length).toBeGreaterThanOrEqual(2);
	});
});
