export type NoteCard = {
	noteId: number;
	slug: string;
	title: string;
	description: string | null;
	readingTimeMinutes: number;
	publishedAt: Date | null;
	highlighted: boolean;
	primaryCategory: {
		id: number;
		slug: string;
		name: string;
		parentId: number | null;
		parentSlug: string | null;
		parentName: string | null;
	} | null;
	tags: Array<{ id: number; slug: string; name: string }>;
};

export type CategoryGroup = {
	categoryId: number | null;
	categorySlug: string | null;
	categoryName: string;
	parentId: number | null;
	parentSlug: string | null;
	parentName: string | null;
	notes: NoteCard[];
};

/**
 * Sort a list of NoteCards by the given strategy.
 * Returns a new array — does not mutate the input.
 */
export function sortNotes(notes: NoteCard[], sort: 'date' | 'alpha' | 'time'): NoteCard[] {
	const sorted = [...notes];
	if (sort === 'alpha') {
		return sorted.sort((a, b) => a.title.localeCompare(b.title));
	}
	if (sort === 'time') {
		return sorted.sort((a, b) => a.readingTimeMinutes - b.readingTimeMinutes);
	}
	// 'date': newest first (null publishedAt treated as epoch 0 → sorts to end)
	return sorted.sort((a, b) => {
		const da = a.publishedAt?.getTime() ?? 0;
		const db = b.publishedAt?.getTime() ?? 0;
		return db - da;
	});
}

/**
 * Group notes by their primary category (position=0 in note_category).
 * Notes with no primary category go into an "Uncategorized" group at the end.
 * Categorized groups are sorted alphabetically by categoryName.
 */
export function groupByPrimaryCategory(notes: NoteCard[]): CategoryGroup[] {
	const groups = new Map<number | null, CategoryGroup>();

	for (const note of notes) {
		const cat = note.primaryCategory;
		const key = cat?.id ?? null;

		if (!groups.has(key)) {
			groups.set(key, {
				categoryId: cat?.id ?? null,
				categorySlug: cat?.slug ?? null,
				categoryName: cat?.name ?? 'Uncategorized',
				parentId: cat?.parentId ?? null,
				parentSlug: cat?.parentSlug ?? null,
				parentName: cat?.parentName ?? null,
				notes: [],
			});
		}
		groups.get(key)!.notes.push(note);
	}

	return Array.from(groups.values()).sort((a, b) => {
		if (a.categoryId === null) return 1; // uncategorized always last
		if (b.categoryId === null) return -1;
		return a.categoryName.localeCompare(b.categoryName);
	});
}
