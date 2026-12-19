export type KanjiEntry = {
	id: number;
	keyword: string;
	components: string;
	on_reading: string;
	kun_reading: string;
	kanji: string;
	words: [word: string, reading: string, meaning: string][];
};
