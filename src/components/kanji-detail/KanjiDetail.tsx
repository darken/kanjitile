import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { kanjiList, kanjiQuery } from '../../data/kanji'
import { Specimen } from './Specimen'

/**
 * The detail page for one kanji, opened over the grid as a modal <dialog>: the grid stays
 * mounted underneath (so its scroll position is untouched), the page behind is inert, and Escape
 * closes it. Left and right arrow keys step through the kanji in order.
 */
export function KanjiDetail({ id }: { id: number }) {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { data: entry, error } = useQuery(kanjiQuery(id))

  const item = kanjiList[id - 1]
  const prev = kanjiList[id - 2]
  const next = kanjiList[id]

  // showModal() puts the dialog in the top layer and makes the grid inert. Closing it on unmount
  // returns focus to the tile that opened it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  const close = () => navigate({ to: '/study' })
  // replace: the browser's Back button returns to the grid, not through every kanji you stepped past
  const goTo = (target: number) =>
    navigate({ to: '/study/$id', params: { id: String(target) }, replace: true })
  const onPrev = () => prev && goTo(prev.id)
  const onNext = () => next && goTo(next.id)

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key === 'ArrowLeft') onPrev()
    else if (e.key === 'ArrowRight') onNext()
    else return
    e.preventDefault()
  }

  // Clicks on the dialog itself (not its content) are clicks on the empty area around the page.
  const onClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Kanji ${id}: ${item.kanji}`}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={onKeyDown}
      onClick={onClick}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none border-0 p-0 overflow-y-auto overscroll-contain bg-glass-backdrop text-glass-ink outline-none backdrop:bg-transparent dark:bg-glass-backdrop-dark dark:text-glass-paper"
    >
      <Specimen
        item={item}
        entry={entry}
        error={error}
        prev={prev}
        next={next}
        onPrev={onPrev}
        onNext={onNext}
        onClose={close}
      />
    </dialog>
  )
}

