import { db } from '$lib/server/db';
import { post, photoItem, song } from '$lib/server/db/schema';
import { count } from 'drizzle-orm';
import wallpapers from '$lib/data/wallpapers.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const [[{ postCount }], [{ mediaCount }], [{ songCount }]] = await Promise.all([
    db.select({ postCount: count() }).from(post),
    db.select({ mediaCount: count() }).from(photoItem),
    db.select({ songCount: count() }).from(song)
  ]);

  return {
    counts: {
      posts: postCount,
      media: mediaCount,
      songs: songCount,
      wallpapers: wallpapers.length
    }
  };
};
