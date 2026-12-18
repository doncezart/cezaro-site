import type { RequestHandler } from './$types';
import { env as pubEnv } from '$env/dynamic/public';

export const prerender = true;

export const GET: RequestHandler = async () => {
	const origin = pubEnv.PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://ceza.ro';
	const body = [
		'User-agent: *',
		'Disallow: /dashboard',
		'Disallow: /api/',
		'Disallow: /login',
		'Allow: /',
		'',
		`Sitemap: ${origin}/sitemap.xml`,
		'',
	].join('\n');
	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=86400',
		},
	});
};
