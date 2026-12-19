import { useEffect, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { kanjiList } from '../data/kanji'
import { loadSrs, useSrs } from '../data/srs-store'
import { buildQueue, countToday } from '../srs'

// The app's navigation: a floating glass pill at the bottom of the window, so the other page is
// one tap away wherever you are in the grid. Full-screen pages (the kanji details, the flashcards)
// cover it. It's one element, so unlike the tiles it can afford backdrop-blur. On the review page a
// round button beside it scrolls back to the top once you're a screen down.

const tab =
  'relative flex h-10 min-w-24 flex-col items-center justify-center gap-0.5 rounded-full px-4 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus'
const idle = 'text-glass-ink/60 hover:text-glass-ink dark:text-glass-paper/60 dark:hover:text-glass-paper'
const current = 'bg-glass-ink/8 text-glass-ink dark:bg-white/12 dark:text-glass-paper'
const glass =
  'bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_10px_30px_rgba(0,0,0,.12)] backdrop-blur-xl backdrop-saturate-[1.8] dark:bg-white/8 dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_10px_30px_rgba(0,0,0,.6)]'

/** Cards left to study today, or undefined until the saved progress has loaded. */
function useCardsLeftToday(): number | undefined {
  const { loaded, cards, log, settings } = useSrs()
  const [now, setNow] = useState(() => Date.now())

  // Load progress once the page is idle, and recount every few minutes and when the tab comes back.
  useEffect(() => {
    const idleCallback = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1500))
    idleCallback(() => void loadSrs())
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 5 * 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (!loaded) return undefined
  // The same count as the review screen's "cards to study today".
  const queue = buildQueue({ cards, kanjiCount: kanjiList.length, settings, now, today: countToday(log, now, settings) })
  return queue.learning.length + queue.review.length + queue.new.length
}

/** Whether the window is scrolled more than a screen down. */
function useScrolledPastFirstScreen(enabled: boolean): boolean {
  const [past, setPast] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const update = () => setPast(window.scrollY > window.innerHeight)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [enabled])
  return enabled && past
}

function scrollToTop() {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' })
  // The button hides at the top, so give focus to the page's heading rather than losing it.
  const heading = document.querySelector<HTMLElement>('main h1')
  if (heading && document.activeElement instanceof HTMLButtonElement) {
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }
}

const icons = {
  up: 'M12 19V5M5.5 11.5 12 5l6.5 6.5',
  study: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  review: 'M8 3h11a2 2 0 0 1 2 2v12M5 7h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-[18px]"
    >
      <path d={icons[name]} />
    </svg>
  )
}

export function BottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const left = useCardsLeftToday()
  // The kanji details open over the grid, so they belong to Study.
  const onReview = pathname.startsWith('/review')
  const showUp = useScrolledPastFirstScreen(onReview)

  return (
    // The wrapper keeps the bar centered; the up button hangs off its right edge.
    <div className="fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.25rem))] left-1/2 z-10 -translate-x-1/2">
      <nav aria-label="Main" className={`flex gap-1 rounded-full p-1 ${glass}`}>
        <Link to="/" className={`${tab} ${onReview ? idle : current}`} aria-current={onReview ? undefined : 'page'}>
          <Icon name="study" />
          Study
        </Link>
        <Link to="/review" className={`${tab} ${onReview ? current : idle}`} aria-current={onReview ? 'page' : undefined}>
          <Icon name="review" />
          Review
          {left !== undefined && left > 0 && (
            <span className="absolute top-0.5 right-3 min-w-4 rounded-full bg-glass-info px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums">
              {left > 99 ? '99+' : left}
              <span className="sr-only"> {left === 1 ? 'card' : 'cards'} to study today</span>
            </span>
          )}
        </Link>
      </nav>
      {onReview && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className={`absolute top-1/2 left-full ml-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-glass-ink transition-[opacity,visibility] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus dark:text-glass-paper ${glass} ${showUp ? 'visible opacity-100' : 'invisible opacity-0'}`}
        >
          <Icon name="up" />
        </button>
      )}
    </div>
  )
}
