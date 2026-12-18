import type { RequestHandler } from './$types';
import { eq, and, desc } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { noteTranslation, siteLanguage } from '$lib/server/db/schema';
import { env as pubEnv } from '$env/dynamic/public';

function escapeXml(s: string): string {
	return s.replace(/[<>&'"]/g, (c) =>
		c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c === "'" ? '&apos;' : '&quot;',
	);
}

export const GET: RequestHandler = async () => {
	const origin = (pubEnv.PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://ceza.ro');

	const langs = await db
		.select({ code: siteLanguage.code })
		.from(siteLanguage)
		.where(eq(siteLanguage.enabled, true));

	const notes = await db
		.select({
			lang: noteTranslation.lang,
			slug: noteTranslation.slug,
			updatedAt: noteTranslation.updatedAt,
		})
		.from(noteTranslation)
		.where(eq(noteTranslation.status, 'published'))
		.orderBy(desc(noteTranslation.updatedAt));

	const urls: Array<{ loc: string; lastmod?: string; priority?: string }> = [
		{ loc: `${origin}/`, priority: '1.0' },
		{ loc: `${origin}/notes`, priority: '0.8' },
		{ loc: `${origin}/media`, priority: '0.7' },
		{ loc: `${origin}/music`, priority: '0.7' },
		{ loc: `${origin}/tools`, priority: '0.6' },
		{ loc: `${origin}/barcode-generator`, priority: '0.6' },
		...langs.map((l) => ({ loc: `${origin}/notes/${l.code}`, priority: '0.7' })),
		...notes.map((n) => ({
			loc: `${origin}/notes/${n.lang}/${n.slug}`,
			lastmod: n.updatedAt ? new Date(n.updatedAt).toISOString() : undefined,
			priority: '0.6',
		})),
	];

	const body =
		`<?xml version="1.0" encoding="UTF-8"?>\n` +
		`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
		urls
			.map(
				(u) =>
					`  <url><loc>${escapeXml(u.loc)}</loc>` +
					(u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '') +
					(u.priority ? `<priority>${u.priority}</priority>` : '') +
					`</url>`,
			)
			.join('\n') +
		`\n</urlset>\n`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
		},
	});
};
