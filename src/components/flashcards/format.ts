import { DAY, HOUR, MINUTE, type CardRecord } from '../../srs'

// Short times for the answer buttons and the waiting screen, as Anki shows them: 10m, 3h, 4d, 2.5mo, 1.2y.

const trim = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10) : String(Math.round(n)))

export function formatDuration(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))}m`
  if (ms < DAY) return `${trim(ms / HOUR)}h`
  const days = ms / DAY
  if (days < 30) return `${Math.round(days)}d`
  if (days < 365) return `${trim(days / 30)}mo`
  return `${trim(days / 365)}y`
}

/** When a card comes back after an answer: minutes for learning steps, days for reviews. */
export function formatNext(card: CardRecord, now: number): string {
  if (card.state === 'review') return formatDuration(card.interval * DAY)
  return formatDuration(card.due - now)
}
