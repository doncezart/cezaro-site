import type { Handle, HandleServerError } from '@sveltejs/kit';
import { error, redirect } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import * as auth from '$lib/server/auth';
import { log } from '$lib/server/log';
import '$lib/server/env'; // boot-time required-env-var check

const handleSession: Handle = async ({ event, resolve }) => {
	const sessionToken = event.cookies.get(auth.sessionCookieName);

	if (!sessionToken) {
		event.locals.user = null;
		event.locals.session = null;
	} else {
		const { session, user } = await auth.validateSessionToken(sessionToken);
		if (session) {
			auth.setSessionTokenCookie(event, sessionToken, session.expiresAt);
		} else {
			auth.deleteSessionTokenCookie(event);
		}
		event.locals.user = user;
		event.locals.session = session;
	}

	return resolve(event);
};

const PROTECTED_PREFIXES = ['/dashboard'];
const PROTECTED_API_PREFIXES = ['/api'];

function isProtectedRoute(pathname: string): boolean {
	if (PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return true;
	if (PROTECTED_API_PREFIXES.some((p) => pathname.startsWith(p + '/'))) return true;
	return false;
}

const handleAuthz: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;
	const method = event.request.method;
	if (isProtectedRoute(pathname) && !event.locals.user) {
		if (pathname.startsWith('/api/')) error(401, 'Unauthorized');
		if (method === 'GET') redirect(302, '/login');
		error(401, 'Unauthorized');
	}
	return resolve(event);
};

const handleHtmlLang: Handle = async ({ event, resolve }) => {
	const lang = (event.params.lang as string | undefined) ?? 'en';
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('<html lang="en">', `<html lang="${lang}">`),
	});
};

const handleSecurityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);

	const set = (name: string, value: string) => {
		if (!response.headers.has(name)) response.headers.set(name, value);
	};

	set(
		'Content-Security-Policy',
		[
			"default-src 'self'",
			"base-uri 'self'",
			"frame-ancestors 'none'",
			"form-action 'self'",
			"img-src 'self' data: blob: https:",
			"media-src 'self' blob: https:",
			"font-src 'self' data:",
			"style-src 'self' 'unsafe-inline'",
			"script-src 'self' 'unsafe-inline' https://www.youtube.com",
			"connect-src 'self' https:",
			"frame-src https://www.youtube.com https://www.youtube-nocookie.com",
			"object-src 'none'",
		].join('; '),
	);
	set('X-Content-Type-Options', 'nosniff');
	set('X-Frame-Options', 'DENY');
	set('Referrer-Policy', 'strict-origin-when-cross-origin');
	set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
	set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

	return response;
};

export const handle: Handle = sequence(handleSession, handleAuthz, handleHtmlLang, handleSecurityHeaders);

export const handleError: HandleServerError = ({ error: err, event, status, message }) => {
	// Don't log expected 4xx — only unexpected failures.
	if (status >= 500) {
		log.error('unhandled_server_error', {
			status,
			message,
			path: event.url.pathname,
			method: event.request.method,
			userId: event.locals.user?.id ?? null,
			error: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : String(err),
		});
	}
	return { message: status >= 500 ? 'Internal server error' : message };
};
