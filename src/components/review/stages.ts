import type { CardStage } from '../../srs'

// Names and colors for the four card stages, shared by the chart, its legend and the tiles.

export const stages: CardStage[] = ['new', 'learning', 'young', 'mature']

export const stageName: Record<CardStage, string> = {
  new: 'New',
  learning: 'Learning',
  young: 'Young',
  mature: 'Mature',
}

export const stageHint: Record<CardStage, string> = {
  new: 'not answered yet',
  learning: 'on the learning steps',
  young: 'reviewed, interval under 3 weeks',
  mature: 'interval of 3 weeks or more',
}

/** For Tailwind classes (bars, legend swatches). */
export const stageBg: Record<CardStage, string> = {
  new: 'bg-stage-new',
  learning: 'bg-stage-learning',
  young: 'bg-stage-young',
  mature: 'bg-stage-mature',
}

/** For inline styles (the tiles' dots). */
export const stageColor: Record<CardStage, string> = {
  new: 'var(--color-stage-new)',
  learning: 'var(--color-stage-learning)',
  young: 'var(--color-stage-young)',
  mature: 'var(--color-stage-mature)',
}
