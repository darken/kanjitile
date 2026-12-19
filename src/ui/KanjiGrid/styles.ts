/* Tailwind class strings for the tiles. Colors come from the glass-* tokens in ../theme.css. */

export const tileBase = [
	'group relative block aspect-square w-full cursor-pointer overflow-hidden @container',
	// Squircle corners where supported (Chrome), rounded corners elsewhere
	'rounded-[22px] [corner-shape:squircle]',
	// Glass. No backdrop-blur: blurring behind every tile while scrolling dropped frames
	// (~23 ms vs ~8 ms), and the backdrop shapes are already blurred, so it looked the same.
	// If sharp content ever sits behind the tiles, blur that layer once instead.
	'backdrop-saturate-[1.6]',
	// Motion and touch
	'transition-[transform,background-color,box-shadow] duration-150 ease-out',
	'active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100',
	'touch-manipulation [-webkit-tap-highlight-color:transparent]',
	'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-glass-focus',
	// Light that follows the pointer
	'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit]',
	'after:opacity-0 after:transition-opacity after:duration-300',
	'hover:after:opacity-100 active:after:opacity-100'
].join(' ');

export const tileSmall = [
	'supports-[corner-shape:squircle]:rounded-[36px]',
	'bg-white/45 dark:bg-white/6',
	'shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_8px_24px_rgba(0,0,0,.07)]',
	'dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_10px_30px_rgba(0,0,0,.5)]',
	'after:bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgba(255,255,255,.75),transparent_55%)]',
	'dark:after:bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgba(255,255,255,.16),transparent_55%)]'
].join(' ');

export const tileBig = [
	'col-span-2 row-span-2 supports-[corner-shape:squircle]:rounded-[60px]',
	'bg-glass-ink/72 dark:bg-glass-paper/88',
	'shadow-[inset_0_1px_0_rgba(255,255,255,.22),inset_0_0_0_1px_rgba(255,255,255,.08),0_14px_34px_rgba(0,0,0,.18)]',
	'dark:shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_14px_34px_rgba(0,0,0,.5)]',
	'after:bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgba(255,255,255,.18),transparent_55%)]',
	'dark:after:bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgba(255,255,255,.6),transparent_55%)]'
].join(' ');

export const kanjiBase =
	'pointer-events-none absolute inset-0 flex items-center justify-center font-kanji text-[52cqw] leading-none font-normal';
export const kanjiSmall = 'text-glass-ink dark:text-glass-paper';
export const kanjiBig = 'text-white dark:text-glass-ink';

export const numberBase = 'pointer-events-none absolute font-sans leading-none font-medium tabular-nums';
export const numberSmall = 'top-[9%] left-[11%] text-[11px] text-glass-ink/60 dark:text-glass-paper/60';
export const numberBig = 'top-[7%] left-[8%] text-xs text-white/70 dark:text-glass-ink/60';

/** The badge sits in the top-right corner, mirroring the number. */
export const badgeBase = 'pointer-events-none absolute font-kanji leading-none';
export const badgeSmall = 'top-[9%] right-[11%] text-[11px]';
export const badgeBig = 'top-[7%] right-[8%] text-xs';
/** Badge ink: muted by default, full ink with `badgeStrong`. */
export const badgeSmallMuted = 'text-glass-ink/60 dark:text-glass-paper/60';
export const badgeSmallStrong = 'text-glass-ink dark:text-glass-paper';
export const badgeBigMuted = 'text-white/70 dark:text-glass-ink/60';
export const badgeBigStrong = 'text-white dark:text-glass-ink';

/** A state dot, centered under the kanji. Its color comes from the item. */
export const dotBase = 'pointer-events-none absolute bottom-[9%] left-1/2 size-1.5 -translate-x-1/2 rounded-full';
