import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: PageServerLoad = () => {
	throw error(501, 'Not implemented yet');
};
