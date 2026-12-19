import type { KanjiEntry } from '../../types'

// Turning the raw kanji data into what the detail page shows.

export function splitReadings(readings: string): string[] {
  return readings ? readings.split(/,\s*/).filter(Boolean) : []
}

const listFormat = new Intl.ListFormat('en', { type: 'conjunction' })

/** "top hat, animal legs" → "top hat and animal legs", or undefined when there are none. */
export function componentsText(components: string): string | undefined {
  const parts = splitReadings(components)
  return parts.length ? listFormat.format(parts) : undefined
}

/** One reading of one word. A word with two readings (月: つき・がつ, Moon・month) gives two senses. */
export type Sense = { word: string; reading: string; meaning: string }

export function senses(entry: KanjiEntry): Sense[] {
  return entry.words.flatMap(([word, reading, meaning]) => {
    const readings = reading.split('・')
    const meanings = meaning.split('・')
    if (readings.length > 1 && readings.length === meanings.length) {
      return readings.map((r, i) => ({ word, reading: r, meaning: meanings[i] }))
    }
    return [{ word, reading: readings.join('、'), meaning }]
  })
}
