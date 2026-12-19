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
  // Whether the last input in the dialog was a pointer (mouse, touch, pen) rather than a key.
  const usedPointer = useRef(false)
  const { data: entry, error } = useQuery(kanjiQuery(id))

  const item = kanjiList[id - 1]
  const prev = kanjiList[id - 2]
  const next = kanjiList[id]

  // showModal() puts the dialog in the top layer and makes the grid inert.
  // It would focus the Close button, where any key press (such as the arrows that step through the
  // kanji) shows its focus ring, so focus the dialog itself instead. Tab still reaches the button.
  // Closing on unmount returns focus to the tile that opened the dialog. After a keyboard close
  // (Escape, or Enter on Close) the tile keeps its focus ring so you can see where you are; after a
  // click or tap, blur it so no ring is left behind. The grid's Tab stop stays on that tile either way.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      dialog.focus()
    }
    return () => {
      dialog?.close()
      if (usedPointer.current && document.activeElement instanceof HTMLElement) document.activeElement.blur()
    }
  }, [])

  const close = () => navigate({ to: '/' })
  // replace: the browser's Back button returns to the grid, not through every kanji you stepped past
  const goTo = (target: number) =>
    navigate({ to: '/kanji/$id', params: { id: String(target) }, replace: true })
  const onPrev = () => prev && goTo(prev.id)
  const onNext = () => next && goTo(next.id)

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    usedPointer.current = false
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
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerDown={() => (usedPointer.current = true)}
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

