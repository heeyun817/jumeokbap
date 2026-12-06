// Goal scores (0-100) and rankings.
//
// A goal is a weighted sum of components. Each component turns one metric into a
// fraction between 0 and 1 with a piecewise-linear curve, then multiplies it by the
// component's weight. Curves differ by category, because 600 kcal is a normal meal
// but a lot for a drink. Values are per serving, as sold.
//
// The same config drives the score breakdown on product pages and the public
// "how scores work" page, so the numbers users see always match the math.

import type { Nutrition, Product } from './product';
import type { Category } from './taxonomy';

export const GOALS = [
  { id: 'weight-loss', name: '체중 감량' },
  { id: 'muscle-gain', name: '근육 증량' },
  { id: 'low-sugar', name: '저당' },
  { id: 'low-sodium', name: '저나트륨' },
  { id: 'high-protein', name: '고단백' },
] as const;
export type GoalId = (typeof GOALS)[number]['id'];

export type MetricId = 'kcal' | 'kcalForGain' | 'protein' | 'proteinDensity' | 'sugar' | 'sodium' | 'satFat';

export interface Metric {
  id: MetricId;
  name: string;
  unit: string;
  /** Nutrients the metric needs. A product missing any of them cannot be scored. */
  needs: (keyof Nutrition)[];
  value: (n: Nutrition) => number;
}

/** [value, fraction] points. Below the first point and above the last, the end fraction holds. */
export type Curve = readonly (readonly [number, number])[];

/** Smallest kcal used when computing protein per 100 kcal. */
export const DENSITY_KCAL_FLOOR = 100;

const PER_CATEGORY = <T>(meal: T, snack: T, drink: T): Record<Category, T> => ({ 식사: meal, 간식: snack, 음료: drink });

export const METRICS: Record<MetricId, Metric & { curve: Record<Category, Curve> }> = {
  kcal: {
    id: 'kcal',
    name: '열량',
    unit: 'kcal',
    needs: ['kcal'],
    value: (n) => n.kcal!,
    curve: PER_CATEGORY<Curve>(
      [[350, 1], [900, 0]],
      [[100, 1], [450, 0]],
      [[20, 1], [400, 0]],
    ),
  },
  kcalForGain: {
    id: 'kcalForGain',
    name: '열량 충분',
    unit: 'kcal',
    needs: ['kcal'],
    value: (n) => n.kcal!,
    curve: PER_CATEGORY<Curve>(
      [[250, 0], [500, 1], [900, 1], [1300, 0]],
      [[100, 0], [200, 1], [450, 1], [700, 0]],
      [[50, 0], [150, 1], [450, 1], [700, 0]],
    ),
  },
  protein: {
    id: 'protein',
    name: '단백질',
    unit: 'g',
    needs: ['protein'],
    value: (n) => n.protein!,
    curve: PER_CATEGORY<Curve>(
      [[5, 0], [35, 1]],
      [[2, 0], [20, 1]],
      [[0, 0], [20, 1]],
    ),
  },
  proteinDensity: {
    id: 'proteinDensity',
    name: '단백질 밀도',
    unit: 'g/100kcal',
    needs: ['protein', 'kcal'],
    // Count anything under 100 kcal as 100 kcal. Otherwise trace protein in a
    // near-zero-calorie item (1 g in a 10 kcal coffee) looks like 10 g/100kcal.
    value: (n) => (n.protein! / Math.max(n.kcal!, DENSITY_KCAL_FLOOR)) * 100,
    curve: PER_CATEGORY<Curve>(
      [[2, 0], [10, 1]],
      [[2, 0], [10, 1]],
      [[2, 0], [10, 1]],
    ),
  },
  sugar: {
    id: 'sugar',
    name: '당류',
    unit: 'g',
    needs: ['sugar'],
    value: (n) => n.sugar!,
    curve: PER_CATEGORY<Curve>(
      [[3, 1], [25, 0]],
      [[2, 1], [25, 0]],
      [[1, 1], [50, 0]],
    ),
  },
  sodium: {
    id: 'sodium',
    name: '나트륨',
    unit: 'mg',
    needs: ['sodium'],
    value: (n) => n.sodium!,
    curve: PER_CATEGORY<Curve>(
      [[400, 1], [1500, 0]],
      [[100, 1], [600, 0]],
      [[20, 1], [300, 0]],
    ),
  },
  satFat: {
    id: 'satFat',
    name: '포화지방',
    unit: 'g',
    needs: ['satFat'],
    value: (n) => n.satFat!,
    curve: PER_CATEGORY<Curve>(
      [[3, 1], [15, 0]],
      [[1, 1], [10, 0]],
      [[0.5, 1], [10, 0]],
    ),
  },
};

