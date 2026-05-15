export type FeedNote = {
  slug: string;
  title: string;
  description: string | null;
  html: string;
  publishedAt: Date | null;
  updatedAt: Date;
  categories: string[];
};

/** Escape XML special characters in text content. */
function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** RFC 822 date string for RSS pubDate. */
function rfc822(date: Date): string {
  return date.toUTCString();
}

/** ISO 8601 date string for Atom updated/published. */
function iso(date: Date): string {
  return date.toISOString();
}

/**
 * Build an RSS 2.0 XML string for the given language feed.
 * Includes last 50 published notes (caller is responsible for limiting the list).
 * Description field only (not full HTML body) per spec §5.2.
 */
export function buildRssFeed(lang: string, notes: FeedNote[]): string {
  const base = `https://ceza.ro/notes/${lang}`;

  const items = notes
    .map((n) => {
      const cats = n.categories.map((c) => `    <category>${esc(c)}</category>`).join('\n');
      const pubDate = n.publishedAt ? `    <pubDate>${rfc822(n.publishedAt)}</pubDate>` : '';
      return [
        '  <item>',
        `    <title>${esc(n.title)}</title>`,
        `    <link>${base}/${n.slug}</link>`,
        `    <guid isPermaLink="true">${base}/${n.slug}</guid>`,
        `    <description>${esc(n.description ?? '')}</description>`,
        pubDate,
        cats,
        '  </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const lastBuild = notes[0]?.publishedAt ? rfc822(notes[0].publishedAt) : rfc822(new Date());

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '<channel>',
    `  <title>ceza.ro notes (${esc(lang)})</title>`,
    `  <link>${base}</link>`,
    `  <description>Notes, essays, and thoughts by Cezar Gabriel.</description>`,
    `  <language>${esc(lang)}</language>`,
    `  <lastBuildDate>${lastBuild}</lastBuildDate>`,
    items,
    '</channel>',
    '</rss>',
  ].join('\n');
}

/**
 * Build an Atom 1.0 XML string for the given language feed.
 * Includes full rendered HTML body in <content type="html"> per spec §5.3.
 */
export function buildAtomFeed(lang: string, notes: FeedNote[]): string {
  const base = `https://ceza.ro/notes/${lang}`;
  const updated = notes[0]?.updatedAt ? iso(notes[0].updatedAt) : iso(new Date());

  const entries = notes
    .map((n) => {
      const published = n.publishedAt
        ? `    <published>${iso(n.publishedAt)}</published>`
        : '';
      return [
        '  <entry>',
        `    <title>${esc(n.title)}</title>`,
        `    <id>${base}/${n.slug}</id>`,
        `    <link href="${base}/${n.slug}" />`,
        `    <updated>${iso(n.updatedAt)}</updated>`,
        published,
        `    <content type="html">${esc(n.html)}</content>`,
        '  </entry>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <title>ceza.ro notes (${esc(lang)})</title>`,
    `  <id>${base}</id>`,
    `  <link href="${base}" />`,
    `  <link rel="self" href="${base}/atom.xml" />`,
    `  <updated>${updated}</updated>`,
    `  <author><name>Cezar Gabriel</name><uri>https://ceza.ro</uri></author>`,
    entries,
    '</feed>',
  ].join('\n');
}
