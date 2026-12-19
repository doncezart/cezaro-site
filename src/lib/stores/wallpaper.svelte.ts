/**
 * The wallpaper on screen. Wallpaper.svelte picks it; app windows draw a
 * blurred copy of it behind their contents (the frosted look).
 */
export const wallpaper = $state({ src: '', loaded: false });
