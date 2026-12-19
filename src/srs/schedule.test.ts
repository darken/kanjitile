import { describe, expect, it } from 'vitest';
import { newCard } from './cards';
import { schedule } from './schedule';
import { defaultSettings } from './settings';
import { dayNumber, dayStart, MINUTE } from './time';
import type { CardRecord } from './types';

// Dates are built in local time, so the tests pass in any time zone.
const NOON = new Date(2026, 0, 10, 12).getTime();
const settings = defaultSettings;
const today = dayNumber(NOON, settings.rolloverHour);
const dueIn = (days: number) => dayStart(today + days, settings.rolloverHour);

function reviewCard(interval: number, ease = 2.5, dueDaysAgo = 0): CardRecord {
	return { ...newCard('1:k', 2.5), state: 'review', interval, ease, due: dueIn(-dueDaysAgo), reps: 3 };
}

describe('time', () => {
	it('counts hours before the rollover toward the day before', () => {
		const twoAm = new Date(2026, 0, 11, 2).getTime();
		const fiveAm = new Date(2026, 0, 11, 5).getTime();
		expect(dayNumber(twoAm, 4)).toBe(today);
		expect(dayNumber(fiveAm, 4)).toBe(today + 1);
		expect(dayStart(today + 1, 4)).toBe(new Date(2026, 0, 11, 4).getTime());
	});
});

describe('learning', () => {
	const card = newCard('1:k', 2.5);

	it('walks the learning steps on Good, then graduates', () => {
		const first = schedule(card, 'good', NOON, settings);
		expect(first).toMatchObject({ state: 'learning', step: 1, due: NOON + 10 * MINUTE, reps: 1 });
		const second = schedule(first, 'good', NOON + 10 * MINUTE, settings);
		expect(second).toMatchObject({ state: 'review', interval: 1, due: dueIn(1), reps: 2 });
	});

	it('restarts on Again', () => {
		const first = schedule(card, 'good', NOON, settings);
		expect(schedule(first, 'again', NOON, settings)).toMatchObject({ state: 'learning', step: 0, due: NOON + MINUTE });
	});

	it('waits halfway to the next step on Hard at the first step, and repeats the step later', () => {
		expect(schedule(card, 'hard', NOON, settings).due).toBe(NOON + 5.5 * MINUTE);
		const second = schedule(card, 'good', NOON, settings);
		expect(schedule(second, 'hard', NOON, settings)).toMatchObject({ step: 1, due: NOON + 10 * MINUTE });
	});

	it('graduates at once on Easy, with the easy interval', () => {
		expect(schedule(card, 'easy', NOON, settings)).toMatchObject({ state: 'review', interval: 4, due: dueIn(4) });
	});

	it('graduates on any answer but Easy when there are no steps', () => {
		const noSteps = { ...settings, learningSteps: [] };
		expect(schedule(card, 'again', NOON, noSteps)).toMatchObject({ state: 'review', interval: 1 });
	});

	it('gives a new card the starting ease', () => {
		expect(schedule(card, 'good', NOON, { ...settings, startingEase: 2 }).ease).toBe(2);
	});
});

describe('review', () => {
	it('multiplies the interval by the ease on Good', () => {
		expect(schedule(reviewCard(10), 'good', NOON, settings)).toMatchObject({ interval: 25, ease: 2.5, due: dueIn(25) });
	});

	it('uses the hard multiplier and lowers the ease on Hard', () => {
		const card = schedule(reviewCard(10), 'hard', NOON, settings);
		expect(card.interval).toBe(12);
		expect(card.ease).toBeCloseTo(2.35);
	});

	it('adds the easy bonus and raises the ease on Easy', () => {
		const card = schedule(reviewCard(10), 'easy', NOON, settings);
		expect(card.interval).toBe(33);
		expect(card.ease).toBeCloseTo(2.65);
	});

	it('keeps the intervals in order even for short ones', () => {
		const card = reviewCard(1, 1.3);
		const hard = schedule(card, 'hard', NOON, settings).interval;
		const good = schedule(card, 'good', NOON, settings).interval;
		const easy = schedule(card, 'easy', NOON, settings).interval;
		expect(hard).toBe(2);
		expect(good).toBeGreaterThan(hard);
		expect(easy).toBeGreaterThan(good);
	});

	it('credits half the delay on Good for a late review', () => {
		expect(schedule(reviewCard(10, 2.5, 4), 'good', NOON, settings).interval).toBe(30);
	});

	it('caps intervals at the maximum', () => {
		expect(schedule(reviewCard(300), 'easy', NOON, { ...settings, maxInterval: 365 }).interval).toBe(365);
	});

	it('sends a forgotten card to relearning, then back to review', () => {
		const lapsed = schedule(reviewCard(20), 'again', NOON, settings);
		expect(lapsed).toMatchObject({ state: 'relearning', interval: 1, lapses: 1, step: 0, due: NOON + 10 * MINUTE });
		expect(lapsed.ease).toBeCloseTo(2.3);
		const back = schedule(lapsed, 'good', NOON + 10 * MINUTE, settings);
		expect(back).toMatchObject({ state: 'review', interval: 1, due: dueIn(1) });
	});

	it('keeps part of the interval after a lapse when asked to', () => {
		const lapsed = schedule(reviewCard(20), 'again', NOON, { ...settings, lapseMultiplier: 0.5 });
		expect(lapsed.interval).toBe(10);
	});

	it('never lowers the ease below 1.3', () => {
		expect(schedule(reviewCard(10, 1.3), 'again', NOON, settings).ease).toBe(1.3);
	});
});
