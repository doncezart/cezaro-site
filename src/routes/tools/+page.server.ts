import { readFileSync } from 'node:fs';
import { dataPath } from '$lib/server/data-dir';
import type { DesktopIcon, SimpleIcon } from '$lib/types/desktop';
import type { PageServerLoad } from './$types';

type ToolGroup = { title: string | null; tools: SimpleIcon[] };

// The Tools app lists what sits on the right side of the desktop: single
// tools first, then each folder as its own group.
export const load: PageServerLoad = () => {
	let icons: DesktopIcon[] = [];
	try {
		icons = JSON.parse(readFileSync(dataPath('desktop_icons.json'), 'utf-8'));
	} catch (e) {
		console.error('Could not read desktop_icons.json:', e);
	}

	const right = icons.filter((icon) => icon.side === 'right');
	const groups: ToolGroup[] = [
		{ title: null, tools: right.filter((icon): icon is SimpleIcon => icon.type === 'simple') },
		...right.flatMap((icon) =>
			icon.type === 'grid-folder' ? [{ title: icon.label, tools: icon.children }] : []
		)
	];

	return { groups: groups.filter((group) => group.tools.length > 0) };
};
