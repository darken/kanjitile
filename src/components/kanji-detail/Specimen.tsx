import { CloseButton, Furigana, KunReading, LoadError, ReadingMark, StepButton, type DetailProps } from './parts'
import { componentsText, senses, splitReadings } from './text'

const muted = 'text-glass-ink/55 dark:text-glass-paper/55'

/** The same kanji in three typefaces: the shapes differ, and learners need to read all of them. */
const faces = [
  { name: 'Textbook', className: 'font-textbook' },
  { name: 'Serif', className: 'font-mincho' },
  { name: 'Sans', className: 'font-kanji' },
]

/**
 * Specimen: the kanji as large as the screen allows, in the textbook form taught for handwriting,
 * like a type specimen. The facts sit beside it as plain text rather than in cards.
 */
export function Specimen({ item, entry, error, prev, next, onPrev, onNext, onClose }: DetailProps) {
  const on = entry ? splitReadings(entry.on_reading) : []
  const kun = entry ? splitReadings(entry.kun_reading) : []
  const builtFrom = entry && componentsText(entry.components)

  return (
    <div className="mx-auto min-h-full max-w-6xl px-5 pb-16 sm:px-10">
      {/* Pinned, so Close and prev/next stay in reach while you scroll. The fade lets content slide under it. */}
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between bg-linear-to-b from-glass-backdrop from-70% to-glass-backdrop/0 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-6 sm:-mx-10 sm:px-10 sm:pt-8 dark:from-glass-backdrop-dark dark:to-glass-backdrop-dark/0">
        <CloseButton onClose={onClose} />
        <div className="flex gap-2">
          <StepButton direction="prev" item={prev} onClick={onPrev} />
          <StepButton direction="next" item={next} onClick={onNext} />
        </div>
      </div>

      {/*
        Phones: one column (tile, facts, words).
        From 640px: the tile and the facts side by side, the words across the full width below,
        where their meanings have room.
        From 768px: the words move up under the facts, beside the tile.
      */}
      <div className="mt-2 grid gap-x-8 gap-y-10 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[auto_1fr] md:gap-x-16">
        {/* Capped so the tile never outgrows the screen; 60dvh keeps it and the typeface row in view on short windows. */}
        <figure className="mx-auto w-full max-w-[min(28rem,60dvh)] sm:mx-0 md:row-span-2">
          <div className="@container relative aspect-square rounded-[44px] bg-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_20px_50px_rgba(0,0,0,.07)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_20px_50px_rgba(0,0,0,.5)] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[88px] dark:bg-white/6">
            {/* Number in the corner, as on the grid's tiles */}
            <span className="absolute top-[7%] left-[8%] text-[5.4cqw] leading-none font-medium text-glass-ink/60 tabular-nums dark:text-glass-paper/60">
              <span className="sr-only">Number </span>
              {item.id}
            </span>
            <span lang="ja" className="absolute inset-0 flex items-center justify-center font-textbook text-[74cqw] leading-none">
              <a target="_blank" href={`https://jisho.org/search/${item.kanji}%20%23kanji`}>{item.kanji}</a>
            </span>
          </div>
          <figcaption className="mt-6 grid grid-cols-3 text-center">
            {faces.map((face) => (
              <div key={face.name}>
                <span lang="ja" className={`block text-4xl leading-tight ${face.className}`}>
                  {item.kanji}
                </span>
                <span className={`text-sm ${muted}`}>{face.name}</span>
              </div>
            ))}
          </figcaption>
        </figure>

        <div className="max-w-xl sm:pt-2 md:pt-4">
          <h1 className="min-h-[1.1em] font-keyword text-5xl leading-[1.05] tracking-[-0.01em] text-balance sm:text-6xl">
            <a target="_blank" href={`https://wordnik.com/words/${entry?.keyword}`}>{entry?.keyword}</a>
          </h1>
          {builtFrom && <p className={`mt-4 text-lg leading-relaxed ${muted}`}>Made of {builtFrom}.</p>}

          {error && (
            <div className="mt-10">
              <LoadError error={error} />
            </div>
          )}

          {entry && (on.length > 0 || kun.length > 0) && (
            <dl lang="ja" className="mt-10 grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-4">
              {on.length > 0 && (
                <>
                  <dt>
                    <ReadingMark kind="on" className={`font-mincho text-xl ${muted}`} />
                  </dt>
                  <dd className="flex flex-wrap gap-x-5 gap-y-1 text-2xl">
                    {on.map((r) => (
                      <span key={r}>{r}</span>
                    ))}
                  </dd>
                </>
              )}
              {kun.length > 0 && (
                <>
                  <dt>
                    <ReadingMark kind="kun" className={`font-mincho text-xl ${muted}`} />
                  </dt>
                  <dd className="flex flex-wrap gap-x-5 gap-y-1 text-2xl">
                    {kun.map((r) => (
                      <KunReading key={r} reading={r} />
                    ))}
                  </dd>
                </>
              )}
            </dl>
          )}
        </div>

        {entry && (
          <section aria-label="Words" className="max-w-xl sm:col-span-2 md:col-span-1 md:col-start-2">
            <ul className="space-y-5">
              {senses(entry).map((sense) => (
                <li key={sense.word + sense.reading} className="grid grid-cols-[minmax(7rem,auto)_1fr] items-end gap-x-6">
                  <span lang="ja">
                    <Furigana sense={sense} className="text-3xl leading-none" />
                  </span>
                  <span className="pb-0.5 text-base leading-snug text-glass-ink/75 dark:text-glass-paper/75">{sense.meaning}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
