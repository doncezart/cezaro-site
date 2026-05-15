import { describe, it, expect } from 'vitest';
import { sortNotes, groupByPrimaryCategory, type NoteCard } from './notes-queries.js';

/** Factory that builds a NoteCard with sensible defaults. */
const makeNote = (overrides: Partial<NoteCard> = {}): NoteCard => ({
	noteId: 1,
	slug: 'test-note',
	title: 'Test Note',
	description: null,
	readingTimeMinutes: 5,
	publishedAt: new Date('2024-01-01'),
	highlighted: false,
	primaryCategory: null,
	tags: [],
	...overrides,
});

const cat = (id: number, name: string) => ({
	id,
	slug: name.toLowerCase(),
	name,
	parentId: null,
	parentSlug: null,
	parentName: null,
});

// ── sortNotes ─────────────────────────────────────────────────────────────────

describe('sortNotes', () => {
	it('sorts by date descending (newest first)', () => {
		const notes = [
			makeNote({ noteId: 1, publishedAt: new Date('2024-01-01') }),
			makeNote({ noteId: 2, publishedAt: new Date('2024-06-01') }),
		];
		const result = sortNotes(notes, 'date');
		expect(result[0].noteId).toBe(2);
		expect(result[1].noteId).toBe(1);
	});

	it('sorts alphabetically by title (A→Z)', () => {
		const notes = [
			makeNote({ noteId: 1, title: 'Zebra' }),
			makeNote({ noteId: 2, title: 'Apple' }),
		];
		const result = sortNotes(notes, 'alpha');
		expect(result[0].title).toBe('Apple');
		expect(result[1].title).toBe('Zebra');
	});

	it('sorts by reading time ascending (shortest first)', () => {
		const notes = [
			makeNote({ noteId: 1, readingTimeMinutes: 10 }),
			makeNote({ noteId: 2, readingTimeMinutes: 2 }),
		];
		const result = sortNotes(notes, 'time');
		expect(result[0].noteId).toBe(2);
		expect(result[1].noteId).toBe(1);
	});

	it('does not mutate the original array', () => {
		const notes = [
			makeNote({ noteId: 1, title: 'Zebra' }),
			makeNote({ noteId: 2, title: 'Apple' }),
		];
		sortNotes(notes, 'alpha');
		expect(notes[0].title).toBe('Zebra'); // unchanged
	});

	it('handles notes with null publishedAt (treats as epoch 0, sorts to end)', () => {
		const notes = [
			makeNote({ noteId: 1, publishedAt: null }),
			makeNote({ noteId: 2, publishedAt: new Date('2024-06-01') }),
		];
		const result = sortNotes(notes, 'date');
		expect(result[0].noteId).toBe(2);
		expect(result[1].noteId).toBe(1);
	});
});

// ── groupByPrimaryCategory ────────────────────────────────────────────────────

describe('groupByPrimaryCategory', () => {
	it('groups notes with the same primary category together', () => {
		const design = cat(1, 'Design');
		const notes = [
			makeNote({ noteId: 1, primaryCategory: design }),
			makeNote({ noteId: 2, primaryCategory: design }),
		];
		const groups = groupByPrimaryCategory(notes);
		expect(groups).toHaveLength(1);
		expect(groups[0].categorySlug).toBe('design');
		expect(groups[0].notes).toHaveLength(2);
	});

	it('creates separate groups for different categories', () => {
		const notes = [
			makeNote({ noteId: 1, primaryCategory: cat(1, 'Design') }),
			makeNote({ noteId: 2, primaryCategory: cat(2, 'Code') }),
		];
		const groups = groupByPrimaryCategory(notes);
		expect(groups).toHaveLength(2);
	});

	it('puts uncategorized notes in the last group', () => {
		const notes = [
			makeNote({ noteId: 1, primaryCategory: null }),
			makeNote({ noteId: 2, primaryCategory: cat(1, 'Design') }),
		];
		const groups = groupByPrimaryCategory(notes);
		expect(groups[groups.length - 1].categoryId).toBeNull();
	});

	it('labels the uncategorized group "Uncategorized"', () => {
		const notes = [makeNote({ noteId: 1, primaryCategory: null })];
		const groups = groupByPrimaryCategory(notes);
		expect(groups[0].categoryName).toBe('Uncategorized');
	});

	it('returns an empty array for an empty note list', () => {
		expect(groupByPrimaryCategory([])).toEqual([]);
	});

	it('sorts categorized groups alphabetically by categoryName', () => {
		const notes = [
			makeNote({ noteId: 1, primaryCategory: cat(1, 'Zebra') }),
			makeNote({ noteId: 2, primaryCategory: cat(2, 'Apple') }),
		];
		const groups = groupByPrimaryCategory(notes);
		expect(groups[0].categoryName).toBe('Apple');
		expect(groups[1].categoryName).toBe('Zebra');
	});
});
