import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Flashcard, GlassBackdrop, type FlashcardHandle } from '@kanjitile/ui'
import { allKanjiQuery } from '../../data/kanji'
import { toggleFavorite, useSrs } from '../../data/srs-store'
import { parseCardId, type CardId, type Rating } from '../../srs'
import { CloseButton } from '../kanji-detail/parts'
import { CardBack, CardFront } from './CardFaces'
import { formatDuration } from './format'
import { ratingFor, ratingLabel, ratings, ratingTone, swipeFor, useStudySession } from './session'

const roundButton =
  'flex size-11 items-center justify-center rounded-full bg-white/55 text-glass-ink shadow-[inset_0_1px_0_rgba(255,255,255,.9),0_4px_14px_rgba(0,0,0,.06)] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus disabled:opacity-30 dark:bg-white/8 dark:text-glass-paper dark:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_4px_14px_rgba(0,0,0,.4)]'

const pill =
  'bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,.9),0_4px_14px_rgba(0,0,0,.06)] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus dark:bg-white/8 dark:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_4px_14px_rgba(0,0,0,.4)]'

const toneText: Record<Rating, string> = {
  again: 'text-glass-danger',
  hard: 'text-glass-warning',
  good: 'text-glass-success',
  easy: 'text-glass-info',
}

/** Arrows showing which way to swipe for each answer. */
const arrow: Record<Rating, string> = { again: '←', hard: '↓', good: '→', easy: '↑' }

const muted = 'text-glass-ink/55 dark:text-glass-paper/55'

/**
 * The flashcard screen: one card at a time, full screen over the app.
 * Tap (or Space) shows the answer. Then swipe, press 1–4 or an arrow key, or use the buttons:
 * left Again, down Hard, right Good, up Easy. F stars the kanji, Z undoes the last answer.
 */
