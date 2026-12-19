import type { ReactNode } from 'react';

const blob = 'pointer-events-none absolute rounded-full blur-[70px]';

/** Soft neutral shapes behind the glass tiles, so their blur has something to show. */
export function GlassBackdrop({ children }: { children: ReactNode }) {
	return (
		<div className="relative isolate min-h-dvh overflow-clip bg-glass-backdrop transition-colors duration-300 dark:bg-glass-backdrop-dark">
			<div className={`${blob} -top-36 -left-24 size-[420px] bg-glass-blob dark:bg-glass-blob-dark`} />
			<div
				className={`${blob} top-[45%] -right-30 size-[380px] bg-glass-blob-soft dark:bg-glass-blob-soft-dark`}
			/>
			<div className={`${blob} top-44 left-[38%] size-80 bg-glass-blob-light dark:bg-glass-blob-light-dark`} />
			<div className={`${blob} -bottom-30 left-[10%] size-[360px] bg-glass-blob dark:bg-glass-blob-dark`} />
			<div className="relative">{children}</div>
		</div>
	);
}
