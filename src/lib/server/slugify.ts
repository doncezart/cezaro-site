import { createId } from '@paralleldrive/cuid2';

export { slugify } from '$lib/slugify';

/**
 * Generates a unique slug for an "Untitled Note".
 */
export function generateUntitledSlug(): string {
	return `untitled-${createId()}`;
}

/**
 * Estimates reading time in minutes. Minimum 1.
 */
export function computeReadingTime(content: string): number {
	const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(wordCount / 200));
}
