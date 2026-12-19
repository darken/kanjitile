import { createFileRoute, redirect } from '@tanstack/react-router'
import { KanjiDetail } from '../components/kanji-detail/KanjiDetail'
import { kanjiList } from '../data/kanji'

// A kanji's detail page, opened over the grid (this route renders inside _grid.tsx's <Outlet />).
export const Route = createFileRoute('/_grid/kanji/$id')({
  beforeLoad: ({ params }) => {
    const id = Number(params.id)
    if (!Number.isInteger(id) || id < 1 || id > kanjiList.length) throw redirect({ to: '/' })
  },
  component: Detail,
})

function Detail() {
  const { id } = Route.useParams()
  return <KanjiDetail id={Number(id)} />
}
