// Spaced repetition: plain data types. Nothing in src/srs touches React, the DOM or storage.

/** Which side of a kanji a card asks about. */
export type CardKind = 'kanji' | 'words';

/** `${kanjiId}:k` asks for the kanji's meaning; `${kanjiId}:w` asks for its words' readings and meanings. */
export type CardId = `${number}:${'k' | 'w'}`;

/** The four answers, as in Anki. */
export type Rating = 'again' | 'hard' | 'good' | 'easy';

/**
 * new: never answered (cards without a record are new).
 * learning: answered, still on its learning steps (minutes apart).
 * review: graduated; comes back after `interval` days.
 * relearning: a review card that was forgotten, back on the relearning steps.
 */
export type CardState = 'new' | 'learning' | 'review' | 'relearning';

export type CardRecord = {
	id: CardId;
	state: CardState;
	/** When the card is next shown, in ms since the epoch. Review cards are due at the start of a day. */
	due: number;
	/** Days between reviews. Kept while relearning: it's the interval the card returns to. 0 before graduating. */
	interval: number;
	/** Interval multiplier for Good, such as 2.5. */
	ease: number;
	/** Index into the learning or relearning steps. */
	step: number;
	reps: number;
	lapses: number;
	/** When the card was last answered, in ms. 0 if never. */
	lastReview: number;
};

/** One answer, kept for statistics. */
export type ReviewLog = {
	cardId: CardId;
	time: number;
	rating: Rating;
	/** The card's state before this answer. */
	prevState: CardState;
	/** The interval in days after this answer (0 while learning). */
	interval: number;
};

export type SrsSettings = {
	/** New kanji introduced per day. A kanji's words card follows right after its kanji card and doesn't count. */
	newPerDay: number;
	/** Most review cards shown per day. */
	maxReviewsPerDay: number;
	/** Delays, in minutes, between the answers of a new card before it graduates. */
	learningSteps: number[];
	/** Delays, in minutes, for a forgotten review card. */
	relearningSteps: number[];
	/** Days until the first review after Good on the last learning step. */
	graduatingInterval: number;
	/** Days until the first review after Easy on a learning card. */
	easyInterval: number;
	startingEase: number;
	/** Extra multiplier for Easy on a review card. */
	easyBonus: number;
	/** Multiplier for Hard on a review card. */
	hardMultiplier: number;
	/** Multiplies every review interval: below 1 shows cards more often. */
	intervalModifier: number;
	/** The interval after Again on a review card, as a fraction of the old one (0: one day). */
	lapseMultiplier: number;
	maxInterval: number;
	/** The hour (local time) when a new day starts. */
	rolloverHour: number;
	/** Which card kinds are studied. */
	kinds: Record<CardKind, boolean>;
};
