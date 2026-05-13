import { redirect } from '@sveltejs/kit';
import { eq, asc } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { post as posts } from '$lib/server/db/schema';

interface TreePost {
    slug: string;
    title: string;
    description: string;
    date: Date;
    lang: string;
}

interface TreeSubcategory {
    name: string;
    posts: TreePost[];
}

interface TreeCategory {
    name: string;
    subcategories: Map<string, TreeSubcategory>;
    posts: TreePost[]; // For posts without subcategory
}

export async function load({ params }) {
    const postsList = await db
        .select({
            slug: posts.slug,
            title: posts.title,
            category: posts.category,
            subcategory: posts.subcategory,
            description: posts.description,
            date: posts.date,
            lang: posts.lang
        })
        .from(posts)
        .where(eq(posts.lang, params.lang))
        .orderBy(asc(posts.title));

    if (postsList.length === 0) {
        throw redirect(307, '/notes/en');
    }

    const treeData = new Map<string, TreeCategory>();

    for (const post of postsList) {
        // Fix line 62: Use nullish coalescing for category
        const category = post.category;
        const subcategory = post.subcategory;

        if (!treeData.has(category)) {
            treeData.set(category, {
                name: category,
                subcategories: new Map(),
                posts: []
            });
        }

        const postData: TreePost = {
            slug: post.slug,
            title: post.title,
            description: post.description ?? '',
            date: post.date,
            lang: post.lang
        };

        if (subcategory) {
            const categoryData = treeData.get(category)!;
            if (!categoryData.subcategories.has(subcategory)) {
                categoryData.subcategories.set(subcategory, {
                    name: subcategory,
                    posts: []
                });
            }
            categoryData.subcategories.get(subcategory)!.posts.push(postData);
        } else {
            treeData.get(category)!.posts.push(postData);
        }
    }

    const sortedTree = Array.from(treeData.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, category]) => ({
            name: category.name,
            subcategories: Array.from(category.subcategories.entries())
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([, subcategory]) => ({
                    name: subcategory.name,
                    posts: subcategory.posts.sort((a, b) => a.title.localeCompare(b.title))
                })),
            posts: category.posts.sort((a, b) => a.title.localeCompare(b.title))
        }));

    return { posts: sortedTree };
}