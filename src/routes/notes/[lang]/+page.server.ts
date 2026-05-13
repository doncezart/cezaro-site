import type { PageServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: PageServerLoad = ({ params }) => {
	return { posts: [], lang: params.lang };
};
