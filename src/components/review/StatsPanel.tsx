import { dayNumber, dayStart, type SrsSettings, type SrsStats } from '../../srs'
import { stageBg, stageHint, stageName, stages } from './stages'

const muted = 'text-glass-ink/60 dark:text-glass-paper/60'
const panel =
  'rounded-[28px] bg-white/45 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.9),inset_0_0_0_1px_rgba(255,255,255,.5),0_8px_24px_rgba(0,0,0,.06)] backdrop-saturate-[1.6] dark:bg-white/6 dark:shadow-[inset_0_1px_0_rgba(255,255,255,.16),inset_0_0_0_1px_rgba(255,255,255,.07),0_10px_30px_rgba(0,0,0,.5)]'

const number = new Intl.NumberFormat('en')
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' })

type Props = {
  stats: SrsStats
  /** Cards still to answer today: learning and review, and new. */
  dueToday: number
  newToday: number
  settings: SrsSettings
  now: number
}

/** Today's numbers, the cards by stage, and the reviews due this week. */
export function StatsPanel({ stats, dueToday, newToday, settings, now }: Props) {
  const retention = stats.retention === undefined ? '–' : `${Math.round(stats.retention * 100)}%`
  return (
    <section aria-label="Statistics" className="grid gap-4 md:grid-cols-2">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:col-span-2">
        <Tile label="Due today" value={number.format(dueToday)} />
        <Tile label="New today" value={number.format(newToday)} />
        <Tile label="Streak" value={stats.streak === 1 ? '1 day' : `${number.format(stats.streak)} days`} />
        <Tile label="Retention, 30 days" value={retention} title="Reviews answered with Hard, Good or Easy rather than Again" />
      </dl>
      <StageBar stats={stats} />
      <Forecast forecast={stats.forecast} settings={settings} now={now} />
    </section>
  )
}

function Tile({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className={panel} title={title}>
      <dt className={`text-sm ${muted}`}>{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight">{value}</dd>
    </div>
  )
}

/** One whole (every card) split by stage: a thin segmented bar, with the legend carrying the counts. */
function StageBar({ stats }: { stats: SrsStats }) {
  const shown = stages.filter((stage) => stats.stages[stage] > 0)
  return (
    <div className={panel}>
      <h2 className="font-semibold">Cards</h2>
      <p className={`text-sm ${muted}`}>
        {number.format(stats.kanjiStarted)} of {number.format(stats.kanjiCount)} kanji started, {number.format(stats.total)} cards in all
      </p>
      <div className="mt-4 flex h-2 gap-0.5" aria-hidden>
        {shown.map((stage) => (
          <div
            key={stage}
            className={`h-full min-w-1 rounded-full ${stageBg[stage]}`}
            style={{ flexGrow: stats.stages[stage] }}
            title={`${stageName[stage]}: ${number.format(stats.stages[stage])}`}
          />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {stages.map((stage) => (
          <li key={stage} className="flex items-baseline gap-2" title={stageHint[stage]}>
            <span aria-hidden className={`size-2.5 shrink-0 translate-y-px rounded-full ${stageBg[stage]}`} />
            <span>{stageName[stage]}</span>
            <span className={`ml-auto tabular-nums ${muted}`}>
              {number.format(stats.stages[stage])}
              <span className="sr-only"> cards, {stageHint[stage]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Cards due on each of the next seven days: columns with the count on each cap, and a table for screen readers. */
function Forecast({ forecast, settings, now }: { forecast: number[]; settings: SrsSettings; now: number }) {
  const today = dayNumber(now, settings.rolloverHour)
  const max = Math.max(1, ...forecast)
  const days = forecast.map((count, i) => ({
    count,
    name: i === 0 ? 'Today' : weekday.format(new Date(dayStart(today + i, settings.rolloverHour))),
  }))
  return (
    <div className={panel}>
      <h2 className="font-semibold">Due this week</h2>
      <p className={`text-sm ${muted}`}>Cards already started, by the day they come back</p>
      <div aria-hidden className="mt-4 grid h-36 grid-cols-7 items-end gap-1 border-b border-glass-ink/10 dark:border-glass-paper/12">
        {days.map((day) => (
          <div key={day.name} className="flex h-full flex-col items-center justify-end" title={`${day.name}: ${day.count}`}>
            <span className={`mb-1 text-xs tabular-nums ${muted}`}>{day.count > 0 ? number.format(day.count) : ''}</span>
            <div className="w-full max-w-6 rounded-t-[4px] bg-stage-new" style={{ height: `${(day.count / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div aria-hidden className={`mt-1.5 grid grid-cols-7 gap-1 text-center text-xs ${muted}`}>
        {days.map((day) => (
          <span key={day.name}>{day.name}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Cards due each day this week</caption>
        <tbody>
          {days.map((day) => (
            <tr key={day.name}>
              <th scope="row">{day.name}</th>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
