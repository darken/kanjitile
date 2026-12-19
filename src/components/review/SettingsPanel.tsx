import { useId, type ReactNode } from 'react'
import { resetProgress, updateSettings } from '../../data/srs-store'
import { defaultSettings, type SrsSettings } from '../../srs'
import { BackupSection } from './BackupSection'

const muted = 'text-glass-ink/60 dark:text-glass-paper/60'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glass-focus'
const input = `h-10 w-full rounded-xl bg-white/70 px-3 tabular-nums text-glass-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)] dark:bg-white/8 dark:text-glass-paper dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)] ${focusRing}`

type NumberKey = {
  [K in keyof SrsSettings]: SrsSettings[K] extends number ? K : never
}[keyof SrsSettings]

/** How a number setting is shown: percentages for multipliers, as Anki does. */
type NumberField = { key: NumberKey; label: string; hint: string; unit?: string; percent?: boolean; step?: number }

const daily: NumberField[] = [
  { key: 'newPerDay', label: 'New kanji per day', hint: 'Each brings its meaning card today and its words card on a later day.' },
  { key: 'maxReviewsPerDay', label: 'Most reviews per day', hint: 'Reviews past this wait until tomorrow.' },
]

const advanced: NumberField[] = [
  { key: 'graduatingInterval', label: 'Graduating interval', unit: 'days', hint: 'After Good on the last learning step.' },
  { key: 'easyInterval', label: 'Easy interval', unit: 'days', hint: 'After Easy on a new card.' },
  { key: 'startingEase', label: 'Starting ease', unit: '%', percent: true, step: 5, hint: 'How fast intervals grow. Applies to cards started from now on.' },
  { key: 'easyBonus', label: 'Easy bonus', unit: '%', percent: true, step: 5, hint: 'Extra growth for Easy on a review.' },
  { key: 'hardMultiplier', label: 'Hard interval', unit: '%', percent: true, step: 5, hint: 'Of the current interval, for Hard on a review.' },
  { key: 'intervalModifier', label: 'Interval modifier', unit: '%', percent: true, step: 5, hint: 'Scales every review interval. Lower shows cards more often.' },
  { key: 'lapseMultiplier', label: 'New interval after Again', unit: '%', percent: true, step: 5, hint: 'Of the old interval, at least 1 day.' },
  { key: 'maxInterval', label: 'Maximum interval', unit: 'days', hint: 'No card waits longer than this.' },
]

function Field({ label, hint, children }: { label: string; hint: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      <p className={`text-xs leading-snug ${muted}`}>{hint}</p>
    </div>
  )
}

