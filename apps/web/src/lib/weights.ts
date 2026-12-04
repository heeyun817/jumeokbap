// Score weights a person chose, kept in the URL as ?w=kcal-50.sugar-20.
// Used in the browser too, so it imports only core's scoring module (not zod and the rest).

import { GOAL_COMPONENTS, GOALS, METRIC_IDS, customCriteria, type Criteria, type GoalId, type MetricId } from '@jumeokbap/core/scoring';

export type Weights = Partial<Record<MetricId, number>>;

export const WEIGHT_MAX = 100;
export const WEIGHT_STEP = 5;

/** What each metric rewards, in words a person picking weights understands. */
export const METRIC_LABELS: Record<MetricId, { name: string; hint: string }> = {
  kcal: { name: '열량 낮음', hint: '열량이 적을수록 높은 점수' },
  kcalForGain: { name: '열량 충분', hint: '든든한 열량이면 만점, 너무 적거나 많으면 감점' },
  protein: { name: '단백질 양', hint: '단백질이 많을수록 높은 점수' },
  proteinDensity: { name: '단백질 밀도', hint: '100kcal당 단백질이 많을수록 높은 점수' },
  sugar: { name: '당류 낮음', hint: '당류가 적을수록 높은 점수' },
  sodium: { name: '나트륨 낮음', hint: '나트륨이 적을수록 높은 점수' },
  satFat: { name: '포화지방 낮음', hint: '포화지방이 적을수록 높은 점수' },
};

/** Weights from the URL. Unknown metrics and bad numbers are dropped; null when nothing is left. */
export function parseWeights(value: string | undefined): Weights | null {
  if (!value) return null;
  const weights: Weights = {};
  for (const part of value.split('.')) {
    const match = /^([a-zA-Z]+)-(\d{1,3})$/.exec(part);
    if (match && METRIC_IDS.includes(match[1] as MetricId)) weights[match[1] as MetricId] = Math.min(WEIGHT_MAX, Number(match[2]));
  }
  return customCriteria(weights) ? weights : null;
}

export function formatWeights(weights: Weights): string {
  return METRIC_IDS.filter((m) => (weights[m] ?? 0) > 0)
    .map((m) => `${m}-${weights[m]}`)
    .join('.');
}

export const goalWeights = (goal: GoalId): Weights => Object.fromEntries(GOAL_COMPONENTS[goal].map((c) => [c.metric, c.weight]));

const sameCriteria = (a: Criteria, b: Criteria) =>
  a.length === b.length && a.every((part) => b.some((other) => other.metric === part.metric && other.weight === part.weight));

/** The goal these weights add up to, if any. Picking a goal's own weights is just that goal. */
export function goalOfWeights(weights: Weights): GoalId | undefined {
  const criteria = customCriteria(weights);
  return criteria ? GOALS.find((g) => sameCriteria(GOAL_COMPONENTS[g.id], criteria))?.id : undefined;
}

export const CUSTOM_NAME = '내 기준';
