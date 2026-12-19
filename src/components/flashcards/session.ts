import { useEffect, useState } from 'react'
import type { SwipeAction, SwipeDirection } from '@kanjitile/ui'
import { kanjiList } from '../../data/kanji'
import { answer, undo as undoAnswer, useSrs } from '../../data/srs-store'
import {
  buildQueue,
  countToday,
  LEARN_AHEAD,
  newCard,
  nextCard,
  orderAll,
  previewRatings,
  type CardId,
  type DailyQueue,
  type Rating,
} from '../../srs'
import { formatNext } from './format'

/** Which way to swipe for each answer. */
export const swipeFor: Record<Rating, SwipeDirection> = { again: 'left', hard: 'down', good: 'right', easy: 'up' }
export const ratingFor: Record<SwipeDirection, Rating> = { left: 'again', down: 'hard', right: 'good', up: 'easy' }
export const ratings: Rating[] = ['again', 'hard', 'good', 'easy']

export const ratingLabel: Record<Rating, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' }
export const ratingTone: Record<Rating, SwipeAction['tone']> = {
  again: 'danger',
  hard: 'warning',
  good: 'success',
  easy: 'info',
}

function inQueue(queue: DailyQueue, id: CardId) {
  return queue.learning.some((card) => card.id === id) || queue.review.some((card) => card.id === id) || queue.new.includes(id)
}

/** The first card after `id` in `order` that isn't in today's queue, or undefined at the end. */
function nextNotDue(queue: DailyQueue, order: CardId[], id: CardId): CardId | undefined {
  for (let i = order.indexOf(id) + 1; i < order.length; i++) if (!inQueue(queue, order[i])) return order[i]
  return undefined
}

/**
 * One study session: which card is up, what each answer would do, and the actions.
 * The queue is rebuilt from the saved data after every answer, so it always matches what's stored.
 *
 * `startId` is shown first (a tile tapped on the review screen). If it isn't due today, it's a
 * preview: answering it doesn't change its schedule, and Continue moves on to the next card that
 * isn't due today, in the review screen's order, so you can browse ahead through the tiles.
 */
export function useStudySession(startId?: CardId) {
  const srs = useSrs()
  const [now, setNow] = useState(() => Date.now())
  const [forced, setForced] = useState(startId)
  const [revealed, setRevealed] = useState(false)
  // Changes with every answer, so the same card coming straight back still gets a fresh Flashcard.
  const [turn, setTurn] = useState(0)

  const { settings } = srs
  const input = { cards: srs.cards, kanjiCount: kanjiList.length, settings, now, today: countToday(srs.log, now, settings) }
  const queue = buildQueue(input)
  const next = nextCard(queue, now)
  // Browsing ahead: the session started on a card that isn't due today.
  const [browsing, setBrowsing] = useState(() => startId !== undefined && !inQueue(queue, startId))
  const current = forced ?? (next.type === 'card' ? next.id : undefined)
  const preview = current !== undefined && !inQueue(queue, current)

  const record = current && (srs.cards.get(current) ?? newCard(current, settings.startingEase))
  const outcomes = record && !preview ? previewRatings(record, now, settings) : undefined
  const intervals = outcomes && {
    again: formatNext(outcomes.again, now),
    hard: formatNext(outcomes.hard, now),
    good: formatNext(outcomes.good, now),
    easy: formatNext(outcomes.easy, now),
  }

  // Waiting for a learning card: check again when it can be shown.
  const waitUntil = !current && next.type === 'wait' ? next.until - LEARN_AHEAD : undefined
  useEffect(() => {
    if (waitUntil === undefined) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, waitUntil - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [waitUntil])

  function show(id: CardId | undefined) {
    setForced(id)
    setRevealed(false)
    setTurn((t) => t + 1)
    setNow(Date.now())
  }

  return {
    current,
    preview,
    revealed,
    turn,
    intervals,
    waitUntil,
    counts: { new: queue.new.length, learning: queue.learning.length, review: queue.review.length },
    canUndo: srs.canUndo,
    persistent: srs.persistent,
    reveal: () => setRevealed(true),
    rate(rating: Rating) {
      if (!current) return
      if (!preview) {
        answer(current, rating)
        show(undefined)
        return
      }
      // A preview: go on to the next card that isn't due today, in the order the review screen shows.
      const following = browsing ? nextNotDue(queue, orderAll(queue, input), current) : undefined
      if (!following) setBrowsing(false)
      show(following)
    },
    undo() {
      const id = undoAnswer()
      if (!id) return
      setBrowsing(false) // back to the real queue after taking back an answer
      show(id)
    },
    /** Show the next learning card now instead of waiting for it. */
    studyAhead() {
      const first = queue.learning[0]
      if (first) show(first.id)
    },
  }
}
