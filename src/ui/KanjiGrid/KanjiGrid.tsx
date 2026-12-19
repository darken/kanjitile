import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { KanjiTile } from './KanjiTile';
import { computeLayout, firstItemInRow, GAP, neighbor, rowAt, type GridLayout } from './layout';
import type { KanjiItem } from './types';

export type KanjiGridProps<T extends KanjiItem> = {
	items: T[];
	/** Called with the item you passed in, so extra fields on your items come back typed. */
	onSelect?: (item: T) => void;
	/** On first render, scroll the page so this item's row is at the top. Later changes are ignored. */
	initialItemId?: number;
	/**
	 * Called with the first item at the top of the window when scrolling stops.
	 * Store its id and pass it back as `initialItemId` to return to the same place.
	 * Unlike a pixel offset, this still works when the window width changes the number of columns.
	 */
	onTopItemChange?: (item: T) => void;
	/** Accessible name for the grid. */
	label?: string;
};

type Range = { start: number; end: number };

const NAV_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

/** Rows to render: the visible ones plus a screen's worth above and below. Returns `prev` while that still covers the view. */
function nextRange(prev: Range, layout: GridLayout, grid: HTMLElement, force = false): Range {
	const top = grid.getBoundingClientRect().top;
	const lastRow = layout.rows - 1;
	const first = rowAt(layout, -top);
	const last = Math.min(lastRow, Math.max(0, Math.floor((window.innerHeight - top) / layout.pitch)));
	const overscan = Math.ceil(window.innerHeight / layout.pitch);
	const margin = Math.floor(overscan / 2);
	const covered =
		prev.end <= lastRow &&
		first >= prev.start &&
		last <= prev.end &&
		(prev.start === 0 || first - prev.start >= margin) &&
		(prev.end === lastRow || prev.end - last >= margin);
	if (covered && !force) return prev;
	return { start: Math.max(0, first - overscan), end: Math.min(lastRow, last + overscan) };
}

/** Scroll the window so the item's row is at the top. The first item scrolls to the very top, so content above the grid shows. */
function scrollToIndex(layout: GridLayout, grid: HTMLElement, index: number) {
	const top = index === 0 ? 0 : grid.getBoundingClientRect().top + window.scrollY + layout.placements[index].row * layout.pitch;
	window.scrollTo({ top, behavior: 'instant' });
}

/** Scroll just enough to bring the item fully into view. */
function revealIndex(layout: GridLayout, grid: HTMLElement, index: number) {
	if (index === 0) {
		window.scrollTo({ top: 0, behavior: 'instant' }); // show whatever sits above the grid too
		return;
	}
	const p = layout.placements[index];
	const top = grid.getBoundingClientRect().top + p.row * layout.pitch;
	const bottom = top + p.span * layout.pitch - GAP;
	if (top < GAP) window.scrollBy({ top: top - GAP, behavior: 'instant' });
	else if (bottom > window.innerHeight - GAP) window.scrollBy({ top: bottom - window.innerHeight + GAP, behavior: 'instant' });
}

/**
 * The grid of kanji tiles. Place it inside <GlassBackdrop> so the glass has something to blur.
 *
 * Only the rows near the window are in the DOM (plus the focused tile), so a few thousand items
 * mount quickly. One consequence: the browser's find-in-page only sees kanji near the screen.
 * Scroll tracking assumes the window scrolls, not an inner scroll container.
 *
 * Keyboard: Tab enters the grid once, at the tile on screen; arrow keys, Home and End move between tiles.
 */
