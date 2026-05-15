import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { renderMarkdown } from '$lib/server/markdown';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) throw error(401, 'Unauthorized');

  const body = await request.json().catch(() => null);
  if (!body || typeof body.content !== 'string') {
    throw error(400, 'content string required');
  }

  const { html, toc } = await renderMarkdown(body.content as string);
  return json({ html, toc });
};
