import type { PageServerLoad } from './$types';
import { sortNotes, groupByPrimaryCategory } from '$lib/server/notes-queries';

export const load: PageServerLoad = async ({ url, parent }) => {
	const { navGroups } = await parent();
	const sort = (url.searchParams.get('sort') ?? 'date') as 'date' | 'alpha' | 'time';

	const allNotes = navGroups.flatMap((g) => g.notes);
	const highlighted = allNotes.filter((n) => n.highlighted);
	const regularNotes = allNotes.filter((n) => !n.highlighted);
	const groups = sortNotes(groupByPrimaryCategory(regularNotes), sort);

	return { highlighted, groups, sort };
};
