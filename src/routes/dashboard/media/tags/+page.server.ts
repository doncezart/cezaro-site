import { db } from '$lib/server/db';
import { mediaTag } from '$lib/server/db/schema';
import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';

function slugify(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const load = async () => {
	const tags = await db.select().from(mediaTag).orderBy(asc(mediaTag.name));
	return { tags };
};

export const actions = {
	create: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const name = data.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'Name is required.' });
		const slug = slugify(name);
		await db.insert(mediaTag).values({ name, slug }).onConflictDoNothing();
		return { created: true };
	},

	rename: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const name = data.get('name')?.toString().trim();
		if (!id || !name) return fail(400, { error: 'Invalid input.' });
		const slug = slugify(name);
		await db.update(mediaTag).set({ name, slug }).where(eq(mediaTag.id, id));
		return { renamed: true };
	},

	delete: async ({ request }: { request: Request }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (!id) return fail(400, { error: 'Invalid id.' });
		await db.delete(mediaTag).where(eq(mediaTag.id, id));
		return { deleted: true };
	},
};
