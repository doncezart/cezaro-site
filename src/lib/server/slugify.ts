import { createId } from '@paralleldrive/cuid2';

/**
 * Converts a title string to a URL-safe slug.
 */
export function slugify(title: string): string {
	return title
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.replace(/-{2,}/g, '-')
		.slice(0, 80);
}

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
