// Plausibility checks that flag products for a human to look at during review.
// They never change data; they only report issues.

import type { Product } from './product';

export interface Issue {
  productId: string;
  code: 'energy-mismatch' | 'sugar-over-carbs' | 'satfat-over-fat' | 'macros-over-weight' | 'nutrient-over-energy' | 'sodium-too-high';
  message: string;
}

/** kcal per gram used on Korean nutrition labels. */
const KCAL_PER_GRAM = { carbs: 4, protein: 4, fat: 9 } as const;

export function checkProduct(product: Product): Issue[] {
  const { id, nutrition: n, serving } = product;
  const issues: Issue[] = [];
  const add = (code: Issue['code'], message: string) => issues.push({ productId: id, code, message });

  if (n.kcal !== null && n.carbs !== null && n.protein !== null && n.fat !== null) {
    const estimate = n.carbs * KCAL_PER_GRAM.carbs + n.protein * KCAL_PER_GRAM.protein + n.fat * KCAL_PER_GRAM.fat;
    // Labels round each value, and fiber or sugar alcohols shift the total, so allow some slack.
    const tolerance = Math.max(30, n.kcal * 0.2);
    if (Math.abs(n.kcal - estimate) > tolerance) {
      add('energy-mismatch', `열량 ${n.kcal}kcal, 탄단지로 계산하면 ${Math.round(estimate)}kcal`);
    }
  }
  // Protein or sugar alone cannot hold more energy (4 kcal/g) than the whole item.
  for (const [key, label] of [['protein', '단백질'], ['sugar', '당류']] as const) {
    const grams = n[key];
    if (n.kcal !== null && grams !== null && grams * 4 > n.kcal + 4) {
      add('nutrient-over-energy', `${label} ${grams}g(${Math.round(grams * 4)}kcal)이 전체 열량 ${n.kcal}kcal보다 큼`);
    }
  }
  if (n.sugar !== null && n.carbs !== null && n.sugar > n.carbs + 0.5) {
    add('sugar-over-carbs', `당류 ${n.sugar}g이 탄수화물 ${n.carbs}g보다 많음`);
  }
  if (n.satFat !== null && n.fat !== null && n.satFat > n.fat + 0.5) {
    add('satfat-over-fat', `포화지방 ${n.satFat}g이 지방 ${n.fat}g보다 많음`);
  }
  if (serving.unit === 'g' && serving.amount !== undefined) {
    const macros = (n.carbs ?? 0) + (n.protein ?? 0) + (n.fat ?? 0);
    if (macros > serving.amount * 1.05) {
      add('macros-over-weight', `탄단지 합 ${macros.toFixed(1)}g이 중량 ${serving.amount}g보다 큼`);
    }
  }
  if (n.sodium !== null && n.sodium > 6000) {
    add('sodium-too-high', `나트륨 ${n.sodium}mg (1회 제공량으로 보기 어려운 값)`);
  }
  return issues;
}

/** Returns product ids that appear more than once. */
export function findDuplicateIds(products: readonly Product[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { id } of products) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}