/** A number box that saves when you leave it or press Enter. Out-of-range values are clamped by the store. */
function NumberInput({ field, settings }: { field: NumberField; settings: SrsSettings }) {
  const value = settings[field.key]
  const shown = field.percent ? Math.round(value * 100) : value
  const save = (text: string) => {
    const parsed = Number(text)
    if (text.trim() === '' || !Number.isFinite(parsed)) return
    updateSettings({ [field.key]: field.percent ? parsed / 100 : parsed })
  }
  return (
    <Field label={field.unit ? `${field.label} (${field.unit})` : field.label} hint={field.hint}>
      {(id) => (
        <input
          id={id}
          // Remount when the saved value changes, so a clamped or reset value shows.
          key={shown}
          type="number"
          inputMode="decimal"
          min={0}
          step={field.step ?? 1}
          defaultValue={shown}
          onBlur={(e) => save(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className={input}
        />
      )}
    </Field>
  )
}

/** Steps in minutes, typed as "1 10" (or "1m 10m"). */
function StepsInput({ name, label, hint, settings }: { name: 'learningSteps' | 'relearningSteps'; label: string; hint: string; settings: SrsSettings }) {
  const shown = settings[name].join(' ')
  const save = (text: string) => {
    const steps = text
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((part) => Number(part.replace(/m$/i, '')))
    if (steps.some((step) => !Number.isFinite(step) || step <= 0)) return
    updateSettings({ [name]: steps })
  }
  return (
    <Field label={`${label} (minutes)`} hint={hint}>
      {(id) => (
        <input
          id={id}
          key={shown}
          type="text"
          inputMode="numeric"
          defaultValue={shown}
          onBlur={(e) => save(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className={input}
        />
      )}
    </Field>
  )
}

const hourFormat = new Intl.DateTimeFormat('en', { hour: 'numeric' })

/** The study settings, folded away under a summary. Changes save as you make them. */
export function SettingsPanel({ settings }: { settings: SrsSettings }) {
  const reset = () => {
    if (window.confirm('Forget every answer? All cards become new again. Favorites and settings stay. This cannot be undone.')) {
      resetProgress()
    }
  }
  return (
    <details className="group rounded-[28px] bg-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_8px_24px_rgba(0,0,0,.06)] backdrop-saturate-[1.6] dark:bg-white/6 dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_10px_30px_rgba(0,0,0,.5)]">
      <summary className={`flex cursor-pointer list-none items-center justify-between rounded-[28px] p-5 ${focusRing}`}>
        <span>
          <span className="block font-semibold">Settings</span>
          <span className={`text-sm ${muted}`}>
            {settings.newPerDay} new kanji a day, up to {settings.maxReviewsPerDay} reviews
          </span>
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-5 transition-transform group-open:rotate-180">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>

      <div className="space-y-8 px-5 pb-6">
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="sr-only">Daily limits</legend>
          {daily.map((field) => (
            <NumberInput key={field.key} field={field} settings={settings} />
          ))}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Cards to study</legend>
          {(['kanji', 'words'] as const).map((kind) => (
            <label key={kind} className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings.kinds[kind]}
                onChange={(e) => updateSettings({ kinds: { ...settings.kinds, [kind]: e.currentTarget.checked } })}
                className={`size-4 accent-glass-ink dark:accent-glass-paper ${focusRing}`}
              />
              <span>{kind === 'kanji' ? 'Meaning: the kanji, asking for its keyword and readings' : 'Words: example words, asking for their readings and meanings'}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-medium">Steps</legend>
          <StepsInput name="learningSteps" label="Learning steps" hint="Delays between answers before a new card graduates." settings={settings} />
          <StepsInput name="relearningSteps" label="Relearning steps" hint="Delays for a review card answered Again." settings={settings} />
          <Field label="New day starts at" hint="Answers before this hour count toward the day before.">
            {(id) => (
              <select
                id={id}
                value={settings.rolloverHour}
                onChange={(e) => updateSettings({ rolloverHour: Number(e.currentTarget.value) })}
                className={input}
              >
                {Array.from({ length: 24 }, (_, hour) => (
                  <option key={hour} value={hour}>
                    {hourFormat.format(new Date(2000, 0, 1, hour))}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-medium">Intervals</legend>
          {advanced.map((field) => (
            <NumberInput key={field.key} field={field} settings={settings} />
          ))}
        </fieldset>

        <div className="border-t border-glass-ink/10 pt-6 dark:border-glass-paper/12">
          <BackupSection />
        </div>

        <div className="flex flex-wrap gap-3 border-t border-glass-ink/10 pt-6 dark:border-glass-paper/12">
          <button
            type="button"
            onClick={() => updateSettings(defaultSettings)}
            className={`h-10 rounded-full bg-white/70 px-4 text-sm font-medium dark:bg-white/10 ${focusRing}`}
          >
            Restore default settings
          </button>
          <button
            type="button"
            onClick={reset}
            className={`h-10 rounded-full px-4 text-sm font-medium text-glass-danger inset-ring inset-ring-glass-danger/40 ${focusRing}`}
          >
            Reset all progress…
          </button>
        </div>
      </div>
    </details>
  )
}
