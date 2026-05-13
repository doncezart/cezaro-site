import { db } from '$lib/server/db/index';
import { post as posts } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { compile } from 'mdsvex';
import { mdsvexOptions } from '../../../../../svelte.config.js'

export const load: PageServerLoad = async ({ params }) => {
    const { lang, slug } = params;
    console.log(slug)
    try {
        const note = await db.select()
            .from(posts)
            .where(and(
                eq(posts.slug, slug),
                eq(posts.lang, lang)
            ))
            .limit(1);
        if (!note[0]) {
            throw error(404, 'Note not found');
        }


        return {
            meta: {
                title: note[0].title,
                description: note[0].description,
                category: note[0].category,
                subcategory: note[0].subcategory
            },
            content: await compile(note[0].content, mdsvexOptions)
        };
    } catch (err) {
        console.error('Error loading note:', err);
        throw error(500, 'Error loading note');
    }
};