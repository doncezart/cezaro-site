import { onNavigate } from '$app/navigation';

/**
 * Page transitions, done with the browser's View Transitions API.
 *
 * Each navigation is one of four kinds, picked from the first path segment
 * (the "app": /notes, /music, …; the desktop is no app):
 *
 *   open    desktop → app   The icon you clicked grows into the window.
 *   close   app → desktop   The window shrinks back into its icon.
 *   switch  app → app       The window stays; its contents crossfade.
 *   within  inside one app  The same: only what differs is seen to change.
 *
 * The kind is written to <html data-vt="…"> for the duration, which is what
 * the ::view-transition rules in /css/transitions.css key off. The morphing
 * works by giving the icon and the window the same view-transition-name
 * ("app-window"): the window carries it in CSS, the icon gets it here for
 * just the one transition.
 *
 * Browsers without View Transitions, and reduced motion, simply navigate;
 * AppWindow then plays its own small open and close animation.
 */

type Kind = 'open' | 'close' | 'switch' | 'within';

export const appOf = (path: string) => path.split('/')[1] ?? '';

/** The icon (desktop or dock) the next navigation was started from. */
let origin: HTMLElement | null = null;
/** Increments per transition, so a finished one never clears a newer one's state. */
let seq = 0;
/** Where each open app came from, so closing returns it to the same place. */
const openedFrom = new Map<string, 'desktop' | 'dock'>();

/** Click handler hook: remember which icon an app is being opened from. */
export function noteOrigin(el: HTMLElement | null) {
	origin = el;
}

let booted = false;
/** The site has finished its first load: later desktop visits skip the start-up animation. */
export function markBooted() {
	booted = true;
}
export function hasBooted(): boolean {
	return booted;
}

/** True while a view transition is running (AppWindow skips its own animation). */
export function transitionRunning(): boolean {
	return typeof document !== 'undefined' && !!document.documentElement.dataset.vt;
}

function iconFor(app: string, where: 'desktop' | 'dock'): HTMLElement | null {
	const el = document.querySelector<HTMLElement>(`[data-app-icon="${where}"][data-app="${CSS.escape(app)}"]`);
	if (!el) return null;
	// Only something on screen can be morphed to.
	const r = el.getBoundingClientRect();
	return r.width > 0 && r.bottom > 0 && r.top < innerHeight ? el : null;
}

/** Call once, from the root layout. */
export function setupPageTransitions() {
	onNavigate((nav) => {
		if (typeof document.startViewTransition !== 'function') return;
		if (nav.willUnload || !nav.from || !nav.to) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Phones animate their own back/forward swipe; don't play a second one.
		if (nav.type === 'popstate' && matchMedia('(pointer: coarse)').matches) return;

		const from = nav.from.url;
		const to = nav.to.url;
		// Same page with different filters (search as you type, genre chips):
		// no transition, it would only get in the way of typing.
		if (from.pathname === to.pathname) return;

		const a = appOf(from.pathname);
		const b = appOf(to.pathname);
		if (!a && !b) return;
		const kind: Kind = !a ? 'open' : !b ? 'close' : a === b ? 'within' : 'switch';

		const named: HTMLElement[] = [];
		const name = (el: HTMLElement | null) => {
			if (!el) return;
			el.style.viewTransitionName = 'app-window';
			named.push(el);
		};
		const unname = () => {
			for (const el of named.splice(0)) el.style.viewTransitionName = '';
		};

		if (kind === 'open') {
			const src = origin?.isConnected ? origin : iconFor(b, 'dock');
			if (src) openedFrom.set(b, src.dataset.appIcon === 'dock' ? 'dock' : 'desktop');
			name(src);
		}
		origin = null;

		const root = document.documentElement;
		root.dataset.vt = kind;
		const id = ++seq;

		return new Promise<void>((resolve) => {
			const vt = document.startViewTransition(async () => {
				resolve();
				await nav.complete;
				// The dock icon is still there after opening: only the window
				// may carry the name now, or the transition is abandoned.
				unname();
				if (kind === 'close') {
					const back = openedFrom.get(a) ?? 'desktop';
					openedFrom.delete(a);
					name(iconFor(a, back) ?? iconFor(a, back === 'dock' ? 'desktop' : 'dock'));
				}
			});
			vt.finished.finally(() => {
				unname();
				if (id === seq) delete root.dataset.vt;
			});
		});
	});
}
