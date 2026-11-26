// Short, factual one-line notes about a product, built from its numbers.
// Strengths and cautions are kept apart so the UI can style them differently.

import type { Product } from './product';

/** MFDS daily reference values (1일 영양성분 기준치). */
export const DAILY_VALUES = {
  kcal: 2000,
  protein: 55,
  sugar: 100,
  sodium: 2000,
  satFat: 15,
  carbs: 324,
  fat: 54,
  cholesterol: 300,
} as const;

/** 1,234 or 12.5: whole numbers without decimals, others with one. */
export function formatNumber(value: number): string {
  return value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

const share = (value: number, daily: number) => Math.round((value / daily) * 100);

export interface ProductNotes {
  strengths: string[];
  cautions: string[];
}

export function describeProduct(product: Product): ProductNotes {
  const n = product.nutrition;
  const meal = product.category === '식사';
  const drink = product.category === '음료';
  const strengths: string[] = [];
  const cautions: string[] = [];

  if (n.protein !== null && n.protein >= (meal ? 20 : 10)) {
    strengths.push(`단백질 ${formatNumber(n.protein)}g, 하루 기준의 ${share(n.protein, DAILY_VALUES.protein)}%`);
  }
  if (n.sugar !== null) {
    if (n.sugar <= (drink ? 1 : 3)) strengths.push(`당류 ${formatNumber(n.sugar)}g, 거의 없음`);
    else if (n.sugar >= 25) cautions.push(`당류 ${formatNumber(n.sugar)}g, 하루 기준의 ${share(n.sugar, DAILY_VALUES.sugar)}%`);
  }
  if (n.sodium !== null) {
    if (n.sodium >= 1000) cautions.push(`나트륨 ${formatNumber(n.sodium)}mg, 하루 기준의 ${share(n.sodium, DAILY_VALUES.sodium)}%`);
    else if (meal && n.sodium <= 500) strengths.push(`식사인데 나트륨 ${formatNumber(n.sodium)}mg으로 낮은 편`);
  }
  if (n.satFat !== null && n.satFat >= 10) {
    cautions.push(`포화지방 ${formatNumber(n.satFat)}g, 하루 기준의 ${share(n.satFat, DAILY_VALUES.satFat)}%`);
  }
  if (n.kcal !== null && !meal && n.kcal >= 500) {
    cautions.push(`${product.serving.label}에 ${formatNumber(n.kcal)}kcal, 식사 한 끼 수준`);
  }
  return { strengths: strengths.slice(0, 3), cautions: cautions.slice(0, 3) };
}
