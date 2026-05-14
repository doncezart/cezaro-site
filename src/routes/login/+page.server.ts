import { fail, redirect } from '@sveltejs/kit';
import * as auth from '$lib/server/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verify } from '@node-rs/argon2';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) throw redirect(302, '/dashboard');
	return {};
};

export const actions: Actions = {
	login: async (event) => {
		const data = await event.request.formData();
		const username = data.get('username');
		const password = data.get('password');

		if (typeof username !== 'string' || typeof password !== 'string') {
			return fail(400, { error: 'Invalid input' });
		}

		const [found] = await db.select().from(user).where(eq(user.username, username)).limit(1);

		if (!found) {
			return fail(400, { error: 'Invalid username or password' });
		}

		const valid = await verify(found.passwordHash, password);
		if (!valid) {
			return fail(400, { error: 'Invalid username or password' });
		}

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
	}
};
