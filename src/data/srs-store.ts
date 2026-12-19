import { useSyncExternalStore } from 'react';
import {
	isCardId,
	newCard,
	normalizeSettings,
	schedule,
	type CardId,
	type CardRecord,
	type CardState,
	type Rating,
	type ReviewLog,
	type SrsSettings
} from '../srs';

// Flashcard progress, saved in the browser.
//
// IndexedDB holds the cards' scheduling state, every answer (for statistics) and the favorite kanji;
// the settings are small and live in localStorage. Everything is read into memory once, by loadSrs().
// Components read it with useSrs(); changes update memory at once and are written to IndexedDB
// in the background, in order. Other open tabs reload when one of them writes.
// If IndexedDB is unavailable (some private modes), progress is kept only until the page closes.

export type SrsSnapshot = {
	/** False until loadSrs() has read the saved data. */
	loaded: boolean;
	/** False when progress can't be saved and lasts only until the page closes. */
	persistent: boolean;
	/** Cards answered at least once. Cards not here are new. */
	cards: ReadonlyMap<CardId, CardRecord>;
	/** Every answer, oldest first. */
	log: readonly ReviewLog[];
	/** Favorite kanji, by kanji id. A favorite covers both of a kanji's cards. */
	favorites: ReadonlySet<number>;
	settings: SrsSettings;
	/** Whether undo() has an answer to take back. */
	canUndo: boolean;
};

/** A backup file's contents, from exportSrs(). */
export type SrsBackup = {
	app: 'kanjitile';
	version: 1;
	exportedAt: string;
	settings: SrsSettings;
	cards: CardRecord[];
	log: ReviewLog[];
	favorites: number[];
};

const DB_NAME = 'kanjitile-srs';
const CARDS = 'cards';
const REVIEWS = 'reviews';
const FAVORITES = 'favorites';
const SETTINGS_KEY = 'kanjitile:srs:settings';
const MAX_UNDO = 50;

const STATES: CardState[] = ['new', 'learning', 'review', 'relearning'];
const RATINGS: Rating[] = ['again', 'hard', 'good', 'easy'];

// --- IndexedDB, wrapped in promises ---

function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

function done(tx: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
	});
}

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is not available'));
		const req = indexedDB.open(DB_NAME, 1);
		req.onupgradeneeded = () => {
			const db = req.result;
			db.createObjectStore(CARDS, { keyPath: 'id' });
			db.createObjectStore(REVIEWS, { autoIncrement: true }); // keys follow insertion order: the log stays chronological
			db.createObjectStore(FAVORITES); // key: kanji id, value: true
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
		req.onblocked = () => reject(new Error('IndexedDB is blocked by another tab'));
	});
}

// --- Settings in localStorage ---

function readSettings(): SrsSettings {
	try {
		const saved = localStorage.getItem(SETTINGS_KEY);
		return normalizeSettings(saved ? JSON.parse(saved) : undefined);
	} catch {
		return normalizeSettings(undefined); // storage blocked or bad JSON: defaults
	}
}

function writeSettings(settings: SrsSettings) {
	try {
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
	} catch {
		// storage full or blocked: the settings last until the page closes
	}
}

// --- Validation, for data read back from storage or a backup file ---

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function isCardRecord(value: unknown): value is CardRecord {
	const card = value as Partial<CardRecord> | null;
	return (
		typeof card === 'object' &&
		card !== null &&
		isCardId(card.id) &&
		STATES.includes(card.state as CardState) &&
		[card.due, card.interval, card.ease, card.step, card.reps, card.lapses, card.lastReview].every(isNumber)
	);
}

function isReviewLog(value: unknown): value is ReviewLog {
	const entry = value as Partial<ReviewLog> | null;
	return (
		typeof entry === 'object' &&
		entry !== null &&
		isCardId(entry.cardId) &&
		isNumber(entry.time) &&
		RATINGS.includes(entry.rating as Rating) &&
		STATES.includes(entry.prevState as CardState) &&
		isNumber(entry.interval)
	);
}

// --- The store ---

type UndoEntry = { cardId: CardId; before: CardRecord | undefined; logKey: Promise<IDBValidKey | undefined> };

