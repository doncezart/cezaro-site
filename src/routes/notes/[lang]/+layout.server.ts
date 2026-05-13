import type { LayoutServerLoad } from './$types';
// Placeholder — full implementation in Plan 2
export const load: LayoutServerLoad = ({ params }) => {
	return { lang: params.lang };
};
