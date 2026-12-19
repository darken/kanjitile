import { createFileRoute, redirect } from '@tanstack/react-router'
import { kanjiList } from '../data/kanji'

// The grid used to live at /study and details at /study/:id. Keep old links and installed apps working.
export const Route = createFileRoute('/study/$')({
  beforeLoad: ({ params }) => {
    const id = Number(params._splat)
    if (Number.isInteger(id) && id >= 1 && id <= kanjiList.length) {
      throw redirect({ to: '/kanji/$id', params: { id: String(id) }, replace: true })
    }
    throw redirect({ to: '/', replace: true })
  },
})
