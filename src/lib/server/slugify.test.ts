import { describe, it, expect } from 'vitest';
import { slugify, generateUntitledSlug, computeReadingTime } from './slugify';

describe('slugify', () => {
	it('lowercases the title', () => {
		expect(slugify('Hello World')).toBe('hello-world');
	});

	it('strips Romanian diacritics', () => {
		expect(slugify('Îngrijire și Bine')).toBe('ingrijire-si-bine');
	});

	it('replaces non-alphanumeric runs with a single hyphen', () => {
		expect(slugify('Hello, World!')).toBe('hello-world');
	});

	it('strips leading and trailing hyphens', () => {
		expect(slugify('!hello!')).toBe('hello');
	});

	it('deduplicates consecutive hyphens', () => {
		expect(slugify('a  b')).toBe('a-b');
	});

	it('truncates to 80 chars', () => {
		const long = 'a'.repeat(100);
		expect(slugify(long).length).toBeLessThanOrEqual(80);
	});

	it('returns empty string for blank input', () => {
		expect(slugify('   ')).toBe('');
	});
});

describe('generateUntitledSlug', () => {
	it('returns a string starting with "untitled-"', () => {
		expect(generateUntitledSlug()).toMatch(/^untitled-/);
	});

	it('generates unique values on consecutive calls', () => {
		const a = generateUntitledSlug();
		const b = generateUntitledSlug();
		expect(a).not.toBe(b);
	});
});

describe('computeReadingTime', () => {
	it('returns at least 1 minute', () => {
		expect(computeReadingTime('')).toBe(1);
		expect(computeReadingTime('one')).toBe(1);
	});

	it('computes ceil(wordCount / 200)', () => {
		const words = Array(200).fill('word').join(' ');
		expect(computeReadingTime(words)).toBe(1);
		const words201 = words + ' extra';
		expect(computeReadingTime(words201)).toBe(2);
	});
});
