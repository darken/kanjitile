import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { KanjiGrid, type KanjiItem } from '@kanjitile/ui'
import { kanjiList, loadAllKanji } from '../data/kanji'

export const Route = createFileRoute('/study')({ component: Study })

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

  const open = (item: KanjiItem) => navigate({ to: '/study/$id', params: { id: String(item.id) } })

  return (
    <>
      <KanjiGrid items={kanjiList} initialItemId={initialItemId} onTopItemChange={savePosition} onSelect={open} />
      {/* The kanji detail page, when one is open (routes/study.$id.tsx) */}
      <Outlet />
    </>
  )
}
