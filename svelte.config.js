import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { mdsvex, escapeSvelte } from 'mdsvex'
import { getSingletonHighlighter } from 'shiki'
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';

const languages = [
	'javascript', 'typescript', 'html', 'css', 'json', 'bash', 'shell', 
	'yaml', 'markdown', 'md', 'svelte', 'xml', 'graphql', 'sql', 'php',
	'python', 'java', 'c', 'cpp', 'csharp', 'cs', 'go', 'rust', 'ruby',
	'rb', 'perl', 'swift', 'scala', 'kotlin', 'dart', 'lua', 'r', 'shell',
	'sh', 'bash', 'dockerfile', 'makefile', 'ini', 'properties', 'toml',
	'yaml', 'json5', 'jsonc', 'http', 'mermaid'
  ];

/** @type {import('mdsvex').MdsvexOptions} */
export const mdsvexOptions = {
	// @ts-expect-error remark plugin Transformer<Node,Node> vs Root type mismatch — pre-existing compat issue
	remarkPlugins: [remarkBreaks, remarkGfm],
	highlight: {
	  highlighter: async (code, lang = 'text') => {
		const highlighter = await getSingletonHighlighter({
		  themes: ['github-dark'],
		  langs: languages
		});
		const html = escapeSvelte(highlighter.codeToHtml(code, { 
		  lang: lang ?? 'text', 
		  theme: 'github-dark' 
		}));
		return `${html}`;
	  }
	},
  }

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// @ts-expect-error mdsvex 0.11.x Preprocessor type doesn't exactly match PreprocessorGroup — known compat issue
	preprocess: [vitePreprocess(), mdsvex(mdsvexOptions)],

	kit: {
		adapter: adapter()
	},

	extensions: ['.svelte', '.svx']
};

export default config;