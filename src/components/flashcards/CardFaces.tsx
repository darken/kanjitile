import type { CardKind } from '../../srs'
import type { KanjiEntry } from '../../types'
import { Furigana, KunReading, ReadingMark } from '../kanji-detail/parts'
import { componentsText, senses, splitReadings } from '../kanji-detail/text'

// What each side of the two flashcards shows. Sizes use container units (cqw), so the text
// scales with the card, which scales with the window.

const muted = 'text-glass-ink/55 dark:text-glass-paper/55'

/** The kanji's number, in the corner as on the grid's tiles. */
function Corner({ entry, kind }: { entry: KanjiEntry; kind: CardKind }) {
  return (
    <div className={`flex items-center justify-between px-[8%] pt-[7%] text-[3.6cqw] leading-none font-medium tabular-nums ${muted}`}>
      <span>
        <span className="sr-only">Number </span>
        {entry.id}
      </span>
      <span>{kind === 'kanji' ? 'Meaning' : 'Words'}</span>
    </div>
  )
}

/** The word with the card's kanji at full strength and the rest of it lighter, so the kanji stands out. */
function Word({ word, kanji }: { word: string; kanji: string }) {
  return (
    <>
      {[...word].map((char, i) =>
        char === kanji ? (
          <span key={i}>{char}</span>
        ) : (
          <span key={i} className="text-glass-ink/45 dark:text-glass-paper/45">
            {char}
          </span>
        ),
      )}
    </>
  )
}

export function CardFront({ entry, kind }: { entry: KanjiEntry; kind: CardKind }) {
  return (
    <>
      <Corner entry={entry} kind={kind} />
      {kind === 'kanji' ? (
        <div lang="ja" className="flex flex-1 items-center justify-center font-textbook text-[62cqw] leading-none">
          {entry.kanji}
        </div>
      ) : (
        <ul lang="ja" className="flex flex-1 flex-col items-center justify-center gap-[5cqw] font-kanji text-[13cqw] leading-none">
          {entry.words.map(([word]) => (
            <li key={word}>
              <Word word={word} kanji={entry.kanji} />
            </li>
          ))}
        </ul>
      )}
      <p className={`pb-[7%] text-center text-[3.6cqw] ${muted}`}>Tap to show the answer</p>
    </>
  )
}

export function CardBack({ entry, kind }: { entry: KanjiEntry; kind: CardKind }) {
  return (
    <>
      <Corner entry={entry} kind={kind} />
      <div className="flex flex-1 flex-col justify-center gap-[6cqw] px-[9%] pb-[8%]">
        <div className="flex items-center gap-[5cqw]">
          <span lang="ja" className={`font-textbook leading-none ${kind === 'kanji' ? 'text-[30cqw]' : 'text-[18cqw]'}`}>
            {entry.kanji}
          </span>
          <div className="min-w-0">
            <p className={`font-keyword leading-[1.05] text-balance ${kind === 'kanji' ? 'text-[10cqw]' : 'text-[8cqw]'}`}>{entry.keyword}</p>
            {kind === 'kanji' && componentsText(entry.components) && (
              <p className={`mt-[1.5cqw] text-[4cqw] leading-snug ${muted}`}>Made of {componentsText(entry.components)}.</p>
            )}
          </div>
        </div>
        {kind === 'kanji' ? <Readings entry={entry} /> : <Words entry={entry} />}
      </div>
    </>
  )
}

function Readings({ entry }: { entry: KanjiEntry }) {
  const on = splitReadings(entry.on_reading)
  const kun = splitReadings(entry.kun_reading)
  if (!on.length && !kun.length) return null
  return (
    <dl lang="ja" className="grid grid-cols-[auto_1fr] items-baseline gap-x-[5cqw] gap-y-[3cqw] text-[6.5cqw] leading-snug">
      {on.length > 0 && (
        <>
          <dt>
            <ReadingMark kind="on" className={`font-mincho text-[5cqw] ${muted}`} />
          </dt>
          <dd className="flex flex-wrap gap-x-[4cqw]">
            {on.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </dd>
        </>
      )}
      {kun.length > 0 && (
        <>
          <dt>
            <ReadingMark kind="kun" className={`font-mincho text-[5cqw] ${muted}`} />
          </dt>
          <dd className="flex flex-wrap gap-x-[4cqw]">
            {kun.map((r) => (
              <KunReading key={r} reading={r} />
            ))}
          </dd>
        </>
      )}
    </dl>
  )
}

function Words({ entry }: { entry: KanjiEntry }) {
  return (
    <ul className="space-y-[3.5cqw]">
      {senses(entry).map((sense) => (
        <li key={sense.word + sense.reading} className="grid grid-cols-[minmax(24cqw,auto)_1fr] items-end gap-x-[4cqw]">
          <span lang="ja">
            <Furigana sense={sense} className="text-[8cqw] leading-none" />
          </span>
          <span className="line-clamp-2 pb-[0.5cqw] text-[4.2cqw] leading-snug text-glass-ink/75 dark:text-glass-paper/75">
            {sense.meaning}
          </span>
        </li>
      ))}
    </ul>
  )
}
