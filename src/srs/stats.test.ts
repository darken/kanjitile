import { describe, expect, it } from 'vitest';
import { newCard } from './cards';
import { defaultSettings } from './settings';
import { computeStats, stageOf } from './stats';
import { dayNumber, dayStart, DAY, MINUTE } from './time';
import type { CardId, CardRecord, Rating, ReviewLog } from './types';

const NOON = new Date(2026, 0, 10, 12).getTime();
const settings = defaultSettings;
const today = dayNumber(NOON, settings.rolloverHour);
const startOf = (offset: number) => dayStart(today + offset, settings.rolloverHour);

const review = (id: CardId, interval: number, dueOffset: number): CardRecord => ({
	...newCard(id, 2.5),
	state: 'review',
	interval,
	due: startOf(dueOffset)
});
const entry = (time: number, rating: Rating = 'good', prevState: ReviewLog['prevState'] = 'review'): ReviewLog => ({
	cardId: '1:k',
	time,
	rating,
	prevState,
	interval: 1
});

describe('stageOf', () => {
	it('splits review cards into young and mature at 21 days', () => {
		expect(stageOf(undefined)).toBe('new');
		expect(stageOf({ ...newCard('1:k', 2.5), state: 'relearning' })).toBe('learning');
		expect(stageOf(review('1:k', 20, 0))).toBe('young');
		expect(stageOf(review('1:k', 21, 0))).toBe('mature');
	});
});

describe('computeStats', () => {
	it('counts stages over every studied card, and forecasts due cards', () => {
		const cards = new Map(
			[
				review('1:k', 5, -2), // overdue: counts today
				review('1:w', 30, 3),
				review('2:k', 5, 10), // beyond the forecast
				{ ...newCard('3:k', 2.5), state: 'learning' as const, due: NOON + 10 * MINUTE }
			].map((card) => [card.id, card])
		);
		const stats = computeStats(cards, [], 4, settings, NOON);
		expect(stats.total).toBe(8);
		expect(stats.stages).toEqual({ new: 4, learning: 1, young: 2, mature: 1 });
		expect(stats.kanjiStarted).toBe(3);
		expect(stats.forecast).toEqual([2, 0, 0, 1, 0, 0, 0]);
	});

	it('leaves out card kinds that are turned off', () => {
		const stats = computeStats(new Map(), [], 4, { ...settings, kinds: { kanji: true, words: false } }, NOON);
		expect(stats.total).toBe(4);
	});

	it('counts the streak up to today, or yesterday before the first answer today', () => {
		const log = [entry(NOON - 3 * DAY), entry(NOON - 2 * DAY), entry(NOON - DAY)];
		expect(computeStats(new Map(), log, 1, settings, NOON).streak).toBe(3);
		expect(computeStats(new Map(), [...log, entry(NOON)], 1, settings, NOON).streak).toBe(4);
		expect(computeStats(new Map(), log.slice(0, 2), 1, settings, NOON).streak).toBe(0);
	});

	it('measures retention on review answers from the last 30 days', () => {
		const log = [
			entry(NOON - 40 * DAY, 'again'), // too old
			entry(NOON - DAY, 'again'),
			entry(NOON - DAY, 'hard'),
			entry(NOON, 'good'),
			entry(NOON, 'easy'),
			entry(NOON, 'again', 'learning') // not a review
		];
		const stats = computeStats(new Map(), log, 1, settings, NOON);
		expect(stats.retention).toBe(0.75);
		expect(stats.answeredToday).toBe(3);
		expect(computeStats(new Map(), [], 1, settings, NOON).retention).toBeUndefined();
	});
});