export function FlashcardSession({ startId }: { startId?: CardId }) {
  const navigate = useNavigate()
  const { data: entries } = useSuspenseQuery(allKanjiQuery())
  const { favorites } = useSrs()
  const session = useStudySession(startId)
  const cardRef = useRef<FlashcardHandle>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  // Take focus, so the keys work without clicking first.
  useLayoutEffect(() => rootRef.current?.focus(), [])

  const card = session.current && parseCardId(session.current)
  const entry = card && entries[card.kanjiId - 1]
  const favorite = card ? favorites.has(card.kanjiId) : false

  const close = () => navigate({ to: '/review' })
  const pick = (rating: Rating) => cardRef.current?.fling(swipeFor[rating])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) {
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && session.canUndo) {
        e.preventDefault()
        session.undo()
      }
      return
    }
    // Space and Enter on a focused button press that button instead.
    const onButton = e.target instanceof HTMLElement && e.target.closest('button, a')
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (key === 'Escape') close()
    else if (key === 'z' || key === 'u') {
      if (session.canUndo) session.undo()
    }
    else if (key === 'f' && card) toggleFavorite(card.kanjiId)
    else if (!session.current) return
    else if (!session.revealed) {
      if ((key === ' ' || key === 'Enter') && !onButton) session.reveal()
      else return
    } else if ((key === ' ' || key === 'Enter') && !onButton) pick('good')
    else if (key >= '1' && key <= '4') pick(ratings[Number(key) - 1])
    else if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      pick(ratingFor[key.slice(5).toLowerCase() as 'left' | 'right' | 'up' | 'down'])
    } else return
    e.preventDefault()
  }

  const swipes = Object.fromEntries(
    ratings.map((rating) => [
      swipeFor[rating],
      {
        label: session.intervals ? `${ratingLabel[rating]} · ${session.intervals[rating]}` : ratingLabel[rating],
        tone: ratingTone[rating],
      },
    ]),
  )

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-20 overscroll-none outline-none"
      role="region"
      aria-label="Flashcards"
    >
      <GlassBackdrop>
        <div className="flex h-dvh flex-col text-glass-ink dark:text-glass-paper">
          <header className="flex items-center justify-between gap-3 px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
            <CloseButton onClose={close} label="Close and go back to review" />
            <p className="flex gap-4 text-lg font-semibold tabular-nums" aria-label="Cards left today">
              <span className="text-glass-info" title="New">
                <span className="sr-only">New </span>
                {session.counts.new}
              </span>
              <span className="text-glass-danger" title="Learning">
                <span className="sr-only">Learning </span>
                {session.counts.learning}
              </span>
              <span className="text-glass-success" title="To review">
                <span className="sr-only">To review </span>
                {session.counts.review}
              </span>
            </p>
            <div className="flex gap-2">
              <button type="button" className={roundButton} onClick={session.undo} disabled={!session.canUndo} aria-label="Undo the last answer (Z)" title="Undo (Z)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
                  <path d="M9 14L4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                </svg>
              </button>
              <button
                type="button"
                className={`${roundButton} ${favorite ? 'text-glass-warning dark:text-glass-warning' : ''}`}
                onClick={() => card && toggleFavorite(card.kanjiId)}
                disabled={!card}
                aria-pressed={favorite}
                aria-label="Favorite (F)"
                title="Favorite (F)"
              >
                <svg viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden className="size-5">
                  <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
                </svg>
              </button>
            </div>
          </header>

          {!session.persistent && (
            <p role="status" className={`mx-auto mt-3 max-w-md px-5 text-center text-sm ${muted}`}>
              This browser isn't letting the app save, so your answers last only until you close the page.
            </p>
          )}

          <main className="flex min-h-0 flex-1 items-center justify-center px-5 py-4">
            {card && entry ? (
              <Flashcard
                key={`${session.current}-${session.turn}`}
                ref={cardRef}
                label={`Kanji ${entry.id}, ${card.kind === 'kanji' ? 'meaning' : 'words'} card`}
                className="aspect-[3/4] w-full max-w-[min(26rem,calc((100dvh-15rem)*0.75))]"
                front={<CardFront entry={entry} kind={card.kind} />}
                back={<CardBack entry={entry} kind={card.kind} />}
                revealed={session.revealed}
                onReveal={session.reveal}
                swipes={swipes}
                onSwipe={(direction) => session.rate(ratingFor[direction])}
              />
            ) : session.waitUntil !== undefined ? (
              <Waiting until={session.waitUntil} onStudyAhead={session.studyAhead} />
            ) : (
              <Done />
            )}
          </main>

          {/* A fixed height for the tallest state (the not-due note and Continue), with the buttons at
              the bottom, so revealing the answer doesn't resize the card's space and shift the card. */}
          <footer className="mx-auto flex min-h-[calc(5.25rem+max(1.25rem,env(safe-area-inset-bottom)))] w-full max-w-md flex-col justify-end px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:min-h-[calc(5.25rem+2rem)] sm:pb-8">
            {session.current && !session.revealed && (
              <button type="button" onClick={session.reveal} className={`${pill} h-14 w-full rounded-full text-lg font-semibold`}>
                Show answer
              </button>
            )}
            {session.current && session.revealed && session.preview && (
              <div className="space-y-2 text-center">
                <p className={`text-sm ${muted}`}>Not due yet: its schedule won't change.</p>
                <button type="button" onClick={() => pick('good')} className={`${pill} h-14 w-full rounded-full text-lg font-semibold`}>
                  Continue
                </button>
              </div>
            )}
            {session.current && session.revealed && !session.preview && (
              <div className="grid grid-cols-4 gap-2">
                {ratings.map((rating, i) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => pick(rating)}
                    aria-label={`${ratingLabel[rating]}, next in ${session.intervals?.[rating]} (${i + 1})`}
                    className={`${pill} flex h-16 flex-col items-center justify-center gap-0.5 rounded-2xl`}
                  >
                    <span className={`text-base font-semibold ${toneText[rating]}`}>
                      <span aria-hidden className="mr-1 opacity-60">
                        {arrow[rating]}
                      </span>
                      {ratingLabel[rating]}
                    </span>
                    <span className={`text-xs tabular-nums ${muted}`}>{session.intervals?.[rating]}</span>
                  </button>
                ))}
              </div>
            )}
          </footer>
        </div>
      </GlassBackdrop>
    </div>
  )
}

function Waiting({ until, onStudyAhead }: { until: number; onStudyAhead: () => void }) {
  // Keep the countdown roughly current.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="max-w-sm space-y-5 text-center">
      <h1 className="font-keyword text-4xl">Take a break</h1>
      <p className={`text-lg ${muted}`}>
        The next card is still on its learning steps. It comes back in about {formatDuration(Math.max(0, until - now))}.
      </p>
      <button type="button" onClick={onStudyAhead} className={`${pill} h-12 rounded-full px-6 font-semibold`}>
        Show it now
      </button>
    </div>
  )
}

function Done() {
  return (
    <div className="max-w-sm space-y-5 text-center">
      <h1 className="font-keyword text-4xl">Done for today</h1>
      <p className={`text-lg ${muted}`}>No more cards are due. New ones arrive tomorrow.</p>
      <Link to="/review" className={`${pill} inline-flex h-12 rounded-full items-center px-6 font-semibold`}>
        Back to review
      </Link>
    </div>
  )
}
