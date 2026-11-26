// MFDS FoodQR (푸드QR): package label data looked up by barcode.

import type { Nutrition, NutrientKey } from '@jumeokbap/core';
import { roundNutrient } from '@jumeokbap/core';
import { fetchAllPages } from '../http';

const BASE = 'https://apis.data.go.kr/1471000/FoodQrInfoService02';

export interface FoodQrListItem {
  BRCD_NO: string;
  PRDCT_NM: string;
  BZENTY_NM?: string;
  CTV?: string;
  VER_NO?: string;
  LAST_MDFCN_DT?: string;
}

export interface FoodQrNutrientRow {
  BRCD_NO: string;
  VER_NO?: string;
  NTRTN_INDCT_CD?: string;
  NTRTN_INDCT_TCT?: string;
  NTRTN_INDCT_TCD?: string;
  NIRWMT_NM: string;
  CTA?: string | null;
  IGRD_UCD?: string | null;
  LAST_MDFCN_DT?: string;
}

export function fetchFoodQrList(key: string): Promise<FoodQrListItem[]> {
  return fetchAllPages<FoodQrListItem>(`${BASE}/getFoodQrProdList02`, key, {});
}

export function fetchFoodQrNutrients(key: string, barcode: string): Promise<FoodQrNutrientRow[]> {
  return fetchAllPages<FoodQrNutrientRow>(`${BASE}/getFoodQrProdNsd02`, key, { brcd_no: barcode });
}

/** FoodQR stores 14-digit barcodes; retail sites usually show 13. */
export const toBarcode14 = (barcode: string) => barcode.padStart(14, '0');

/** Name key for matching: no store prefix like "도)", no spaces or brackets, lowercase. */
export const matchKey = (name: string) => name.replace(/^[^)]*\)/, '').replace(/[\s()[\]&]/g, '').toLowerCase();

/**
 * Finds the FoodQR entry for a retail product. Exact barcode first; otherwise the same
 * name with the same GS1 company prefix (first 8 of 14 digits), because retail sites
 * often list a different barcode than the one registered for the same product.
 */
export function findFoodQrMatch(
  barcode: string,
  name: string,
  list: readonly FoodQrListItem[],
): FoodQrListItem | undefined {
  const code = toBarcode14(barcode);
  const exact = list.find((x) => x.BRCD_NO === code);
  if (exact) return exact;
  const key = matchKey(name);
  return list
    .filter((x) => matchKey(x.PRDCT_NM) === key && x.BRCD_NO.slice(0, 8) === code.slice(0, 8))
    .sort((a, b) => Number(b.VER_NO ?? 0) - Number(a.VER_NO ?? 0))[0];
}

const NUTRIENT_NAMES: Record<string, NutrientKey> = {
  열량: 'kcal',
  단백질: 'protein',
  당류: 'sugar',
  나트륨: 'sodium',
  포화지방: 'satFat',
  탄수화물: 'carbs',
  지방: 'fat',
  트랜스지방: 'transFat',
  콜레스테롤: 'cholesterol',
};

const MG_NUTRIENTS = new Set<NutrientKey>(['sodium', 'cholesterol']);

export interface LabelNutrition {
  nutrition: Nutrition;
  /** The amount the values describe after scaling: the whole package. */
  serving: { amount: number; unit: 'g' | 'mL' };
  updated: string;
}

const num = (v: string | null | undefined) => {
  const n = Number(String(v ?? '').replaceAll(',', ''));
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : n;
};

/**
 * Turns label rows (one per nutrient) into whole-package nutrition. Uses the latest
 * label version. Labels "per total content" are used as is; labels per 100 g or per
 * portion are scaled up using the package size from the product list.
 */
export function labelToNutrition(rows: readonly FoodQrNutrientRow[], packageSize?: string): LabelNutrition | null {
  if (rows.length === 0) return null;
  const latest = Math.max(...rows.map((r) => Number(r.VER_NO ?? 0)));
  const label = rows.filter((r) => Number(r.VER_NO ?? 0) === latest);
  const first = label[0]!;

  const basisAmount = num(first.NTRTN_INDCT_TCT);
  const basisUnit = /ml/i.test(first.NTRTN_INDCT_TCD ?? '') ? 'mL' : 'g';
  const total = packageSize?.match(/^([\d,.]+)\s*(g|ml)$/i);
  const totalAmount = total ? num(total[1]) : null;

  let factor: number;
  let amount: number;
  if ((first.NTRTN_INDCT_CD ?? '').includes('총')) {
    if (!basisAmount) return null;
    factor = 1;
    amount = basisAmount;
  } else if (basisAmount && totalAmount) {
    factor = totalAmount / basisAmount;
    amount = totalAmount;
  } else {
    return null;
  }

  const nutrition: Nutrition = {
    kcal: null, protein: null, sugar: null, sodium: null, satFat: null,
    carbs: null, fat: null, transFat: null, cholesterol: null,
  };
  for (const row of label) {
    const key = NUTRIENT_NAMES[row.NIRWMT_NM.trim()];
    const value = num(row.CTA);
    if (!key || value === null) continue;
    let scaled = value * factor;
    if (MG_NUTRIENTS.has(key) && row.IGRD_UCD === 'g') scaled *= 1000;
    if (!MG_NUTRIENTS.has(key) && row.IGRD_UCD === 'mg') scaled /= 1000;
    nutrition[key] = roundNutrient(key, scaled);
  }
  return { nutrition, serving: { amount, unit: basisUnit }, updated: (first.LAST_MDFCN_DT ?? '').slice(0, 10) };
}
