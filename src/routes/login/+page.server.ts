import { fail, redirect } from '@sveltejs/kit';
import * as auth from '$lib/server/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verify } from '@node-rs/argon2';
import { loginLimiter } from '$lib/server/rate-limit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) throw redirect(302, '/dashboard');
	return {};
};

function clientIp(event: { getClientAddress: () => string; request: Request }): string {
	// SvelteKit's getClientAddress reads from X-Forwarded-For when configured.
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}

export const actions: Actions = {
	login: async (event) => {
		const data = await event.request.formData();
		const username = data.get('username');
		const password = data.get('password');

		if (typeof username !== 'string' || typeof password !== 'string') {
			return fail(400, { error: 'Invalid input' });
		}
		if (username.length === 0 || username.length > 100 || password.length === 0 || password.length > 1000) {
			return fail(400, { error: 'Invalid input' });
		}

		const ip = clientIp(event);
		const ipKey = `ip:${ip}`;
		const userKey = `user:${username.toLowerCase()}`;
		if (!loginLimiter.consume(ipKey) || !loginLimiter.consume(userKey)) {
			return fail(429, { error: 'Too many attempts. Try again in a few minutes.' });
		}

		const [found] = await db.select().from(user).where(eq(user.username, username)).limit(1);

		// Constant-time-ish: always run a verify so failure timing doesn't leak existence.
		const valid = found
			? await verify(found.passwordHash, password).catch(() => false)
			: await verify(
					'$argon2id$v=19$m=19456,t=2,p=1$dummysaltdummysalt$dummyhashdummyhashdummyhashdummyhash',
					password,
				).catch(() => false);

		if (!found || !valid) {
			return fail(400, { error: 'Invalid username or password' });
		}

		// Successful login: clear both buckets for this principal.
		loginLimiter.reset(ipKey);
		loginLimiter.reset(userKey);

		const token = auth.generateSessionToken();
		await auth.createSession(token, found.id);
		auth.setSessionTokenCookie(event, token, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30));

		throw redirect(302, '/dashboard');
	},

	logout: async (event) => {
		if (!event.locals.session) throw redirect(302, '/login');
		await auth.invalidateSession(event.locals.session.id);
		auth.deleteSessionTokenCookie(event);
		throw redirect(302, '/login');
	},
};
