export type KanjiItem = {
	/** Unique within a grid. Also the number in the tile's corner, unless `label` is set. */
	id: number;
	kanji: string;
	/** First kanji of a lesson: drawn as a large 2×2 tile. */
	lessonStart?: boolean;
	/** The number (or short text) in the corner, when it isn't the id: for example two tiles for one kanji. */
	label?: string | number;
	/** A short mark in the other corner, such as 語 or ★. */
	badge?: string;
	/** Draw the badge in full ink rather than muted. */
	badgeStrong?: boolean;
	/** A CSS color for a small dot at the bottom of the tile, to show a state. Name the state in `description`. */
	dot?: string;
	/** Extra words for screen readers, after the number and kanji: what the badge and dot mean. */
	description?: string;
};
