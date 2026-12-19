import type { PointerEvent } from 'react';

/* Tilt is written straight to the element, so pointer moves never re-render. */

const reduceMotion =
	typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

export function tilt(e: PointerEvent<HTMLButtonElement>) {
	const el = e.currentTarget;
	const r = el.getBoundingClientRect();
	const x = (e.clientX - r.left) / r.width;
	const y = (e.clientY - r.top) / r.height;
	el.style.setProperty('--x', `${x * 100}%`);
	el.style.setProperty('--y', `${y * 100}%`);
	if (reduceMotion?.matches) return;
	const angle = el.dataset.big ? 6 : 14;
	const scale = el.dataset.pressed ? 0.95 : 1.03;
	el.style.transform = `perspective(700px) rotateX(${(0.5 - y) * angle}deg) rotateY(${(x - 0.5) * angle}deg) scale(${scale})`;
}

export function press(e: PointerEvent<HTMLButtonElement>) {
	e.currentTarget.dataset.pressed = 'true';
	tilt(e);
}

export function release(e: PointerEvent<HTMLButtonElement>) {
	delete e.currentTarget.dataset.pressed;
	e.currentTarget.style.transform = '';
}
