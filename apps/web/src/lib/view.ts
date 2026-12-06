// Labels and small formatting helpers shared by pages.

import {
  PROTEIN_SOURCE,
  STORE_TYPES,
  formatNumber,
  getBrand,
  servingText,
  type BrandId,
  type Criteria,
  type MetricId,
  type NutrientKey,
  type Product,
  type ScoreComponent,
} from '@jumeokbap/core';
import { criteriaName, type Selection } from './selection';

/** The protein-source bar, as the lists explain it. */
export const PROTEIN_SOURCE_TEXT = `단백질이 1회 ${PROTEIN_SOURCE.perServing}g 이상, 100kcal당 ${PROTEIN_SOURCE.per100kcal}g 이상`;

/** Why a list has protein sources only, for a goal (or the user's weights) that needs them. */
export function proteinNote(selection: Pick<Selection, 'goal' | 'weights'>): string {
  const subject = selection.weights ? '내 기준은 단백질 비중이 가장 커서' : `${criteriaName(selection)}은`;
  return `${subject} ${PROTEIN_SOURCE_TEXT}인 메뉴만 보여 줘요.`;
}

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

const METRIC_NUTRIENT: Record<MetricId, NutrientKey> = {
  kcal: 'kcal',
  kcalForGain: 'kcal',
  protein: 'protein',
  proteinDensity: 'protein',
  sugar: 'sugar',
  sodium: 'sodium',
  satFat: 'satFat',
};

/** The nutrient shown next to each product in a list: the one the score leans on most. */
export function listedNutrient(criteria: Criteria): NutrientKey {
  const top = criteria.reduce((best, part) => (part.weight > best.weight ? part : best));
  return METRIC_NUTRIENT[top.metric];
}

/** "1팩 기준". Labels that already say 기준 ("100g 기준", per-100 g chicken) are left as they are. */
export const basis = (text: string) => (text.endsWith('기준') ? text : `${text} 기준`);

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

export const SOURCE_LABELS: Record<Product['source']['type'], string> = {
  'brand-site': '브랜드 공식 홈페이지 메뉴',
  'mfds-nutrition-db': '식약처 식품영양성분DB',
  foodqr: '식약처 푸드QR (제품 포장 영양표시)',
  manual: '직접 입력',
};

export function conversionNote(product: Product): string {
  const { serving } = product;
  const total = serving.amount === undefined ? '' : `${formatNumber(serving.amount)}${serving.unit}`;
  if (product.source.type === 'mfds-nutrition-db' && total) return `100${serving.unit}당 영양값을 총중량 ${total}으로 환산했어요.`;
  if (product.source.type === 'foodqr' && total) return `포장에 표시된 총 내용량 ${total} 기준 값이에요.`;
  if (product.source.type === 'brand-site') return `브랜드가 공개한 ${basis(servingText(serving))} 값이에요.`;
  return `${basis(servingText(serving))} 값이에요.`;
}

/** "한 팩의 열량 514kcal로 35/50점, 가장 크게 기여했어요." */
export function bestReason(product: Product, components: ScoreComponent[]): string {
  // Most points in absolute terms: that is what moved the total the most.
  const best = [...components].sort((a, b) => b.points - a.points)[0];
  if (!best) return '';
  return `${basis(product.serving.label)} ${best.name} ${formatNumber(best.value)}${best.unit}로 ${best.points}/${best.maxPoints}점, 점수에 가장 크게 기여했어요.`;
}

export function worstReason(components: ScoreComponent[]): string | null {
  const worst = [...components].sort((a, b) => a.points / a.maxPoints - b.points / b.maxPoints)[0];
  if (!worst || worst.points / worst.maxPoints > 0.5) return null;
  return `가장 아쉬운 항목은 ${worst.name} ${formatNumber(worst.value)}${worst.unit} (${worst.points}/${worst.maxPoints}점)이에요.`;
}