let snapshot: SrsSnapshot = {
	loaded: false,
	persistent: false,
	cards: new Map(),
	log: [],
	favorites: new Set(),
	settings: readSettings(),
	canUndo: false
};
const listeners = new Set<() => void>();
let undoStack: UndoEntry[] = [];
let db: IDBDatabase | undefined;
let loading: Promise<void> | undefined;
let writes: Promise<unknown> = Promise.resolve();
let askedToPersist = false;
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(DB_NAME);

function update(changes: Partial<SrsSnapshot>) {
	snapshot = { ...snapshot, ...changes, canUndo: undoStack.length > 0 };
	for (const listener of listeners) listener();
}

/** Queue a write after the ones before it, so IndexedDB sees changes in the order they were made. */
function write<T>(task: (db: IDBDatabase) => Promise<T>): Promise<T | undefined> {
	const result = writes.then(async () => {
		if (!db) return undefined;
		const value = await task(db);
		channel?.postMessage('changed');
		return value;
	});
	writes = result.catch((error: unknown) => console.error('Could not save flashcard progress', error));
	return result.catch(() => undefined);
}

async function readAll(database: IDBDatabase) {
	const tx = database.transaction([CARDS, REVIEWS, FAVORITES], 'readonly');
	const [cards, log, favorites] = await Promise.all([
		request(tx.objectStore(CARDS).getAll()),
		request(tx.objectStore(REVIEWS).getAll()),
		request(tx.objectStore(FAVORITES).getAllKeys())
	]);
	return {
		cards: new Map(cards.filter(isCardRecord).map((card) => [card.id, card] as const)),
		log: log.filter(isReviewLog),
		favorites: new Set(favorites.filter(isNumber))
	};
}

/** Read the saved progress. Safe to call many times: it loads once. Use it in route loaders. */
export function loadSrs(): Promise<void> {
	loading ??= (async () => {
		try {
			db = await openDb();
			update({ ...(await readAll(db)), loaded: true, persistent: true });
		} catch (error) {
			console.error('Flashcard progress will not be saved', error);
			update({ loaded: true, persistent: false });
		}
	})();
	return loading;
}

// Another tab saved something: read it again. Undo history belongs to the tab that answered.
channel?.addEventListener('message', () => {
	if (!db) return;
	const database = db;
	void writes.then(async () => {
		undoStack = [];
		update({ ...(await readAll(database)), settings: readSettings() });
	});
});

/** Ask the browser not to clear the data when space runs low. Firefox shows a prompt, so wait for a first answer. */
function askToPersist() {
	if (askedToPersist) return;
	askedToPersist = true;
	void navigator.storage?.persist?.().catch(() => false);
}

/** Answer a card. Returns the card's new state. */
export function answer(id: CardId, rating: Rating, now = Date.now()): CardRecord {
	const before = snapshot.cards.get(id);
	const card = schedule(before ?? newCard(id, snapshot.settings.startingEase), rating, now, snapshot.settings);
	const entry: ReviewLog = { cardId: id, time: now, rating, prevState: before?.state ?? 'new', interval: card.interval };

	const logKey = write(async (database) => {
		const tx = database.transaction([CARDS, REVIEWS], 'readwrite');
		tx.objectStore(CARDS).put(card);
		const [key] = await Promise.all([request(tx.objectStore(REVIEWS).add(entry)), done(tx)]);
		return key;
	});
	undoStack = [...undoStack, { cardId: id, before, logKey }].slice(-MAX_UNDO);
	update({ cards: new Map(snapshot.cards).set(id, card), log: [...snapshot.log, entry] });
	askToPersist();
	return card;
}

/** Take back the last answer. Returns the card, so it can be shown again, or undefined if there is nothing to undo. */
export function undo(): CardId | undefined {
	const last = undoStack.at(-1);
	if (!last) return undefined;
	undoStack = undoStack.slice(0, -1);

	const cards = new Map(snapshot.cards);
	if (last.before) cards.set(last.cardId, last.before);
	else cards.delete(last.cardId);
	update({ cards, log: snapshot.log.slice(0, -1) });

	void write(async (database) => {
		const key = await last.logKey;
		const tx = database.transaction([CARDS, REVIEWS], 'readwrite');
		if (last.before) tx.objectStore(CARDS).put(last.before);
		else tx.objectStore(CARDS).delete(last.cardId);
		if (key !== undefined) tx.objectStore(REVIEWS).delete(key);
		await done(tx);
	});
	return last.cardId;
}

