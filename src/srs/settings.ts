import type { SrsSettings } from './types';

/** Anki's defaults, except new cards per day, which counts kanji (each brings two cards). */
export const defaultSettings: SrsSettings = {
	newPerDay: 10,
	maxReviewsPerDay: 200,
	learningSteps: [1, 10],
	relearningSteps: [10],
	graduatingInterval: 1,
	easyInterval: 4,
	startingEase: 2.5,
	easyBonus: 1.3,
	hardMultiplier: 1.2,
	intervalModifier: 1,
	lapseMultiplier: 0,
	maxInterval: 36500,
	rolloverHour: 4,
	kinds: { kanji: true, words: true }
};

function num(value: unknown, fallback: number, min: number, max: number): number {
	return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function steps(value: unknown, fallback: number[]): number[] {
	if (!Array.isArray(value)) return fallback;
	return value.filter((step): step is number => typeof step === 'number' && Number.isFinite(step) && step > 0);
}

/**
 * Settings from storage or an imported backup, with anything missing or out of range replaced by the default.
 * Keeps old saved settings working when a field is added later.
 */
export function normalizeSettings(value: unknown): SrsSettings {
	const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof SrsSettings, unknown>>;
	const d = defaultSettings;
	const kinds = (typeof raw.kinds === 'object' && raw.kinds !== null ? raw.kinds : {}) as Record<string, unknown>;
	const graduatingInterval = Math.round(num(raw.graduatingInterval, d.graduatingInterval, 1, 365));
	return {
		newPerDay: Math.round(num(raw.newPerDay, d.newPerDay, 0, 1000)),
		maxReviewsPerDay: Math.round(num(raw.maxReviewsPerDay, d.maxReviewsPerDay, 0, 10000)),
		learningSteps: steps(raw.learningSteps, d.learningSteps),
		relearningSteps: steps(raw.relearningSteps, d.relearningSteps),
		graduatingInterval,
		easyInterval: Math.max(graduatingInterval, Math.round(num(raw.easyInterval, d.easyInterval, 1, 365))),
		startingEase: num(raw.startingEase, d.startingEase, 1.3, 5),
		easyBonus: num(raw.easyBonus, d.easyBonus, 1, 5),
		hardMultiplier: num(raw.hardMultiplier, d.hardMultiplier, 1, 5),
		intervalModifier: num(raw.intervalModifier, d.intervalModifier, 0.1, 5),
		lapseMultiplier: num(raw.lapseMultiplier, d.lapseMultiplier, 0, 1),
		maxInterval: Math.round(num(raw.maxInterval, d.maxInterval, 1, 36500)),
		rolloverHour: Math.round(num(raw.rolloverHour, d.rolloverHour, 0, 23)),
		kinds: {
			kanji: typeof kinds.kanji === 'boolean' ? kinds.kanji : d.kinds.kanji,
			words: typeof kinds.words === 'boolean' ? kinds.words : d.kinds.words
		}
	};
}
