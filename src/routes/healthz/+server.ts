import { sql } from 'drizzle-orm';
import { json, text } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';

export const GET: RequestHandler = async () => {
	try {
		await db.execute(sql`select 1`);
		return json({ status: 'ok', db: 'up', time: new Date().toISOString() });
	} catch (err) {
		return new Response(
			JSON.stringify({ status: 'degraded', db: 'down', error: (err as Error).message }),
			{ status: 503, headers: { 'content-type': 'application/json' } },
		);
	}
};

export const HEAD: RequestHandler = async () => text('');
