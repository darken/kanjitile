import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { KanjiGrid, type KanjiItem } from '@kanjitile/ui'
import { kanjiList, loadAllKanji } from '../data/kanji'

// The kanji grid. A pathless layout: it renders at / (_grid.index.tsx) and stays mounted under a
// kanji's details (/kanji/$id, _grid.kanji.$id.tsx), which open over it in its <Outlet />.
export const Route = createFileRoute('/_grid')({ component: Study })

// The kanji at the top of the window when the user last stopped scrolling.
// Kept in localStorage so it survives closing the app, not just the tab session.
const POSITION_KEY = 'kanjitile:study:top-id'

function readPosition(): number | undefined {
  try {
    const id = Number(localStorage.getItem(POSITION_KEY))
    return id > 0 ? id : undefined
  } catch {
    return undefined // storage blocked (private mode, permissions): start at the top
  }
}

function savePosition(item: KanjiItem) {
  try {
    localStorage.setItem(POSITION_KEY, String(item.id))
  } catch {
    // storage full or blocked: losing the position is harmless
  }
}

function Study() {
  const [initialItemId] = useState(readPosition)
  const navigate = useNavigate()

  // Fetch the full kanji data while the browser is idle, so a tapped tile's details are ready at once.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1500))
    idle(() => void loadAllKanji())
  }, [])

  const open = (item: KanjiItem) => navigate({ to: '/kanji/$id', params: { id: String(item.id) } })

  return (
    <>
      <KanjiGrid items={kanjiList} initialItemId={initialItemId} onTopItemChange={savePosition} onSelect={open} />
      {/* The kanji detail page, when one is open (routes/_grid.kanji.$id.tsx) */}
      <Outlet />
    </>
  )
}
