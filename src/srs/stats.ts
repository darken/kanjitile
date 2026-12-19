import { cardId, parseCardId } from './cards';
import { dayNumber } from './time';
import type { CardId, CardKind, CardRecord, ReviewLog, SrsSettings } from './types';

// Numbers for the review screen, from the cards and the answer log.

/** Review cards with an interval of this many days or more are "mature", as in Anki. */
export const MATURE_DAYS = 21;

export type CardStage = 'new' | 'learning' | 'young' | 'mature';

export function stageOf(card: CardRecord | undefined): CardStage {
	if (!card || card.state === 'new') return 'new';
	if (card.state === 'learning' || card.state === 'relearning') return 'learning';
	return card.interval >= MATURE_DAYS ? 'mature' : 'young';
}

export type SrsStats = {
	/** Cards of the kinds being studied, by stage. */
	stages: Record<CardStage, number>;
	total: number;
	kanjiCount: number;
	/** Kanji with at least one card answered. */
	kanjiStarted: number;
	/** Answers given today. */
	answeredToday: number;
	/** Days in a row with at least one answer, up to today (or yesterday, if nothing is answered yet today). */
	streak: number;
	/** Share of review answers in the last 30 days that weren't Again, or undefined with none. */
	retention: number | undefined;
	/** Cards due on each of the next days, today first. Today counts overdue cards too. */
	forecast: number[];
};

export function computeStats(
	cards: ReadonlyMap<CardId, CardRecord>,
	log: readonly ReviewLog[],
	kanjiCount: number,
	settings: SrsSettings,
	now: number,
	forecastDays = 7
): SrsStats {
	const kinds = (['kanji', 'words'] as CardKind[]).filter((kind) => settings.kinds[kind]);
	const today = dayNumber(now, settings.rolloverHour);
	const stages: Record<CardStage, number> = { new: 0, learning: 0, young: 0, mature: 0 };
	const forecast = new Array<number>(forecastDays).fill(0);
	const started = new Set<number>();

	for (let kanjiId = 1; kanjiId <= kanjiCount; kanjiId++) {
		for (const kind of kinds) {
			const card = cards.get(cardId(kanjiId, kind));
			stages[stageOf(card)]++;
			if (!card || card.state === 'new') continue;
			const offset = Math.max(0, dayNumber(card.due, settings.rolloverHour) - today);
			if (offset < forecastDays) forecast[offset]++;
		}
	}
	for (const card of cards.values()) started.add(parseCardId(card.id).kanjiId);

	const days = new Set<number>();
	let answeredToday = 0;
	let reviews = 0;
	let remembered = 0;
	for (const entry of log) {
		const day = dayNumber(entry.time, settings.rolloverHour);
		days.add(day);
		if (day === today) answeredToday++;
		if (entry.prevState === 'review' && today - day < 30) {
			reviews++;
			if (entry.rating !== 'again') remembered++;
		}
	}
	let streak = 0;
	for (let day = days.has(today) ? today : today - 1; days.has(day); day--) streak++;

	return {
		stages,
		total: kanjiCount * kinds.length,
		kanjiCount,
		kanjiStarted: started.size,
		answeredToday,
		streak,
		retention: reviews ? remembered / reviews : undefined,
		forecast
	};
}
