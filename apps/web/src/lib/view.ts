// Labels and small formatting helpers shared by pages.

import {
  STORE_TYPES,
  formatNumber,
  getBrand,
  type BrandId,
  type GoalId,
  type NutrientKey,
  type Product,
  type ScoreComponent,
} from '@jumeokbap/core';
import type { Selection } from './selection';

export const NUTRIENT_ROWS: readonly { key: NutrientKey; label: string; unit: string }[] = [
  { key: 'kcal', label: '열량', unit: 'kcal' },
  { key: 'protein', label: '단백질', unit: 'g' },
  { key: 'sugar', label: '당류', unit: 'g' },
  { key: 'sodium', label: '나트륨', unit: 'mg' },
  { key: 'satFat', label: '포화지방', unit: 'g' },
  { key: 'carbs', label: '탄수화물', unit: 'g' },
  { key: 'fat', label: '지방', unit: 'g' },
  { key: 'transFat', label: '트랜스지방', unit: 'g' },
  { key: 'cholesterol', label: '콜레스테롤', unit: 'mg' },
];

/** The nutrient shown next to each product in a list, per goal. */
export const GOAL_METRIC: Record<GoalId, NutrientKey> = {
  'weight-loss': 'kcal',
  'muscle-gain': 'protein',
  'low-sugar': 'sugar',
  'low-sodium': 'sodium',
  'high-protein': 'protein',
};

export function nutrientText(product: Product, key: NutrientKey): string {
  const row = NUTRIENT_ROWS.find((r) => r.key === key)!;
  const value = product.nutrition[key];
  return value === null ? `${row.label} 정보 없음` : `${row.label} ${formatNumber(value)}${row.unit}`;
}

export const brandName = (id: string) => getBrand(id as BrandId).name;

export function scopeLabel(selection: Selection): string {
  if (selection.brand !== 'all') return `${STORE_TYPES[selection.store as keyof typeof STORE_TYPES]} / ${brandName(selection.brand)}`;
  if (selection.store !== 'all') return STORE_TYPES[selection.store];
  return '전체 매장';
}

/** Illustration used when a product has no photo. */
export function artFor(product: Product): string {
  const name = product.name;
  const store = getBrand(product.stores[0]!).storeType;
  if (product.category === '음료') {
    if (/티|차|tea/i.test(name)) return '/art/tea.png';
    if (/오트/.test(name)) return '/art/oat.png';
    if (/라떼|우유|밀크|초코|코코아/.test(name)) return '/art/milk.png';
    if (/주스|에이드|스무디|레몬|자몽|유자/.test(name)) return '/art/citrus.png';
    return '/art/coffee.png';
  }
  if (product.category === '식사') {
    if (store === 'burger' || /버거/.test(name)) return '/art/burger.png';
    if (/김밥|삼각|주먹밥/.test(name)) return '/art/riceball.png';
    return '/art/bento.png';
  }
  return /달걀|계란/.test(name) ? '/art/eggs.png' : '/art/oat.png';
}

export const SOURCE_LABELS: Record<Product['source']['type'], string> = {
  'mfds-nutrition-db': '식약처 식품영양성분DB',
  foodqr: '식약처 푸드QR (제품 포장 영양표시)',
  manual: '직접 입력',
};

export function conversionNote(product: Product): string {
  const total = `${formatNumber(product.serving.amount)}${product.serving.unit}`;
  if (product.source.type === 'mfds-nutrition-db') return `100${product.serving.unit}당 영양값을 총중량 ${total}으로 환산했어요.`;
  if (product.source.type === 'foodqr') return `포장에 표시된 총 내용량 ${total} 기준 값이에요.`;
  return `${product.serving.label} ${total} 기준 값이에요.`;
}

/** "한 팩의 열량 514kcal로 35/50점, 가장 크게 기여했어요." */
export function bestReason(product: Product, components: ScoreComponent[]): string {
  // Most points in absolute terms: that is what moved the total the most.
  const best = [...components].sort((a, b) => b.points - a.points)[0];
  if (!best) return '';
  return `${product.serving.label} 기준 ${best.name} ${formatNumber(best.value)}${best.unit}로 ${best.points}/${best.maxPoints}점, 점수에 가장 크게 기여했어요.`;
}

export function worstReason(components: ScoreComponent[]): string | null {
  const worst = [...components].sort((a, b) => a.points / a.maxPoints - b.points / b.maxPoints)[0];
  if (!worst || worst.points / worst.maxPoints > 0.5) return null;
  return `가장 아쉬운 항목은 ${worst.name} ${formatNumber(worst.value)}${worst.unit} (${worst.points}/${worst.maxPoints}점)이에요.`;
}
