import type { CardId, CardKind, CardRecord } from './types';

export function cardId(kanjiId: number, kind: CardKind): CardId {
	return `${kanjiId}:${kind === 'kanji' ? 'k' : 'w'}`;
}

export function parseCardId(id: CardId): { kanjiId: number; kind: CardKind } {
	const [kanjiId, kind] = id.split(':');
	return { kanjiId: Number(kanjiId), kind: kind === 'k' ? 'kanji' : 'words' };
}

export function isCardId(value: unknown): value is CardId {
	return typeof value === 'string' && /^[1-9]\d*:[kw]$/.test(value);
}

/** The other card of the same kanji. */
export function siblingOf(id: CardId): CardId {
	const { kanjiId, kind } = parseCardId(id);
	return cardId(kanjiId, kind === 'kanji' ? 'words' : 'kanji');
}

/** A card that has never been answered. Cards without a stored record are this. */
export function newCard(id: CardId, startingEase: number): CardRecord {
	return { id, state: 'new', due: 0, interval: 0, ease: startingEase, step: 0, reps: 0, lapses: 0, lastReview: 0 };
}
