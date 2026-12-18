import { describe, it, expect } from 'vitest';
import { checkTrustedMediaUrl } from './r2';

const BASE = 'https://media.example.com/cdn';

describe('checkTrustedMediaUrl', () => {
	it('accepts a URL inside the configured R2 host and path prefix', () => {
		expect(() => checkTrustedMediaUrl('https://media.example.com/cdn/media/123.jpg', BASE)).not.toThrow();
	});

	it('accepts when base has no path prefix', () => {
		expect(() => checkTrustedMediaUrl('https://media.example.com/anything.jpg', 'https://media.example.com')).not.toThrow();
	});

	it('rejects http (non-TLS)', () => {
		expect(() => checkTrustedMediaUrl('http://media.example.com/cdn/x.jpg', BASE)).toThrow(/non-https/);
	});

	it('rejects a different host (SSRF attempt)', () => {
		expect(() => checkTrustedMediaUrl('https://evil.com/cdn/x.jpg', BASE)).toThrow(/outside R2 public host/);
	});

	it('rejects a URL outside the configured path prefix', () => {
		expect(() => checkTrustedMediaUrl('https://media.example.com/other/x.jpg', BASE)).toThrow(/outside R2 public path/);
	});

	it('rejects javascript: scheme', () => {
		expect(() => checkTrustedMediaUrl('javascript:alert(1)', BASE)).toThrow();
	});

	it('rejects data: scheme', () => {
		expect(() => checkTrustedMediaUrl('data:text/html,<script>alert(1)</script>', BASE)).toThrow();
	});

	it('rejects a malformed URL', () => {
		expect(() => checkTrustedMediaUrl('not a url', BASE)).toThrow(/Invalid media URL/);
	});

	it('rejects file: scheme', () => {
		expect(() => checkTrustedMediaUrl('file:///etc/passwd', BASE)).toThrow();
	});

	it('rejects empty base', () => {
		expect(() => checkTrustedMediaUrl('https://media.example.com/cdn/a.jpg', '')).toThrow(/not configured/);
	});

	it('rejects path-prefix bypass with leading-substring match', () => {
		// /cdn-evil/x.jpg should not match base /cdn
		expect(() => checkTrustedMediaUrl('https://media.example.com/cdn-evil/x.jpg', BASE)).toThrow(/outside R2 public path/);
	});
});
