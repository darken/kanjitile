export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/**
 * The study day a moment belongs to, as a count of days since 1970-01-01, in local time.
 * A day starts at `rolloverHour`, so a review at 1 a.m. counts toward the day before.
 */
export function dayNumber(ms: number, rolloverHour: number): number {
	const date = new Date(ms);
	const day = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
	return date.getHours() < rolloverHour ? day - 1 : day;
}

/** When a study day starts, in ms: `rolloverHour` o'clock local time on that date. */
export function dayStart(day: number, rolloverHour: number): number {
	const date = new Date(day * DAY);
	return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), rolloverHour).getTime();
}
