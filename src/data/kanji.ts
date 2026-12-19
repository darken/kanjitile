import type { KanjiItem } from '@kanjitile/ui';
import { queryOptions } from '@tanstack/react-query';
import kanjiIndex from 'virtual:kanji-index';
import type { KanjiEntry } from '../types';

// What the grid needs: id and character only, built from kanji.json at build time (see vite.config.ts).
export const kanjiList: KanjiItem[] = kanjiIndex.map((kanji, i) => ({ id: i + 1, kanji }));

let allKanji: Promise<KanjiEntry[]> | undefined;

/**
 * The full entries (readings, components, example words). kanji.json is about 780 KB, so it is
 * its own chunk, downloaded the first time this is called and cached after that.
 *
 * Example words are [word, reading, meaning]: picked from Jiten's frequency list, with meanings from JMdict.
 * A word's common readings, and their meanings, are joined with ・ in the same order (月: つき・がつ, Moon・month).
 */
export function loadAllKanji(): Promise<KanjiEntry[]> {
	allKanji ??= import('./kanji.json').then((module) => module.default as KanjiEntry[]);
	return allKanji;
}

/** Ids run from 1 with no gaps, so an id is its position plus one. */
export async function getKanji(id: number): Promise<KanjiEntry | undefined> {
	return (await loadAllKanji())[id - 1];
}

/** React Query options for one kanji's full entry. The data never changes while the app runs. */
export function kanjiQuery(id: number) {
	return queryOptions({
		queryKey: ['kanji', id],
		queryFn: async () => {
			const entry = await getKanji(id);
			if (!entry) throw new Error(`There is no kanji number ${id}.`);
			return entry;
		},
		staleTime: Infinity
	});
}

/** React Query options for every full entry, for pages that show many kanji (such as flashcards). */
export function allKanjiQuery() {
	return queryOptions({ queryKey: ['kanji', 'all'], queryFn: loadAllKanji, staleTime: Infinity });
}