export function KanjiGrid<T extends KanjiItem>({
	items,
	onSelect,
	initialItemId,
	onTopItemChange,
	label = 'Kanji'
}: KanjiGridProps<T>) {
	const gridRef = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(0);
	const [range, setRange] = useState<Range>({ start: 0, end: -1 });
	// The tile that holds the grid's single Tab stop.
	const [active, setActive] = useState(() => Math.max(0, items.findIndex((item) => item.id === initialItemId)));
	// The item kept at the top of the window when the layout changes: first initialItemId, then wherever scrolling stops.
	const anchorId = useRef(initialItemId);
	const focusPending = useRef(false);
	// The width the anchor was last put back for: only a new width moves the window.
	const anchoredWidth = useRef(0);

	const layout = useMemo(() => (width > 0 && items.length > 0 ? computeLayout(items, width) : null), [items, width]);
	const indexById = useMemo(() => new Map(items.map((item, index) => [item.id, index])), [items]);
	const activeIndex = Math.min(active, items.length - 1);

	// Measure the width before the first paint, and again whenever it changes.
	useLayoutEffect(() => {
		const grid = gridRef.current;
		if (!grid) return;
		setWidth(grid.getBoundingClientRect().width);
		const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		observer.observe(grid);
		return () => observer.disconnect();
	}, []);

	// First render, or the width changed the columns: put the anchor item back at the top, before
	// paint, so the page never shows the wrong place first. When only the items change (a filter),
	// leave the window where it is: jumping to an item the reader last saw elsewhere is disorienting.
	useLayoutEffect(() => {
		const grid = gridRef.current;
		if (!layout || !grid) return;
		if (width !== anchoredWidth.current) {
			anchoredWidth.current = width;
			const anchor = anchorId.current == null ? undefined : indexById.get(anchorId.current);
			if (anchor != null) scrollToIndex(layout, grid, anchor);
		}
		setRange((prev) => nextRange(prev, layout, grid, true));
	}, [layout, indexById, width]);

	useEffect(() => {
		const grid = gridRef.current;
		if (!layout || !grid) return;
		let frame = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;

		const updateRange = () => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				setRange((prev) => nextRange(prev, layout, grid));
			});
		};

		// Once scrolling settles: note the top item, report it, and move the Tab stop to it.
		const settle = () => {
			grid.style.pointerEvents = '';
			const row = rowAt(layout, -grid.getBoundingClientRect().top);
			let index = firstItemInRow(layout, row);
			if (index === -1) return;
			// If the anchor is still in the top row, keep it rather than moving to the row's first
			// item: otherwise each resize would drift the saved position backwards.
			const anchor = anchorId.current == null ? undefined : indexById.get(anchorId.current);
			if (anchor != null) {
				const p = layout.placements[anchor];
				if (p.row <= row && row < p.row + p.span) index = anchor;
			}
			anchorId.current = items[index].id;
			onTopItemChange?.(items[index]);
			// Tab into the grid where the user is looking, not back at the first kanji.
			if (!grid.contains(document.activeElement)) setActive(index);
		};

		const onScroll = () => {
			// No hover effects while scrolling: tiles sliding under a still pointer would light up.
			grid.style.pointerEvents = 'none';
			updateRange();
			clearTimeout(timer);
			timer = setTimeout(settle, 150);
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', updateRange);
		return () => {
			cancelAnimationFrame(frame);
			clearTimeout(timer);
			grid.style.pointerEvents = '';
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', updateRange);
		};
	}, [layout, items, indexById, onTopItemChange]);

	// Move focus after a key press, once the target tile is rendered.
	useEffect(() => {
		if (!focusPending.current) return;
		focusPending.current = false;
		gridRef.current
			?.querySelector<HTMLElement>(`[data-id="${items[activeIndex]?.id}"]`)
			?.focus({ preventScroll: true });
	}, [activeIndex, items]);

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		const grid = gridRef.current;
		if (!layout || !grid || !NAV_KEYS.has(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
		e.preventDefault();
		const next = neighbor(layout, items.length, activeIndex, e.key);
		if (next === activeIndex) return;
		revealIndex(layout, grid, next);
		focusPending.current = true;
		setActive(next);
	};

	const onTileFocus = (item: T) => {
		const index = indexById.get(item.id);
		if (index != null) setActive(index);
	};

	const rendered: number[] = [];
	if (layout) {
		// Start one row early so a 2×2 tile that begins just above the range still shows.
		const end = Math.min(range.end, layout.rows - 1);
		for (let r = Math.max(0, range.start - 1); r <= end; r++) rendered.push(...layout.byRow[r]);
		// Keep the focused tile mounted even when it scrolls away, so focus isn't lost.
		if (activeIndex >= 0 && !rendered.includes(activeIndex)) rendered.push(activeIndex);
	}

	return (
		<div
			ref={gridRef}
			role="group"
			aria-label={label}
			onKeyDown={onKeyDown}
			className="grid"
			style={
				layout
					? {
							gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
							gridTemplateRows: `repeat(${layout.rows}, ${layout.size}px)`,
							gap: GAP
						}
					: undefined
			}
		>
			{layout &&
				rendered.map((index) => (
					<KanjiTile
						key={items[index].id}
						item={items[index]}
						onSelect={onSelect}
						style={layout.styles[index]}
						tabIndex={index === activeIndex ? 0 : -1}
						onFocus={onTileFocus}
					/>
				))}
		</div>
	);
}
