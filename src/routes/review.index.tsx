import { createFileRoute } from '@tanstack/react-router'
import { ReviewPage } from '../components/review/ReviewPage'
import { loadSrs } from '../data/srs-store'

// The review screen: statistics, settings, and every flashcard in the order it will come up.
export const Route = createFileRoute('/review/')({
  loader: () => loadSrs(),
  component: ReviewPage,
})
