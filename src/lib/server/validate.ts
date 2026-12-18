/**
 * Tiny validation helpers for SvelteKit form actions.
 * Goal: stop oversized payloads from reaching the DB / R2.
 */

export type StringFieldOpts = {
	min?: number;
	max?: number;
	allowEmpty?: boolean;
	trim?: boolean;
};

/**
 * Returns the trimmed string if valid, otherwise null.
 * Use the result in a `if (X === null) return fail(400, {...})` pattern.
 */
export function asString(value: unknown, opts: StringFieldOpts = {}): string | null {
	const { min = 0, max = 1000, allowEmpty = false, trim = true } = opts;
	if (typeof value !== 'string') return null;
	const v = trim ? value.trim() : value;
	if (!allowEmpty && v.length === 0) return null;
	if (v.length < min) return null;
	if (v.length > max) return null;
	return v;
}

/** Like asString but returns undefined for empty/missing, otherwise validates. */
export function asOptionalString(value: unknown, opts: StringFieldOpts = {}): string | null | undefined {
	if (value === null || value === undefined) return undefined;
	if (typeof value === 'string' && value.trim() === '') return undefined;
	return asString(value, { allowEmpty: false, ...opts });
}

/** Common length caps for our schema. Adjust here once, applied everywhere. */
export const FIELD_LIMITS = {
	title: 300,
	shortLabel: 200,
	url: 2048,
	description: 5000,
	notes: 20000,
	body: 200000, // long-form markdown
	tagName: 80,
} as const;
