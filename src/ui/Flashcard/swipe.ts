/* Swipe math for Flashcard. Positions are written straight to the element, so dragging never re-renders. */

export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

/** Movement under this many pixels is a tap, not a drag. */
export const TAP_SLOP = 8;
/** How long the card takes to fly off or spring back, in ms. */
export const FLING_MS = 220;

export function directionOf(dx: number, dy: number): SwipeDirection {
	if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
	return dy < 0 ? 'up' : 'down';
}

/** How far along the swipe is, from 0 to 1 at the point where letting go commits it. */
export function progress(dx: number, dy: number, card: DOMRect): number {
	const horizontal = Math.abs(dx) >= Math.abs(dy);
	const distance = horizontal ? Math.abs(dx) : Math.abs(dy);
	const threshold = Math.min(140, (horizontal ? card.width : card.height) * 0.3);
	return Math.min(1, distance / threshold);
}

/**
 * Whether letting go commits the swipe: past the threshold, or a quick flick.
 * `velocity` is in pixels per ms along the swipe's direction.
 */
export function commits(dx: number, dy: number, velocity: number, card: DOMRect): boolean {
	const distance = Math.max(Math.abs(dx), Math.abs(dy));
	return progress(dx, dy, card) >= 1 || (velocity > 0.5 && distance > 40);
}

/** The card while dragging: it follows the pointer, and tilts a little when moved sideways. */
export function dragTransform(dx: number, dy: number): string {
	return `translate(${dx}px, ${dy}px) rotate(${dx * 0.04}deg)`;
}

/** Where the card flies to when a swipe commits: just past the edge of the window. */
export function flyTransform(direction: SwipeDirection, dx = 0, dy = 0): string {
	const w = window.innerWidth;
	const h = window.innerHeight;
	if (direction === 'left') return dragTransform(-w, dy);
	if (direction === 'right') return dragTransform(w, dy);
	return `translate(${dx}px, ${direction === 'up' ? -h : h}px)`;
}
