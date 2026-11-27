// What the user is looking at, kept entirely in the URL query.

import {
  BRANDS,
  CATEGORIES,
  GOALS,
  KIND_IDS,
  STORE_TYPES,
  getBrand,
  type BrandId,
  type Category,
  type GoalId,
  type KindId,
  type StoreType,
} from '@jumeokbap/core';

export type SearchParams = Record<string, string | string[] | undefined>;

export interface Selection {
  store: StoreType | 'all';
  brand: BrandId | 'all';
  category: Category;
  goal: GoalId;
  recommendedOnly: boolean;
  /** True when the category came from the URL rather than a default. */
  categoryChosen: boolean;
}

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
export const DEFAULT_CATEGORY: Record<StoreType | 'all', Category> = { all: '식사', convenience: '식사', burger: '식사', cafe: '음료', restaurant: '식사' };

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
    recommendedOnly: first(params.rec) === '1',
    categoryChosen,
  };
}

/** A query string for the selection with some fields changed. */
export function toQuery(selection: Selection, change: Partial<Selection> = {}, extra: Record<string, string> = {}): string {
  const next = { ...selection, ...change };
  const query = new URLSearchParams();
  if (next.store !== 'all') query.set('store', next.store);
  if (next.brand !== 'all') query.set('brand', next.brand);
  if (next.categoryChosen || change.category) query.set('category', next.category);
  query.set('goal', next.goal);
  if (next.recommendedOnly) query.set('rec', '1');
  for (const [k, v] of Object.entries(extra)) query.set(k, v);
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
