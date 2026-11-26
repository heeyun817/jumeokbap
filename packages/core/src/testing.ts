// Test helpers. Not exported from the package.

import type { Nutrition, Product } from './product';

export const EMPTY_NUTRITION: Nutrition = {
  kcal: null,
  protein: null,
  sugar: null,
  sodium: null,
  satFat: null,
  carbs: null,
  fat: null,
  transFat: null,
  cholesterol: null,
};

/** A valid product (the Big Mac per 223 g burger) with optional overrides. */
export function makeProduct(overrides: Partial<Omit<Product, 'nutrition'>> & { nutrition?: Partial<Nutrition> } = {}): Product {
  const { nutrition, ...rest } = overrides;
  return {
    id: 'mfds-test-bigmac',
    name: '빅맥',
    category: '식사',
    stores: ['mcdonalds'],
    serving: { label: '1개', amount: 223, unit: 'g' },
    source: { type: 'mfds-nutrition-db', ref: 'test', checkedAt: '2026-11-26' },
    ...rest,
    nutrition: {
      ...EMPTY_NUTRITION,
      kcal: 582,
      protein: 27,
      sugar: 8,
      sodium: 901,
      satFat: 11,
      carbs: 50,
      fat: 31,
      ...nutrition,
    },
  };
}
