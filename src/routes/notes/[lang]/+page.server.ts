import { eq, desc, and } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { post as posts } from '$lib/server/db/schema';

export async function load({ params }) {
    // Get featured posts
    const featuredPosts = await db
        .select({
            slug: posts.slug,
            title: posts.title,
            description: posts.description,
            date: posts.date,
            lang: posts.lang
        })
        .from(posts)
        .where(and(
            eq(posts.lang, params.lang),
            eq(posts.highlighted, true)
        ))
        .orderBy(desc(posts.date));

    // Get recent posts 
    const recentPosts = await db
        .select({
            slug: posts.slug,
            title: posts.title,
            description: posts.description,
            date: posts.date,
            lang: posts.lang
        })
        .from(posts)
        .where(eq(posts.lang, params.lang))
        .orderBy(desc(posts.date))
        .limit(5);

    return {
        featured: featuredPosts,
        recent: recentPosts
    };
}