/** What a score is made of: metrics and the points each is worth. Weights add up to 100. */
export type Criteria = readonly { metric: MetricId; weight: number }[];

/** Every metric, in the order a criteria editor lists them. */
export const METRIC_IDS = Object.keys(METRICS) as MetricId[];

/** Components and weights per goal. Weights add up to 100. */
export const GOAL_COMPONENTS: Record<GoalId, Criteria> = {
  'weight-loss': [
    { metric: 'kcal', weight: 50 },
    { metric: 'proteinDensity', weight: 30 },
    { metric: 'sugar', weight: 20 },
  ],
  'muscle-gain': [
    { metric: 'protein', weight: 45 },
    { metric: 'kcalForGain', weight: 20 },
    { metric: 'sugar', weight: 20 },
    { metric: 'satFat', weight: 15 },
  ],
  'low-sugar': [
    { metric: 'sugar', weight: 80 },
    { metric: 'kcal', weight: 20 },
  ],
  'low-sodium': [
    { metric: 'sodium', weight: 80 },
    { metric: 'kcal', weight: 20 },
  ],
  'high-protein': [
    { metric: 'protein', weight: 60 },
    { metric: 'proteinDensity', weight: 40 },
  ],
};

/**
 * Criteria from weights a person chose. Weights are relative, so 2:1 means the same as 60:30.
 * They are scaled to points that add up to exactly 100 (largest remainder rounding), and
 * metrics at 0 are left out. Returns null when no metric has any weight.
 */
