import { describe, expect, it } from 'vitest';
import { newCard } from './cards';
import { buildQueue, countToday, nextCard, orderAll, type QueueInput } from './queue';
import { defaultSettings } from './settings';
import { dayNumber, dayStart, MINUTE } from './time';
import type { CardId, CardRecord, ReviewLog } from './types';

const NOON = new Date(2026, 0, 10, 12).getTime();
const settings = { ...defaultSettings, newPerDay: 3 };
const today = dayNumber(NOON, settings.rolloverHour);
const startOf = (offset: number) => dayStart(today + offset, settings.rolloverHour);

function review(id: CardId, dueOffset: number, lastReview = startOf(-1)): CardRecord {
	return { ...newCard(id, 2.5), state: 'review', interval: 5, due: startOf(dueOffset), lastReview, reps: 2 };
}

function learning(id: CardId, due: number): CardRecord {
	return { ...newCard(id, 2.5), state: 'learning', step: 1, due, lastReview: NOON - 5 * MINUTE, reps: 1 };
}

function input(cards: CardRecord[], overrides: Partial<QueueInput> = {}): QueueInput {
	return {
		cards: new Map(cards.map((card) => [card.id, card])),
		kanjiCount: 6,
		settings,
		now: NOON,
		today: { newKanji: 0, reviews: 0 },
		...overrides
	};
}

describe('buildQueue', () => {
	it('shows each new kanji card then its words card, in lesson order, up to the daily limit', () => {
		expect(buildQueue(input([])).new).toEqual(['1:k', '1:w', '2:k', '2:w', '3:k', '3:w']);
	});

	it('takes kanji already started today off the limit', () => {
		expect(buildQueue(input([], { today: { newKanji: 2, reviews: 0 } })).new).toEqual(['1:k', '1:w']);
	});

	it("brings in a started kanji's words card at its place, outside the limit", () => {
		const queue = buildQueue(input([review('1:k', 3), review('3:k', 3)]));
		expect(queue.new).toEqual(['1:w', '2:k', '2:w', '3:w', '4:k', '4:w', '5:k', '5:w']);
	});

	it('shows the words card right after its kanji card is answered today', () => {
		const queue = buildQueue(input([learning('1:k', NOON + MINUTE)], { today: { newKanji: 1, reviews: 0 } }));
		expect(nextCard(queue, NOON)).toEqual({ type: 'card', id: '1:w' });
		expect(queue.new).toEqual(['1:w', '2:k', '2:w', '3:k', '3:w']);
	});

	it('shows only one of two sibling reviews due the same day', () => {
		const queue = buildQueue(input([review('1:k', -1), review('1:w', 0), review('2:k', 0)]));
		expect(queue.review.map((card) => card.id)).toEqual(['1:k', '2:k']);
	});

	it('keeps reviews within the daily limit', () => {
		const cards = [review('1:k', 0), review('2:k', 0), review('3:k', 0)];
		const queue = buildQueue(input(cards, { today: { newKanji: 0, reviews: 199 } }));
		expect(queue.review).toHaveLength(1);
	});

	it('leaves out reviews due tomorrow and learning cards due after today', () => {
		const queue = buildQueue(input([review('1:k', 1), learning('2:k', startOf(1) + MINUTE)]));
		expect(queue.review).toEqual([]);
		expect(queue.learning).toEqual([]);
	});

	it('skips card kinds that are turned off, and limits the remaining kind', () => {
		const wordsOnly = { ...settings, kinds: { kanji: false, words: true } };
		const queue = buildQueue(input([review('1:k', 0)], { settings: wordsOnly }));
		expect(queue.review).toEqual([]);
		expect(queue.new).toEqual(['1:w', '2:w', '3:w']);
	});
});

describe('nextCard', () => {
	it('shows due learning cards first, then reviews, then new cards', () => {
		const queue = buildQueue(input([learning('5:k', NOON - MINUTE), review('6:k', 0)]));
		expect(nextCard(queue, NOON)).toEqual({ type: 'card', id: '5:k' });
		const later = buildQueue(input([learning('5:k', NOON + 5 * MINUTE), review('6:k', 0)]));
		expect(nextCard(later, NOON)).toEqual({ type: 'card', id: '6:k' });
	});

	it('shows a learning card early when nothing else is left, or waits for it', () => {
		const empty = { ...settings, newPerDay: 0, kinds: { kanji: true, words: false } };
		const soon = buildQueue(input([learning('1:k', NOON + 15 * MINUTE)], { settings: empty }));
		expect(nextCard(soon, NOON)).toEqual({ type: 'card', id: '1:k' });
		const late = buildQueue(input([learning('1:k', NOON + 60 * MINUTE)], { settings: empty }));
		expect(nextCard(late, NOON)).toEqual({ type: 'wait', until: NOON + 60 * MINUTE });
		expect(nextCard(buildQueue(input([], { settings: empty })), NOON)).toEqual({ type: 'done' });
	});
});

describe('orderAll', () => {
	it('lists every card once: today first, then by due date, then unseen in lesson order', () => {
		const data = input([review('1:k', 5), review('2:k', 0), review('3:k', 2)], { settings: { ...settings, newPerDay: 1 } });
		const order = orderAll(buildQueue(data), data);
		expect(order).toHaveLength(12);
		expect(new Set(order).size).toBe(12);
		expect(order).toEqual(['2:k', '1:w', '2:w', '3:w', '4:k', '4:w', '3:k', '1:k', '5:k', '5:w', '6:k', '6:w']);
	});
});

describe('countToday', () => {
	it('counts new kanji cards and reviews answered since the day started', () => {
		const entry = (cardId: CardId, time: number, prevState: ReviewLog['prevState']): ReviewLog => ({
			cardId,
			time,
			rating: 'good',
			prevState,
			interval: 1
		});
		const log = [
			entry('1:k', startOf(0) - MINUTE, 'new'), // yesterday
			entry('2:k', NOON - 3 * MINUTE, 'new'),
			entry('1:w', NOON - 2 * MINUTE, 'new'), // a second card: not a new kanji
			entry('2:k', NOON - MINUTE, 'learning'),
			entry('3:k', NOON, 'review')
		];
		expect(countToday(log, NOON, settings)).toEqual({ newKanji: 1, reviews: 1 });
	});
});
