import { useImperativeHandle, useRef, type PointerEvent, type ReactNode, type Ref } from 'react';
import { commits, directionOf, dragTransform, FLING_MS, flyTransform, progress, TAP_SLOP, type SwipeDirection } from './swipe';
import { drag, enter, face, flip, overlay, overlayLabel, tones } from './styles';

export type SwipeTone = keyof typeof tones;

/** What a swipe in one direction does: the label and color shown while dragging that way. */
export type SwipeAction = { label: string; tone: SwipeTone };

export type FlashcardHandle = {
	/** Throw the card off in a direction, as a swipe would, then call `onSwipe`. For keyboard and button answers. */
	fling: (direction: SwipeDirection) => void;
};

export type FlashcardProps = {
	front: ReactNode;
	back: ReactNode;
	/** Whether the back is showing. Tapping the front calls `onReveal`; the card turns over when this becomes true. */
	revealed: boolean;
	onReveal?: () => void;
	/** Swipes the card accepts once revealed. Directions left out spring back. */
	swipes?: Partial<Record<SwipeDirection, SwipeAction>>;
	/**
	 * Called after a committed swipe (or `fling`) has thrown the card off screen.
	 * The card stays off screen: show the next one with a new `key`.
	 */
	onSwipe?: (direction: SwipeDirection) => void;
	/** Size and placement, for the outer element. The card fills it. */
	className?: string;
	/** Accessible name for the card. */
	label?: string;
	ref?: Ref<FlashcardHandle>;
};

type Drag = {
	pointerId: number;
	startX: number;
	startY: number;
	dx: number;
	dy: number;
	lastX: number;
	lastY: number;
	lastTime: number;
	/** Pixels per ms, from the last two pointer moves. */
	vx: number;
	vy: number;
	dragging: boolean;
};

const DIRECTIONS: SwipeDirection[] = ['left', 'right', 'up', 'down'];

const reduceMotion = () =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A flashcard: tap to turn it over, then swipe it away in one of up to four directions.
 * While dragging, a tinted label shows what letting go will do. Place it inside <GlassBackdrop>.
 *
 * The card itself isn't focusable: give keyboard users buttons (and keys) that call `onReveal`
 * and `fling()`, so every answer can be given without a pointer.
 */
export function Flashcard({ front, back, revealed, onReveal, swipes = {}, onSwipe, className = '', label, ref }: FlashcardProps) {
	const cardRef = useRef<HTMLDivElement>(null);
	const overlays = useRef<Partial<Record<SwipeDirection, HTMLDivElement | null>>>({});
	const state = useRef<Drag | null>(null);
	const flung = useRef(false);

	function showOverlay(direction: SwipeDirection | null, amount: number) {
		for (const d of DIRECTIONS) {
			const el = overlays.current[d];
			if (el) el.style.opacity = d === direction ? String(amount) : '0';
		}
	}

	function fling(direction: SwipeDirection, dx = 0, dy = 0) {
		const el = cardRef.current;
		if (!el || flung.current) return;
		flung.current = true;
		showOverlay(direction, 1);
		if (reduceMotion()) {
			onSwipe?.(direction);
			return;
		}
		el.style.transition = `transform ${FLING_MS}ms ease-in, opacity ${FLING_MS}ms ease-in`;
		el.style.transform = flyTransform(direction, dx, dy);
		el.style.opacity = '0';
		setTimeout(() => onSwipe?.(direction), FLING_MS);
	}

	useImperativeHandle(ref, () => ({ fling: (direction) => fling(direction) }));

	function springBack(el: HTMLElement) {
		el.style.transition = `transform ${FLING_MS}ms cubic-bezier(.2,.8,.2,1)`;
		el.style.transform = '';
		showOverlay(null, 0);
	}

	function onPointerDown(e: PointerEvent<HTMLDivElement>) {
		if (flung.current || state.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
		try {
			e.currentTarget.setPointerCapture(e.pointerId); // keep getting moves when the pointer leaves the card
		} catch {
			// the pointer is already gone: the drag just ends at the card's edge
		}
		e.currentTarget.style.transition = 'none';
		const now = e.timeStamp;
		state.current = {
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			dx: 0,
			dy: 0,
			lastX: e.clientX,
			lastY: e.clientY,
			lastTime: now,
			vx: 0,
			vy: 0,
			dragging: false
		};
	}

	function onPointerMove(e: PointerEvent<HTMLDivElement>) {
		const s = state.current;
		if (!s || s.pointerId !== e.pointerId) return;
		const dt = Math.max(1, e.timeStamp - s.lastTime);
		s.vx = (e.clientX - s.lastX) / dt;
		s.vy = (e.clientY - s.lastY) / dt;
		s.lastX = e.clientX;
		s.lastY = e.clientY;
		s.lastTime = e.timeStamp;
		s.dx = e.clientX - s.startX;
		s.dy = e.clientY - s.startY;
		if (!s.dragging && Math.hypot(s.dx, s.dy) > TAP_SLOP) s.dragging = true;
		if (!s.dragging || !revealed) return; // the front only turns over; it doesn't move

		const direction = directionOf(s.dx, s.dy);
		const el = e.currentTarget;
		if (swipes[direction]) {
			el.style.transform = dragTransform(s.dx, s.dy);
			showOverlay(direction, progress(s.dx, s.dy, el.getBoundingClientRect()));
		} else {
			el.style.transform = dragTransform(s.dx * 0.25, s.dy * 0.25); // a direction that does nothing resists
			showOverlay(null, 0);
		}
	}

	function onPointerUp(e: PointerEvent<HTMLDivElement>) {
		const s = state.current;
		if (!s || s.pointerId !== e.pointerId) return;
		state.current = null;
		const el = e.currentTarget;

		if (!s.dragging) {
			if (!revealed) onReveal?.();
			return;
		}
		if (!revealed) return;
		const direction = directionOf(s.dx, s.dy);
		const velocity = direction === 'left' ? -s.vx : direction === 'right' ? s.vx : direction === 'up' ? -s.vy : s.vy;
		// A pause before letting go is not a flick.
		const recent = e.timeStamp - s.lastTime < 80;
		if (swipes[direction] && commits(s.dx, s.dy, recent ? velocity : 0, el.getBoundingClientRect())) {
			fling(direction, s.dx, s.dy);
		} else {
			springBack(el);
		}
	}

	function onPointerCancel(e: PointerEvent<HTMLDivElement>) {
		if (state.current?.pointerId !== e.pointerId) return;
		state.current = null;
		springBack(e.currentTarget);
	}

	return (
		<div className={`${enter} ${className}`}>
			<div
				ref={cardRef}
				role="group"
				aria-roledescription="flashcard"
				aria-label={label}
				className={drag}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onPointerCancel={onPointerCancel}
			>
				{DIRECTIONS.map((direction) => {
					const action = swipes[direction];
					if (!action) return null;
					return (
						<div
							key={direction}
							ref={(el) => {
								overlays.current[direction] = el;
							}}
							aria-hidden
							className={`${overlay} ${tones[action.tone].wash}`}
						>
							<span className={`${overlayLabel} ${tones[action.tone].label}`}>{action.label}</span>
						</div>
					);
				})}
				<div className={`${flip} ${revealed ? 'rotate-y-180' : ''}`}>
					<div className={face} inert={revealed}>
						{front}
					</div>
					<div className={`${face} rotate-y-180`} inert={!revealed}>
						{back}
					</div>
				</div>
			</div>
		</div>
	);
}
