export type KanjiItem = {
	id: number;
	kanji: string;
	/** First kanji of a lesson: drawn as a large 2×2 tile. */
	lessonStart?: boolean;
};
