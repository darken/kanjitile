import { dayNumber, dayStart, MINUTE } from './time';
import type { CardRecord, Rating, SrsSettings } from './types';

// Anki's SM-2 scheduler (the "v3" behaviour, without interval fuzz).
// A card goes new → learning (steps a few minutes apart) → review (days apart, multiplied by its ease).
// Forgetting a review card sends it to relearning, with a shorter interval and a lower ease.

const MIN_EASE = 1.3;

/** The delay for Hard on a learning step: halfway to the next step on the first, the same step again later. */
function hardDelay(steps: number[], step: number): number {
	if (step === 0 && steps.length > 1) return ((steps[0] + steps[1]) / 2) * MINUTE;
	if (step === 0) return Math.min(steps[0] * 1.5, steps[0] + 24 * 60) * MINUTE;
	return steps[step] * MINUTE;
}

function reviewDue(today: number, interval: number, settings: SrsSettings): number {
	return dayStart(today + interval, settings.rolloverHour);
}

function graduate(card: CardRecord, interval: number, now: number, today: number, settings: SrsSettings): CardRecord {
	return { ...card, state: 'review', interval, step: 0, due: reviewDue(today, interval, settings), lastReview: now };
}

/** New, learning and relearning cards: move along the steps, or graduate to (or back to) review. */
function scheduleSteps(card: CardRecord, rating: Rating, now: number, today: number, settings: SrsSettings): CardRecord {
	const relearning = card.state === 'relearning';
	const steps = relearning ? settings.relearningSteps : settings.learningSteps;
	const state = relearning ? 'relearning' : 'learning';
	// After a lapse the interval is already set; a new card graduates with the graduating or easy interval.
	const goodInterval = relearning ? card.interval : settings.graduatingInterval;
	const easyInterval = relearning ? card.interval + 1 : settings.easyInterval;
	const step = Math.min(card.step, Math.max(0, steps.length - 1));

	if (rating === 'easy' || steps.length === 0) {
		return graduate(card, rating === 'easy' ? easyInterval : goodInterval, now, today, settings);
	}
	if (rating === 'again') return { ...card, state, step: 0, due: now + steps[0] * MINUTE, lastReview: now };
	if (rating === 'hard') return { ...card, state, step, due: now + hardDelay(steps, step), lastReview: now };
	// good
	const next = step + 1;
	if (next >= steps.length) return graduate(card, goodInterval, now, today, settings);
	return { ...card, state, step: next, due: now + steps[next] * MINUTE, lastReview: now };
}

/** Review cards: a new interval from the old one, the ease, and how late the review is. */
function scheduleReview(card: CardRecord, rating: Rating, now: number, today: number, settings: SrsSettings): CardRecord {
	const cap = (days: number) => Math.min(settings.maxInterval, Math.max(1, Math.round(days)));
	const modifier = settings.intervalModifier;

	if (rating === 'again') {
		const ease = Math.max(MIN_EASE, card.ease - 0.2);
		const interval = cap(card.interval * settings.lapseMultiplier * modifier);
		const lapsed = { ...card, ease, interval, lapses: card.lapses + 1, step: 0, lastReview: now };
		if (settings.relearningSteps.length === 0) return { ...lapsed, state: 'review', due: reviewDue(today, interval, settings) };
		return { ...lapsed, state: 'relearning', due: now + settings.relearningSteps[0] * MINUTE };
	}

	const late = Math.max(0, today - dayNumber(card.due, settings.rolloverHour));
	const hard = cap(Math.max(card.interval * settings.hardMultiplier * modifier, card.interval + 1));
	const good = cap(Math.max((card.interval + late / 2) * card.ease * modifier, hard + 1));
	const easy = cap(Math.max((card.interval + late) * card.ease * settings.easyBonus * modifier, good + 1));

	const [interval, ease] =
		rating === 'hard' ? [hard, Math.max(MIN_EASE, card.ease - 0.15)]
		: rating === 'good' ? [good, card.ease]
		: [easy, card.ease + 0.15];
	return { ...card, state: 'review', interval, ease, step: 0, due: reviewDue(today, interval, settings), lastReview: now };
}

/** The card after answering it with `rating` at `now`. Pure: the card passed in is not changed. */
export function schedule(card: CardRecord, rating: Rating, now: number, settings: SrsSettings): CardRecord {
	const today = dayNumber(now, settings.rolloverHour);
	const answered = { ...card, reps: card.reps + 1 };
	if (card.state === 'review') return scheduleReview(answered, rating, now, today, settings);
	const started = card.state === 'new' ? { ...answered, ease: settings.startingEase } : answered;
	return scheduleSteps(started, rating, now, today, settings);
}

/** What each answer would do to the card, for showing "10m · 1d · 3d · 7d" under the buttons. */
export function previewRatings(card: CardRecord, now: number, settings: SrsSettings): Record<Rating, CardRecord> {
	return {
		again: schedule(card, 'again', now, settings),
		hard: schedule(card, 'hard', now, settings),
		good: schedule(card, 'good', now, settings),
		easy: schedule(card, 'easy', now, settings)
	};
}
