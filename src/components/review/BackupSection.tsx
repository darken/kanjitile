import { useRef, useState, type ChangeEvent } from 'react'
import { exportSrs, importSrs, isSrsBackup } from '../../data/srs-store'

const muted = 'text-glass-ink/60 dark:text-glass-paper/60'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus'
const button = `h-10 rounded-full bg-white/70 px-4 text-sm font-medium dark:bg-white/10 ${focusRing}`

type Status = { kind: 'done' | 'error'; text: string } | undefined

/** Today's date as 2026-12-19, in local time, for the file name. */
function dateStamp() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Save everything (answers, card states, favorites, settings) to a JSON file, or load one back.
 * Progress lives only in this browser, so a backup is how to keep it safe or move it to another device.
 */
export function BackupSection() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>()

  const save = () => {
    const backup = exportSrs()
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kanjitile-flashcards-${dateStamp()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus({ kind: 'done', text: `Saved ${backup.cards.length} cards and ${backup.log.length} answers.` })
  }

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = '' // so choosing the same file again still fires
    if (!file) return
    let data: unknown
    try {
      data = JSON.parse(await file.text())
    } catch {
      setStatus({ kind: 'error', text: `${file.name} isn't a backup file: it couldn't be read as JSON.` })
      return
    }
    if (!isSrsBackup(data)) {
      setStatus({ kind: 'error', text: `${file.name} isn't a kanjitile flashcard backup.` })
      return
    }
    const message =
      'Replace all your progress, favorites and settings with this backup? What you have now is lost unless you save a backup of it first.'
    if (!window.confirm(message)) return
    try {
      const kept = await importSrs(data)
      setStatus({ kind: 'done', text: `Loaded ${kept.cards} cards and ${kept.log} answers from ${file.name}.` })
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
    }
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Backup</legend>
      <p className={`text-sm ${muted}`}>
        Your progress is saved only in this browser. Save a backup to keep it safe, or to move it to another device or
        browser.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={save} className={button}>
          Save backup
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className={button}>
          Load backup…
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={load} className="hidden" tabIndex={-1} aria-hidden />
      </div>
      {/* Always in the DOM, so screen readers announce the message when it appears. */}
      <p role="status" className={`min-h-5 text-sm ${status?.kind === 'error' ? 'text-glass-danger' : muted}`}>
        {status?.text}
      </p>
    </fieldset>
  )
}
