import { db } from '$lib/server/db';
import { posts } from '$lib/server/db/schema';
import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
    const allPosts = await db.select().from(posts).orderBy(posts.title);
    const languages = [...new Set(allPosts.map(post => post.lang))];
    return { 
        posts: allPosts,
        languages 
    };
};

export const actions = {
    create: async ({ request }) => {
        const data = await request.formData();
        
        const title = data.get('title')?.toString();
        const description = data.get('description')?.toString();
        const thumbnail = data.get('thumbnail')?.toString();
        const lang = data.get('lang')?.toString();
        const category = data.get('category')?.toString();
        const subcategory = data.get('subcategory')?.toString();
        const content = data.get('content')?.toString();
        const slug = data.get('slug')?.toString();

        if (!title || !lang || !category || !subcategory || !content || !slug) {
            return fail(400, { error: 'Missing required fields' });
        }

        try {
            await db.insert(posts).values({
                title,
                description,
                thumbnail,
                lang,
                category,
                subcategory,
                content,
                slug
            }).onConflictDoUpdate({
                target: posts.slug,
                set: {
                    title,
                    description,
                    thumbnail,
                    lang,
                    category,
                    subcategory,
                    content
                }
            });

            return { success: true };
        } catch (error) {
            return fail(500, { error });
        }
    },

    toggleHighlight: async ({ request }) => {
        const data = await request.formData();
        const slug = data.get('slug')?.toString();
        
        if (!slug) {
            return fail(400, { error: 'Missing slug' });
        }

        try {
            const post = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
            await db.update(posts)
                .set({ highlighted: !post[0].highlighted })
                .where(eq(posts.slug, slug));
            return { success: true };
        } catch (error) {
            return fail(500, { error });
        }
    },
    
    delete: async ({ request }) => {
        const data = await request.formData();
        const slug = data.get('slug')?.toString();
        
        if (!slug) {
            return fail(400, { error: 'Missing slug' });
        }

        try {
            await db.delete(posts).where(eq(posts.slug, slug));
            return { success: true };
        } catch (error) {
            return fail(500, { error });
        }
    }
} satisfies Actions;