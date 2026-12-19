import type { ReactNode } from 'react';

// Each blob is a soft radial gradient, not a circle with `blur()`: Safari on iPad draws large
// blur filters in tiles and leaves hard-edged boxes in the backdrop. The gradient spreads 140px
// past the blob's box (about two blur radii of the old 70px blur), half-strength at its edge.
const blob = 'pointer-events-none absolute';
const glow = [
	'absolute -inset-[140px] rounded-full',
	'bg-[radial-gradient(closest-side,var(--blob)_15%,color-mix(in_srgb,var(--blob)_50%,transparent)_60%,transparent)]'
].join(' ');

function Blob({ className, color }: { className: string; color: string }) {
	return (
		<div className={`${blob} ${className}`}>
			<div className={`${glow} ${color}`} />
		</div>
	);
}

/** Soft neutral shapes behind the glass tiles, so their blur has something to show. */
export function GlassBackdrop({ children }: { children: ReactNode }) {
	return (
		<div className="relative isolate min-h-dvh overflow-clip bg-glass-backdrop transition-colors duration-300 dark:bg-glass-backdrop-dark">
			<Blob
				className="-top-36 -left-24 size-[420px]"
				color="[--blob:var(--color-glass-blob)] dark:[--blob:var(--color-glass-blob-dark)]"
			/>
			<Blob
				className="top-[45%] -right-30 size-[380px]"
				color="[--blob:var(--color-glass-blob-soft)] dark:[--blob:var(--color-glass-blob-soft-dark)]"
			/>
			<Blob
				className="top-44 left-[38%] size-80"
				color="[--blob:var(--color-glass-blob-light)] dark:[--blob:var(--color-glass-blob-light-dark)]"
			/>
			<Blob
				className="-bottom-30 left-[10%] size-[360px]"
				color="[--blob:var(--color-glass-blob)] dark:[--blob:var(--color-glass-blob-dark)]"
			/>
			<div className="relative">{children}</div>
		</div>
	);
}
