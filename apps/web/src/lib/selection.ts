// What the user is looking at, kept entirely in the URL query.

import {
  BRANDS,
  CATEGORIES,
  GOALS,
  GOAL_COMPONENTS,
  KIND_IDS,
  STORE_TYPES,
  customCriteria,
  getBrand,
  type BrandId,
  type Category,
  type Criteria,
  type GoalId,
  type KindId,
  type StoreType,
} from '@jumeokbap/core';
import { CUSTOM_NAME, formatWeights, parseWeights, type Weights } from './weights';

export type SearchParams = Record<string, string | string[] | undefined>;

export interface Selection {
  store: StoreType | 'all';
  brand: BrandId | 'all';
  category: Category;
  goal: GoalId;
  /** True when the category came from the URL rather than a default. */
  categoryChosen: boolean;
  /** Weights the user chose instead of the goal's own (?w=). */
  weights: Weights | null;
  /** Product ids picked for comparison (?cmp=), at most COMPARE_MAX. */
  compare: string[];
}

/** How many products fit side by side on the compare page. */
export const COMPARE_MAX = 4;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const isStore = (v: string | undefined): v is StoreType => v !== undefined && v in STORE_TYPES;
const isBrand = (v: string | undefined): v is BrandId => BRANDS.some((b) => b.id === v);
const isCategory = (v: string | undefined): v is Category => CATEGORIES.includes(v as Category);
const isGoal = (v: string | undefined): v is GoalId => GOALS.some((g) => g.id === v);
export const isKind = (v: string | undefined): v is KindId => KIND_IDS.includes(v as KindId);
/** The kind in the URL (?kind=protein-drink), when browsing by kind of product. */
export const kindParam = (params: SearchParams): KindId | undefined => {
  const v = first(params.kind);
  return isKind(v) ? v : undefined;
};

/** The category a store type is mostly about, used until the user picks one. */
export const DEFAULT_CATEGORY: Record<StoreType | 'all', Category> = { all: '식사', convenience: '식사', burger: '식사', cafe: '음료', restaurant: '식사', pizza: '식사', chicken: '식사', bakery: '간식' };

function parseCompare(value: string | undefined): string[] {
  if (!value) return [];
  return [...new Set(value.split('.').filter((id) => /^[a-z0-9-]{1,64}$/.test(id)))].slice(0, COMPARE_MAX);
}

export function parseSelection(params: SearchParams): Selection {
  const brandParam = first(params.brand);
  const brand = isBrand(brandParam) ? brandParam : 'all';
  const storeParam = first(params.store);
  let store: Selection['store'] = isStore(storeParam) ? storeParam : 'all';
  if (brand !== 'all') store = getBrand(brand).storeType;
  const categoryParam = first(params.category);
  const categoryChosen = isCategory(categoryParam);
  const goalParam = first(params.goal);
  return {
    store,
    brand,
    category: categoryChosen ? categoryParam : DEFAULT_CATEGORY[store],
    goal: isGoal(goalParam) ? goalParam : 'weight-loss',
    categoryChosen,
    weights: parseWeights(first(params.w)),
    compare: parseCompare(first(params.cmp)),
  };
}

/** What scores are made of: the user's own weights, or else the goal's. */
export function criteriaOf(selection: Pick<Selection, 'goal' | 'weights'>): Criteria {
  return (selection.weights && customCriteria(selection.weights)) || GOAL_COMPONENTS[selection.goal];
}

export function criteriaName(selection: Pick<Selection, 'goal' | 'weights'>): string {
  return selection.weights ? CUSTOM_NAME : GOALS.find((g) => g.id === selection.goal)!.name;
}

/** Adds the product to the comparison, or takes it out if it is already there. */
export function toggleCompare(compare: readonly string[], id: string): string[] {
  if (compare.includes(id)) return compare.filter((x) => x !== id);
  return compare.length >= COMPARE_MAX ? [...compare] : [...compare, id];
}

/** The part of the query every page carries along: goal, chosen weights, and the comparison. */
function setScoring(query: URLSearchParams, next: Pick<Selection, 'goal' | 'weights' | 'compare'>) {
  query.set('goal', next.goal);
  if (next.weights) query.set('w', formatWeights(next.weights));
  if (next.compare.length > 0) query.set('cmp', next.compare.join('.'));
}

/** A query string for the selection with some fields changed. Empty `extra` values are left out. */
export function toQuery(selection: Selection, change: Partial<Selection> = {}, extra: Record<string, string> = {}): string {
  const next = { ...selection, ...change };
  const query = new URLSearchParams();
  if (next.store !== 'all') query.set('store', next.store);
  if (next.brand !== 'all') query.set('brand', next.brand);
  if (next.categoryChosen || change.category) query.set('category', next.category);
  for (const [k, v] of Object.entries(extra)) if (v) query.set(k, v);
  setScoring(query, next);
  return `?${query}`;
}

/** A query for pages outside store browsing (a product, the comparison): only what carries over. */
export function scoringQuery(
  selection: Pick<Selection, 'goal' | 'weights' | 'compare'>,
  change: Partial<Pick<Selection, 'goal' | 'weights' | 'compare'>> = {},
  extra: Record<string, string> = {},
): string {
  const query = new URLSearchParams(extra);
  setScoring(query, { ...selection, ...change });
  return `?${query}`;
}

/** Switching store type resets the brand and, unless chosen, the category. */
export function storeChange(selection: Selection, store: Selection['store']): Partial<Selection> {
  return {
    store,
    brand: 'all',
    ...(selection.categoryChosen ? {} : { category: DEFAULT_CATEGORY[store] }),
  };
}
