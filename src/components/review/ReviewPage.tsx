import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { KanjiGrid, type KanjiItem } from '@kanjitile/ui'
import { kanjiList } from '../../data/kanji'
import { useSrs } from '../../data/srs-store'
import {
  buildQueue,
  computeStats,
  countToday,
  orderAll,
  parseCardId,
  stageOf,
  type CardId,
  type CardRecord,
} from '../../srs'
import { SettingsPanel } from './SettingsPanel'
import { StatsPanel } from './StatsPanel'
import { stageColor, stageName } from './stages'

type CardItem = KanjiItem & { cardId: CardId }
type Filter = 'all' | 'favorites'

const muted = 'text-glass-ink/60 dark:text-glass-paper/60'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus'

/** The minute the page last looked at the clock: again every minute, and when the tab comes back into view. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}

/** A tile per card. Ids must be unique in a grid, so each kanji's two cards get 2n − 1 and 2n; the corner shows n. */
function toItem(id: CardId, card: CardRecord | undefined, favorite: boolean, showDot: boolean): CardItem {
  const { kanjiId, kind } = parseCardId(id)
  const stage = stageOf(card)
  const badge = [favorite ? '★' : '', kind === 'words' ? '語' : '字'].join('')
  return {
    id: kanjiId * 2 - (kind === 'kanji' ? 1 : 0),
    kanji: kanjiList[kanjiId - 1].kanji,
    label: kanjiId,
    badge,
    badgeStrong: kind === 'kanji', // 字 in full ink, 語 muted, so the two kinds read apart at a glance
    dot: showDot ? stageColor[stage] : undefined,
    description: [kind === 'words' ? 'words card' : 'meaning card', stageName[stage].toLowerCase(), favorite ? 'favorite' : '']
      .filter(Boolean)
      .join(', '),
    cardId: id,
  }
}

/**
 * The review screen: today's numbers, the cards by stage, the week ahead, and every card as a tile
 * in the order the flashcards will show them. Tapping a tile opens the flashcards at that card.
 */
export function ReviewPage() {
  const navigate = useNavigate()
  const { cards, log, favorites, settings } = useSrs()
  const now = useNow()
  const [filter, setFilter] = useState<Filter>('all')

  const input = { cards, kanjiCount: kanjiList.length, settings, now, today: countToday(log, now, settings) }
  const queue = buildQueue(input)
  const order = orderAll(queue, input)
  const stats = computeStats(cards, log, kanjiList.length, settings, now)
  const todayCount = queue.learning.length + queue.review.length + queue.new.length

  // Today's cards first, then the ones already started (by due date), then the ones not started yet.
  const shown = filter === 'favorites' ? order.filter((id) => favorites.has(parseCardId(id).kanjiId)) : order
  const todaySet = new Set(order.slice(0, todayCount))
  const sections = [
    { title: 'Today', hint: 'In the order the flashcards show them', ids: shown.filter((id) => todaySet.has(id)), dots: true },
    { title: 'Coming up', hint: 'Started cards, by the day they come back', ids: shown.filter((id) => !todaySet.has(id) && cards.has(id)), dots: true },
    { title: 'Not started', hint: 'In lesson order', ids: shown.filter((id) => !todaySet.has(id) && !cards.has(id)), dots: false },
  ].map((section) => ({
    ...section,
    items: section.ids.map((id) => toItem(id, cards.get(id), favorites.has(parseCardId(id).kanjiId), section.dots)),
  }))

  const open = (item: CardItem) => navigate({ to: '/review/cards', search: { card: item.cardId } })

  return (
    <div className="space-y-10 text-glass-ink dark:text-glass-paper">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-keyword text-4xl sm:text-5xl">Review</h1>
          <p className={`mt-1 ${muted}`}>
            {todayCount > 0 ? `${todayCount} ${todayCount === 1 ? 'card' : 'cards'} to study today` : 'Nothing left for today'}
          </p>
        </div>
        <Link
          to="/review/cards"
          className={`inline-flex h-12 items-center rounded-full bg-glass-ink px-6 font-semibold text-glass-paper shadow-[0_8px_24px_rgba(0,0,0,.15)] transition-opacity hover:opacity-85 dark:bg-glass-paper dark:text-glass-ink ${focusRing}`}
        >
          Flashcards
        </Link>
      </header>

      <StatsPanel stats={stats} dueToday={queue.learning.length + queue.review.length} newToday={queue.new.length} settings={settings} now={now} />

      <SettingsPanel settings={settings} />

      <div className="space-y-8">
        <div role="radiogroup" aria-label="Show" className="inline-flex rounded-full bg-white/45 p-1 dark:bg-white/6">
          {(['all', 'favorites'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={filter === value}
              onClick={() => setFilter(value)}
              className={`h-9 rounded-full px-4 text-sm font-medium transition-colors ${focusRing} ${
                filter === value ? 'bg-white text-glass-ink shadow-sm dark:bg-white/15 dark:text-glass-paper' : muted
              }`}
            >
              {value === 'all' ? 'All cards' : `★ Favorites (${favorites.size})`}
            </button>
          ))}
        </div>

        {filter === 'favorites' && favorites.size === 0 && (
          <p className={muted}>No favorites yet. Star a kanji on its flashcard to keep it here.</p>
        )}

        {sections.map(
          (section) =>
            section.items.length > 0 && (
              <section key={section.title} aria-labelledby={`section-${section.title}`} className="space-y-3">
                <h2 id={`section-${section.title}`} className="flex items-baseline gap-3">
                  <span className="shrink-0 text-xl font-semibold">{section.title}</span>
                  <span className={`text-sm ${muted}`}>
                    {section.items.length} · {section.hint}
                  </span>
                </h2>
                <KanjiGrid items={section.items} onSelect={open} label={`${section.title} cards`} />
              </section>
            ),
        )}
      </div>
    </div>
  )
}
