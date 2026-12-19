import { cardId, parseCardId } from './cards';
import { dayNumber, dayStart, MINUTE } from './time';
import type { CardId, CardKind, CardRecord, ReviewLog, SrsSettings } from './types';

// Which cards to study today, and in what order. Recomputed after every answer: it's cheap.
//
// Order: learning cards as they come due, then review cards due today, then new cards.
// New cards follow the lesson order: a kanji's kanji card, then its words card, then the next
// kanji. The daily limit counts kanji: a kanji's first card is limited, its words card comes
// right after it and isn't counted. Two reviews of one kanji are never both shown on one day
// (Anki's "bury siblings"), and a review waits if its kanji's other card is on its learning steps.

export type QueueInput = {
	/** Every card answered at least once. Cards not here are new. */
	cards: ReadonlyMap<CardId, CardRecord>;
	/** Kanji ids run 1..kanjiCount. */
	kanjiCount: number;
	settings: SrsSettings;
	now: number;
	/** Answers given so far today: see `countToday`. */
	today: TodayCounts;
};

export type TodayCounts = {
	/** Kanji started today (their first card answered for the first time). */
	newKanji: number;
	/** Review cards answered today. */
	reviews: number;
};

export type DailyQueue = {
	/** Learning and relearning cards due before the day ends, soonest first. Some may not be due yet. */
	learning: CardRecord[];
	/** Review cards due today, within the daily limit. */
	review: CardRecord[];
	/** New cards for today, within the daily limit. */
	new: CardId[];
};

export type NextCard = { type: 'card'; id: CardId } | { type: 'wait'; until: number } | { type: 'done' };

/** Learning cards due within this long are shown early when nothing else is left, as in Anki. */
export const LEARN_AHEAD = 20 * MINUTE;

const KINDS: CardKind[] = ['kanji', 'words'];

/** Lesson order: by kanji, the kanji card before the words card. */
export function compareCardIds(a: CardId, b: CardId): number {
	const pa = parseCardId(a);
	const pb = parseCardId(b);
	return pa.kanjiId - pb.kanjiId || KINDS.indexOf(pa.kind) - KINDS.indexOf(pb.kind);
}

function enabledKinds(settings: SrsSettings): CardKind[] {
	return KINDS.filter((kind) => settings.kinds[kind]);
}

/** The kind whose new cards count toward the daily limit: the kanji card, unless it's turned off. */
function leadingKind(settings: SrsSettings): CardKind | undefined {
	return enabledKinds(settings)[0];
}

/** How many new kanji and reviews were done today, from the answer log (oldest first). */
export function countToday(log: readonly ReviewLog[], now: number, settings: SrsSettings): TodayCounts {
	const start = dayStart(dayNumber(now, settings.rolloverHour), settings.rolloverHour);
	const leading = leadingKind(settings);
	const counts = { newKanji: 0, reviews: 0 };
	for (let i = log.length - 1; i >= 0 && log[i].time >= start; i--) {
		const entry = log[i];
		if (entry.prevState === 'review') counts.reviews++;
		else if (entry.prevState === 'new' && parseCardId(entry.cardId).kind === leading) counts.newKanji++;
	}
	return counts;
}

export function buildQueue({ cards, kanjiCount, settings, now, today }: QueueInput): DailyQueue {
	const day = dayNumber(now, settings.rolloverHour);
	const dayEnd = dayStart(day + 1, settings.rolloverHour);
	const dayBegin = dayStart(day, settings.rolloverHour);
	const kinds = enabledKinds(settings);
	const leading = leadingKind(settings);
	const enabled = (id: CardId) => kinds.includes(parseCardId(id).kind);

	const learning: CardRecord[] = [];
	const due: CardRecord[] = [];
	for (const card of cards.values()) {
		if (!enabled(card.id)) continue;
		if (card.state === 'learning' || card.state === 'relearning') {
			if (card.due < dayEnd) learning.push(card);
		} else if (card.state === 'review' && card.due < dayEnd) due.push(card);
	}
	learning.sort((a, b) => a.due - b.due || compareCardIds(a.id, b.id));
	due.sort((a, b) => a.due - b.due || compareCardIds(a.id, b.id));

	// Kanji with a card answered today or already queued today: their other card waits until tomorrow.
	const taken = new Set<number>();
	for (const card of cards.values()) if (card.lastReview >= dayBegin) taken.add(parseCardId(card.id).kanjiId);
	for (const card of learning) taken.add(parseCardId(card.id).kanjiId);

	const review: CardRecord[] = [];
	const reviewLimit = Math.max(0, settings.maxReviewsPerDay - today.reviews);
	for (const card of due) {
		if (review.length >= reviewLimit) break;
		const kanjiId = parseCardId(card.id).kanjiId;
		if (taken.has(kanjiId)) continue;
		taken.add(kanjiId);
		review.push(card);
	}

	// New cards in lesson order: each new kanji card (up to the limit), then its words card.
	// A words card whose kanji card was answered earlier comes in at its kanji's place, outside the limit.
	const fresh: CardId[] = [];
	let newLimit = Math.max(0, settings.newPerDay - today.newKanji);
	for (let kanjiId = 1; kanjiId <= kanjiCount; kanjiId++) {
		for (const kind of kinds) {
			const id = cardId(kanjiId, kind);
			if (cards.has(id)) continue;
			if (kind !== leading) {
				fresh.push(id); // its leading card was answered, or was just queued above
				continue;
			}
			if (newLimit === 0) break; // the kanji isn't started: its words card waits too
			fresh.push(id);
			newLimit--;
		}
	}
	return { learning, review, new: fresh };
}

/** The card to show now: a learning card that's due, then reviews, then new cards, then learning cards due soon. */
export function nextCard(queue: DailyQueue, now: number): NextCard {
	const first = queue.learning[0];
	if (first && first.due <= now) return { type: 'card', id: first.id };
	if (queue.review.length) return { type: 'card', id: queue.review[0].id };
	if (queue.new.length) return { type: 'card', id: queue.new[0] };
	if (first && first.due <= now + LEARN_AHEAD) return { type: 'card', id: first.id };
	if (first) return { type: 'wait', until: first.due };
	return { type: 'done' };
}

/**
 * Every studied card in the order it will come up: today's queue, then cards already seen by due date,
 * then cards not seen yet in lesson order (each kanji card, then its words card).
 */
export function orderAll(queue: DailyQueue, { cards, kanjiCount, settings }: QueueInput): CardId[] {
	const kinds = enabledKinds(settings);
	const today = [...queue.learning.map((card) => card.id), ...queue.review.map((card) => card.id), ...queue.new];
	const listed = new Set(today);

	const upcoming = [...cards.values()]
		.filter((card) => !listed.has(card.id) && kinds.includes(parseCardId(card.id).kind))
		.sort((a, b) => a.due - b.due || compareCardIds(a.id, b.id))
		.map((card) => card.id);

	const unseen: CardId[] = [];
	for (let kanjiId = 1; kanjiId <= kanjiCount; kanjiId++) {
		for (const kind of kinds) {
			const id = cardId(kanjiId, kind);
			if (!cards.has(id) && !listed.has(id)) unseen.push(id);
		}
	}
	return [...today, ...upcoming, ...unseen];
}
