// Helpers for turning raw source values into per-serving numbers.

import type { NutrientKey, Serving } from './product';

/** Parses a source number such as "1,845.000". Blank or invalid values become null. */
export function parseAmount(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const cleaned = raw.replaceAll(',', '').trim();
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Parses a weight or volume such as "223.000g" or "94.50mL". */
export function parseQuantity(raw: string | null | undefined): { amount: number; unit: Serving['unit'] } | null {
  const match = raw?.trim().match(/^([\d,.]+)\s*(g|ml)$/i);
  if (!match) return null;
  const amount = parseAmount(match[1]);
  if (amount === null || amount <= 0) return null;
  return { amount, unit: match[2]!.toLowerCase() === 'g' ? 'g' : 'mL' };
}

/** Converts a value given per 100 g (or 100 mL) to the amount in a serving of `servingAmount`. */
export function per100ToServing(valuePer100: number | null, servingAmount: number): number | null {
  if (valuePer100 === null) return null;
  return (valuePer100 * servingAmount) / 100;
}

const DECIMALS: Record<NutrientKey, number> = {
  kcal: 0,
  sodium: 0,
  cholesterol: 0,
  protein: 1,
  sugar: 1,
  satFat: 1,
  carbs: 1,
  fat: 1,
  transFat: 1,
};

/** Rounds a nutrient the way it is shown: whole kcal and mg, one decimal for grams. */
export function roundNutrient(key: NutrientKey, value: number | null): number | null {
  if (value === null) return null;
  const factor = 10 ** DECIMALS[key];
  return Math.round(value * factor) / factor;
}
