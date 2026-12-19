import { createFileRoute } from '@tanstack/react-router'
import { FlashcardSession } from '../components/flashcards/FlashcardSession'
import { allKanjiQuery, kanjiList } from '../data/kanji'
import { loadSrs } from '../data/srs-store'
import { isCardId, parseCardId, type CardId } from '../srs'

// The flashcard screen. ?card=12:k shows that card first (a tile tapped on the review screen).
export const Route = createFileRoute('/review/cards')({
  validateSearch: (search: Record<string, unknown>): { card?: CardId } =>
    isCardId(search.card) && parseCardId(search.card).kanjiId <= kanjiList.length ? { card: search.card } : {},
  loader: ({ context }) => Promise.all([loadSrs(), context.queryClient.ensureQueryData(allKanjiQuery())]),
  component: Cards,
})

function Cards() {
  const { card } = Route.useSearch()
  // A new starting card starts a new session.
  return <FlashcardSession key={card} startId={card} />
}
