import type { KanjiItem } from '@kanjitile/ui'
import type { KanjiEntry } from '../../types'
import type { Sense } from './text'

/** What the detail page gets. `entry` is undefined until the full data has loaded. */
export type DetailProps = {
  item: KanjiItem
  entry: KanjiEntry | undefined
  error: Error | null
  prev: KanjiItem | undefined
  next: KanjiItem | undefined
  onPrev: () => void
  onNext: () => void
  onClose: () => void
}

/**
 * A kun reading as dictionaries print it: okurigana (after the ".") lighter, and a faint dash
 * where the reading attaches to something else ("ひと-" is a prefix).
 */
export function KunReading({ reading }: { reading: string }) {
  const [stem, okurigana] = reading.split('.')
  const prefix = stem.startsWith('-')
  const suffix = (okurigana ?? stem).endsWith('-')
  const strip = (s: string) => s.replace(/^-|-$/g, '')
  return (
    <span className="whitespace-nowrap">
      {prefix && <span aria-hidden className="opacity-30">‐</span>}
      {strip(stem)}
      {okurigana && <span className="opacity-40">{strip(okurigana)}</span>}
      {suffix && <span aria-hidden className="opacity-30">‐</span>}
    </span>
  )
}

/** A word with its reading as furigana above it. */
export function Furigana({ sense, className = '' }: { sense: Sense; className?: string }) {
  return (
    <ruby className={className}>
      {sense.word}
      <rt className="text-[0.4em] font-normal tracking-wide text-glass-ink/50 dark:text-glass-paper/50">{sense.reading}</rt>
    </ruby>
  )
}

/** 音 and 訓: the conventional marks for the two kinds of reading, with plain names for screen readers. */
export function ReadingMark({ kind, className = '' }: { kind: 'on' | 'kun'; className?: string }) {
  return (
    <span className={className} title={kind === 'on' ? 'On reading (from Chinese)' : 'Kun reading (native Japanese)'}>
      <span aria-hidden>{kind === 'on' ? '音' : '訓'}</span>
      <span className="sr-only">{kind === 'on' ? 'On readings' : 'Kun readings'}</span>
    </span>
  )
}

export function LoadError({ error }: { error: Error }) {
  return (
    <p role="alert" className="text-glass-ink/70 dark:text-glass-paper/70">
      Couldn't load the readings and words. {error.message} Close this and open the kanji again to retry.
    </p>
  )
}

const iconPath = {
  close: 'M6 6l12 12M18 6L6 18',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
}

export function Icon({ name, className = 'size-5' }: { name: keyof typeof iconPath; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={iconPath[name]} />
    </svg>
  )
}

/** Previous / next as small tiles showing the neighbouring kanji, so you can see where you're going. */
export function StepButton({ direction, item, onClick }: { direction: 'prev' | 'next'; item: KanjiItem | undefined; onClick: () => void }) {
  const label = direction === 'prev' ? 'Previous kanji' : 'Next kanji'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!item}
      aria-label={item ? `${label}: ${item.kanji}` : label}
      className="flex h-11 items-center gap-1 rounded-full bg-white/55 px-3 text-glass-ink shadow-[inset_0_1px_0_rgba(255,255,255,.9),0_4px_14px_rgba(0,0,0,.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_4px_14px_rgba(0,0,0,.4)] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus disabled:opacity-30 dark:bg-white/8 dark:text-glass-paper"
    >
      {direction === 'prev' && <Icon name="prev" className="size-4" />}
      <span className="font-kanji text-xl leading-none">{item?.kanji ?? ''}</span>
      {direction === 'next' && <Icon name="next" className="size-4" />}
    </button>
  )
}

export function CloseButton({
  onClose,
  className = '',
  label = 'Close and go back to the grid',
}: {
  onClose: () => void
  className?: string
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className={`flex size-11 items-center justify-center rounded-full bg-white/55 text-glass-ink shadow-[inset_0_1px_0_rgba(255,255,255,.9),0_4px_14px_rgba(0,0,0,.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_4px_14px_rgba(0,0,0,.4)] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus dark:bg-white/8 dark:text-glass-paper ${className}`}
    >
      <Icon name="close" />
    </button>
  )
}
