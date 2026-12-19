/* Tailwind class strings for Flashcard. Colors come from the glass-* tokens in ../theme.css. */

/** Fades and grows in when a new card mounts. */
export const enter = [
	'relative transition-[opacity,scale] duration-200 ease-out',
	'starting:scale-95 starting:opacity-0 motion-reduce:transition-none'
].join(' ');

/** Follows the pointer. touch-none: the browser must not scroll or zoom while the card is dragged. */
export const drag = [
	'relative size-full touch-none select-none perspective-distant',
	'cursor-grab active:cursor-grabbing [-webkit-tap-highlight-color:transparent]'
].join(' ');

/** Turns over when the answer is shown. */
export const flip = [
	'relative grid size-full transform-3d',
	'transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none'
].join(' ');

export const face = [
	'col-start-1 row-start-1 flex size-full flex-col overflow-hidden backface-hidden @container',
	'rounded-[40px] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[80px]',
	'bg-white/55 text-glass-ink backdrop-saturate-[1.6] dark:bg-white/7 dark:text-glass-paper',
	'shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_20px_50px_rgba(0,0,0,.08)]',
	'dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_20px_50px_rgba(0,0,0,.5)]'
].join(' ');

/** A tinted wash and a label over the card, showing what letting go will do. */
export const overlay = [
	'pointer-events-none absolute inset-0 z-10 flex items-start justify-center pt-[8%] opacity-0',
	'rounded-[40px] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[80px]'
].join(' ');

export const overlayLabel =
	'rounded-full px-4 py-1.5 text-sm font-semibold tracking-wide text-white uppercase shadow-[0_4px_14px_rgba(0,0,0,.15)]';

export const tones = {
	danger: { wash: 'bg-glass-danger/15 inset-ring-2 inset-ring-glass-danger/60', label: 'bg-glass-danger' },
	warning: { wash: 'bg-glass-warning/15 inset-ring-2 inset-ring-glass-warning/60', label: 'bg-glass-warning' },
	success: { wash: 'bg-glass-success/15 inset-ring-2 inset-ring-glass-success/60', label: 'bg-glass-success' },
	info: { wash: 'bg-glass-info/15 inset-ring-2 inset-ring-glass-info/60', label: 'bg-glass-info' }
};
