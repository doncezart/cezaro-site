import { describe, it, expect } from 'vitest';
import { buildRssFeed, buildAtomFeed, type FeedNote } from './feed.js';

const note1: FeedNote = {
  slug: 'my-note',
  title: 'My Note',
  description: 'A short description.',
  html: '<p>Full content here.</p>',
  publishedAt: new Date('2024-06-01T10:00:00Z'),
  updatedAt: new Date('2024-06-02T08:00:00Z'),
  categories: ['Design'],
};

const note2: FeedNote = {
  slug: 'second-note',
  title: 'Second Note',
  description: null,
  html: '<p>More content.</p>',
  publishedAt: new Date('2024-05-15T12:00:00Z'),
  updatedAt: new Date('2024-05-15T12:00:00Z'),
  categories: [],
};

describe('buildRssFeed', () => {
  it('returns a string starting with XML declaration', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml.startsWith('<?xml')).toBe(true);
  });

  it('includes channel title and link', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<title>ceza.ro notes (en)</title>');
    expect(xml).toContain('<link>https://ceza.ro/notes/en</link>');
  });

  it('includes an item for each note', () => {
    const xml = buildRssFeed('en', [note1, note2]);
    expect(xml.match(/<item>/g)?.length).toBe(2);
  });

  it('item includes title, link, guid, and pubDate', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<title>My Note</title>');
    expect(xml).toContain('<link>https://ceza.ro/notes/en/my-note</link>');
    expect(xml).toContain('https://ceza.ro/notes/en/my-note</guid>');
    expect(xml).toContain('<pubDate>');
  });

  it('item includes description when present', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('A short description.');
  });

  it('item description is empty string when null', () => {
    const xml = buildRssFeed('en', [note2]);
    expect(xml).toContain('<description></description>');
  });

  it('item includes category elements', () => {
    const xml = buildRssFeed('en', [note1]);
    expect(xml).toContain('<category>Design</category>');
  });

  it('escapes HTML entities in title', () => {
    const tricky: FeedNote = { ...note1, title: 'A & B <test>' };
    const xml = buildRssFeed('en', [tricky]);
    expect(xml).toContain('A &amp; B &lt;test&gt;');
  });
});

describe('buildAtomFeed', () => {
  it('returns Atom feed with correct namespace', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('xmlns="http://www.w3.org/2005/Atom"');
  });

  it('includes feed title and id', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('<title>ceza.ro notes (en)</title>');
    expect(xml).toContain('<id>https://ceza.ro/notes/en</id>');
  });

  it('includes an entry for each note', () => {
    const xml = buildAtomFeed('en', [note1, note2]);
    expect(xml.match(/<entry>/g)?.length).toBe(2);
  });

  it('entry includes title, id, and updated', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('<title>My Note</title>');
    expect(xml).toContain('<id>https://ceza.ro/notes/en/my-note</id>');
    expect(xml).toContain('<updated>');
  });

  it('entry includes full HTML content', () => {
    const xml = buildAtomFeed('en', [note1]);
    expect(xml).toContain('type="html"');
    expect(xml).toContain('Full content here.');
  });

  it('escapes HTML entities in title', () => {
    const tricky: FeedNote = { ...note1, title: 'A & B' };
    const xml = buildAtomFeed('en', [tricky]);
    expect(xml).toContain('A &amp; B');
  });
});