export function toggleFavorite(kanjiId: number) {
	const favorites = new Set(snapshot.favorites);
	const favorite = !favorites.delete(kanjiId);
	if (favorite) favorites.add(kanjiId);
	update({ favorites });
	void write(async (database) => {
		const tx = database.transaction(FAVORITES, 'readwrite');
		if (favorite) tx.objectStore(FAVORITES).put(true, kanjiId);
		else tx.objectStore(FAVORITES).delete(kanjiId);
		await done(tx);
	});
}

/** Change some settings. Values out of range are clamped. */
export function updateSettings(changes: Partial<SrsSettings>) {
	const settings = normalizeSettings({ ...snapshot.settings, ...changes });
	writeSettings(settings);
	update({ settings });
	channel?.postMessage('changed');
}

/** Forget every answer: all cards become new. Favorites and settings stay. */
export function resetProgress() {
	undoStack = [];
	update({ cards: new Map(), log: [] });
	void write(async (database) => {
		const tx = database.transaction([CARDS, REVIEWS], 'readwrite');
		tx.objectStore(CARDS).clear();
		tx.objectStore(REVIEWS).clear();
		await done(tx);
	});
}

/** Everything saved, for a backup file. */
export function exportSrs(): SrsBackup {
	return {
		app: 'kanjitile',
		version: 1,
		exportedAt: new Date().toISOString(),
		settings: snapshot.settings,
		cards: [...snapshot.cards.values()],
		log: [...snapshot.log],
		favorites: [...snapshot.favorites]
	};
}

/** Whether data looks like a file from exportSrs(), before asking to replace everything with it. */
export function isSrsBackup(data: unknown): boolean {
	const backup = data as Partial<SrsBackup> | null;
	return typeof backup === 'object' && backup !== null && backup.app === 'kanjitile' && backup.version === 1;
}

/**
 * Replace everything with a backup from exportSrs(). Throws, changing nothing, if it isn't one.
 * Entries that don't look right are skipped. Returns how many cards and answers were kept.
 */
export async function importSrs(data: unknown): Promise<{ cards: number; log: number }> {
	if (!isSrsBackup(data)) throw new Error('This file is not a kanjitile flashcard backup.');
	const backup = data as Partial<SrsBackup>;
	const cards = Array.isArray(backup.cards) ? backup.cards.filter(isCardRecord) : [];
	const log = (Array.isArray(backup.log) ? backup.log.filter(isReviewLog) : []).sort((a, b) => a.time - b.time);
	const favorites = Array.isArray(backup.favorites) ? backup.favorites.filter(isNumber) : [];
	const settings = normalizeSettings(backup.settings);

	await loadSrs(); // so a late load can't overwrite the import
	undoStack = [];
	writeSettings(settings);
	update({ cards: new Map(cards.map((card) => [card.id, card])), log, favorites: new Set(favorites), settings });
	await write(async (database) => {
		const tx = database.transaction([CARDS, REVIEWS, FAVORITES], 'readwrite');
		const [cardStore, reviewStore, favoriteStore] = [CARDS, REVIEWS, FAVORITES].map((name) => tx.objectStore(name));
		cardStore.clear();
		reviewStore.clear();
		favoriteStore.clear();
		for (const card of cards) cardStore.put(card);
		for (const entry of log) reviewStore.add(entry);
		for (const kanjiId of favorites) favoriteStore.put(true, kanjiId);
		await done(tx);
	});
	return { cards: cards.length, log: log.length };
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function getSrsSnapshot(): SrsSnapshot {
	return snapshot;
}

/** The flashcard data, updated on every change. Call loadSrs() first (in the route's loader) so `loaded` is true. */
export function useSrs(): SrsSnapshot {
	return useSyncExternalStore(subscribe, getSrsSnapshot);
}