export function customCriteria(weights: Partial<Record<MetricId, number>>): Criteria | null {
  const picked = METRIC_IDS.flatMap((metric) => {
    const weight = weights[metric] ?? 0;
    return Number.isFinite(weight) && weight > 0 ? [{ metric, weight }] : [];
  });
  const total = picked.reduce((sum, p) => sum + p.weight, 0);
  if (total === 0) return null;
  const parts = picked.map((p) => {
    const exact = (p.weight / total) * 100;
    return { metric: p.metric, weight: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  const short = 100 - parts.reduce((sum, p) => sum + p.weight, 0);
  for (const part of [...parts].sort((a, b) => b.remainder - a.remainder).slice(0, short)) part.weight += 1;
  return parts.filter((p) => p.weight > 0).map(({ metric, weight }) => ({ metric, weight }));
}

const componentsOf = (by: GoalId | Criteria): Criteria => (typeof by === 'string' ? GOAL_COMPONENTS[by] : by);

/**
 * A protein source, after the MFDS "단백질 함유" claim: at least 10% of the 55 g daily value per
 * serving, and 5% of it per 100 kcal (counting under 100 kcal as 100, as protein density does).
 * Black coffee fails both; a big slice of cake has the grams but not per 100 kcal.
 */
export const PROTEIN_SOURCE = { perServing: 5.5, per100kcal: 2.75 } as const;

export function isProteinSource(product: Product): boolean {
  const n = product.nutrition;
  if (n.protein === null || n.kcal === null) return false;
  return n.protein >= PROTEIN_SOURCE.perServing && METRICS.proteinDensity.value(n) >= PROTEIN_SOURCE.per100kcal;
}

const PROTEIN_METRICS: ReadonlySet<MetricId> = new Set(['protein', 'proteinDensity']);

/**
 * Criteria that are mostly about protein rank protein sources only: a muscle-gain list of
 * americanos means nothing. "Mostly" is when the protein metrics together outweigh every other
 * metric: 근육 증량 (45 against at most 20) and 고단백 (100), but not 체중 감량 (30 against 50).
 */
export function needsProteinSource(by: GoalId | Criteria): boolean {
  const parts = componentsOf(by);
  const protein = parts.filter((p) => PROTEIN_METRICS.has(p.metric)).reduce((sum, p) => sum + p.weight, 0);
  return protein > 0 && parts.every((p) => PROTEIN_METRICS.has(p.metric) || p.weight < protein);
}

/** Whether a product belongs in the ranking for a goal (or chosen criteria) at all. */
export function qualifies(product: Product, by: GoalId | Criteria): boolean {
  return !needsProteinSource(by) || isProteinSource(product);
}

/** Reads a curve at `x`, interpolating linearly between points. */
export function evaluateCurve(curve: Curve, x: number): number {
  const first = curve[0];
  const last = curve[curve.length - 1];
  if (!first || !last) throw new Error('empty curve');
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i]!;
    const [x0, y0] = curve[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return last[1];
}

export interface ScoreComponent {
  metric: MetricId;
  name: string;
  value: number;
  unit: string;
  points: number;
  maxPoints: number;
}

export type ScoreResult =
  | { scored: true; score: number; components: ScoreComponent[] }
  | { scored: false; missing: (keyof Nutrition)[] };

/**
 * Scores a product for a goal, or for criteria a person chose. Each component is rounded
 * to whole points and the total is their sum, so a breakdown like "42 + 32 + 8 = 82" always adds up.
 */
export function scoreProduct(product: Product, by: GoalId | Criteria): ScoreResult {
  const n = product.nutrition;
  const parts = componentsOf(by);
  const missing = new Set<keyof Nutrition>();
  for (const { metric } of parts) {
    for (const key of METRICS[metric].needs) if (n[key] === null) missing.add(key);
  }
  if (missing.size > 0) return { scored: false, missing: [...missing] };

  const components = parts.map(({ metric, weight }) => {
    const m = METRICS[metric];
    const value = m.value(n);
    const fraction = evaluateCurve(m.curve[product.category], value);
    return { metric, name: m.name, value, unit: m.unit, points: Math.round(fraction * weight), maxPoints: weight };
  });
  return { scored: true, score: components.reduce((sum, c) => sum + c.points, 0), components };
}

export interface RankedProduct {
  product: Product;
  result: ScoreResult;
  /** Competition rank (1, 1, 3, ...). null when the product cannot be scored. */
  rank: number | null;
}

/**
 * Ranks products for a goal (or chosen criteria), highest score first. Equal scores share a rank.
 * Products that cannot be scored come last, in their original order. Products that do not
 * qualify (a muscle-gain ranking takes protein sources only) are left out.
 * Callers should pass products from a single category.
 */
export function rankProducts(products: readonly Product[], by: GoalId | Criteria): RankedProduct[] {
  const proteinOnly = needsProteinSource(by);
  const results = products
    .filter((product) => !proteinOnly || isProteinSource(product))
    .map((product) => ({ product, result: scoreProduct(product, by) }));
  const scored = results
    .filter((r): r is { product: Product; result: Extract<ScoreResult, { scored: true }> } => r.result.scored)
    .sort((a, b) => b.result.score - a.result.score);
  const unscored = results.filter((r) => !r.result.scored);

  const ranked: RankedProduct[] = [];
  scored.forEach((r, i) => {
    const prev = ranked[i - 1];
    const tied = prev?.result.scored && prev.result.score === r.result.score;
    ranked.push({ ...r, rank: tied ? prev.rank : i + 1 });
  });
  return [...ranked, ...unscored.map((r) => ({ ...r, rank: null }))];
}
