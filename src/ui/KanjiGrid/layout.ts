import type { CSSProperties } from 'react';
import type { KanjiItem } from './types';

/** Smallest tile width, in px: as many columns fit as allow at least this. */
export const MIN_TILE_SIZE = 76;
/** Space between tiles, in px. */
export const GAP = 14;

export type Placement = {
	row: number;
	col: number;
	/** 1 for a normal tile, 2 for a lesson-start tile (2×2). */
	span: number;
};

export type GridLayout = {
	columns: number;
	/** Tile width and row height, in px. */
	size: number;
	/** Distance from one row's top to the next row's top. */
	pitch: number;
	rows: number;
	/** Where each item goes, by item index. */
	placements: Placement[];
	/** Inline grid position for each item, by item index. Built once so tiles keep stable props. */
	styles: CSSProperties[];
	/** Item index in each cell, row by row (`row * columns + col`); -1 where empty. */
	cells: Int32Array;
	/** Indices of the items whose top row is each row. */
	byRow: number[][];
};

/**
 * Place every item on the grid, the way CSS `grid-auto-flow: dense` would: each item takes the
 * first free spot from the start, so normal tiles fill the holes that 2×2 tiles leave.
 * Doing it in JS gives every tile's position up front, so only visible rows need rendering.
 */
export function computeLayout(items: readonly KanjiItem[], width: number): GridLayout {
	const columns = Math.max(1, Math.floor((width + GAP) / (MIN_TILE_SIZE + GAP)));
	const size = (width - GAP * (columns - 1)) / columns;

	const cells: number[] = [];
	const free = (r: number, c: number) => (cells[r * columns + c] ?? -1) === -1;
	const take = (r: number, c: number, index: number) => {
		while (cells.length <= r * columns + c) cells.push(-1);
		cells[r * columns + c] = index;
	};

	const placements: Placement[] = [];
	// Occupied cells are never freed, so the first free spot for each tile size only moves forward.
	let nextSmall = 0;
	let nextBig = 0;
	let rows = 0;

	items.forEach((item, index) => {
		const span = item.lessonStart && columns >= 2 ? 2 : 1;
		let row: number;
		let col: number;
		if (span === 1) {
			while (!free(Math.floor(nextSmall / columns), nextSmall % columns)) nextSmall++;
			row = Math.floor(nextSmall / columns);
			col = nextSmall % columns;
		} else {
			for (;;) {
				const r = Math.floor(nextBig / columns);
				const c = nextBig % columns;
				if (c + 1 < columns && free(r, c) && free(r, c + 1) && free(r + 1, c) && free(r + 1, c + 1)) {
					row = r;
					col = c;
					break;
				}
				nextBig++;
			}
		}
		for (let dr = 0; dr < span; dr++) for (let dc = 0; dc < span; dc++) take(row + dr, col + dc, index);
		placements.push({ row, col, span });
		rows = Math.max(rows, row + span);
	});

	const byRow: number[][] = Array.from({ length: rows }, () => []);
	placements.forEach((p, index) => byRow[p.row].push(index));

	const grid = new Int32Array(rows * columns).fill(-1);
	for (let i = 0; i < grid.length && i < cells.length; i++) grid[i] = cells[i];

	return {
		columns,
		size,
		pitch: size + GAP,
		rows,
		placements,
		styles: placements.map((p) => ({
			gridRow: `${p.row + 1} / span ${p.span}`,
			gridColumn: `${p.col + 1} / span ${p.span}`
		})),
		cells: grid,
		byRow
	};
}

/** The first row whose bottom edge is below `offset` px from the grid's top. */
export function rowAt(layout: GridLayout, offset: number): number {
	if (offset <= 0) return 0;
	const row = Math.floor((offset - layout.size) / layout.pitch) + 1;
	return Math.min(Math.max(row, 0), Math.max(layout.rows - 1, 0));
}

/** The item in `row` furthest left, or -1 if the row is empty. */
export function firstItemInRow(layout: GridLayout, row: number): number {
	for (let c = 0; c < layout.columns; c++) {
		const index = layout.cells[row * layout.columns + c];
		if (index !== -1) return index;
	}
	return -1;
}

/** The item index that the arrow key moves to from `index`, or `index` if there is nowhere to go. */
export function neighbor(layout: GridLayout, items: number, index: number, key: string): number {
	const p = layout.placements[index];
	switch (key) {
		case 'ArrowLeft':
			return Math.max(index - 1, 0);
		case 'ArrowRight':
			return Math.min(index + 1, items - 1);
		case 'Home':
			return 0;
		case 'End':
			return items - 1;
		case 'ArrowUp':
		case 'ArrowDown': {
			// Step out of the current tile (2 rows for a big one) and take what is in the same column.
			const down = key === 'ArrowDown';
			for (let r = down ? p.row + p.span : p.row - 1; r >= 0 && r < layout.rows; r += down ? 1 : -1) {
				const target = layout.cells[r * layout.columns + p.col];
				if (target !== -1 && target !== index) return target;
			}
			// Nothing below in this column (a short last row): go to the last item.
			return down ? items - 1 : index;
		}
		default:
			return index;
	}
}
