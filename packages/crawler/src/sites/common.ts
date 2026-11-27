// Shared pieces for reading products straight from a brand's own menu pages.
// Brand sites list the menu that is on sale now, with photos and nutrition per item,
// so for brands that publish nutrition they replace the public DB.

import type { BrandId, Category, Nutrition, Product, Serving } from '@jumeokbap/core';
import { productId } from '../ids';

/** Nutrition with every value unknown, to fill in from what the site gives. */
export const emptyNutrition = (): Nutrition => ({
  kcal: null,
  protein: null,
  sugar: null,
  sodium: null,
  satFat: null,
  carbs: null,
  fat: null,
  transFat: null,
  cholesterol: null,
});

/** "303kcal", "(33g)", "1,152 mg", "11.1" -> number. Blank or "-" -> null. */
export function readNumber(text: string | null | undefined): number | null {
  if (text === null || text === undefined) return null;
  const m = String(text).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const value = Number(m[0]);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

/** Korean nutrient names on menu pages -> our keys. */
export const NUTRIENT_NAMES: Record<string, keyof Nutrition> = {
  열량: 'kcal',
  칼로리: 'kcal',
  당류: 'sugar',
  단백질: 'protein',
  포화지방: 'satFat',
  나트륨: 'sodium',
  탄수화물: 'carbs',
  지방: 'fat',
  트랜스지방: 'transFat',
  콜레스테롤: 'cholesterol',
};

/** Food that makes a meal; everything else that is not a drink is a snack. */
// (?<!에)스프: "에스프레소" contains 스프.
const MEAL_WORDS = /샌드위치|샌드$|샐러드|브리또|부리또|핫도그|크로크\s?무슈|토스트|파니니|치아바타|퀘사디아|수프|(?<!에)스프|주먹밥|김밥|도시락|리조또|파스타|피자|랩$|밀박스|밀 박스|라이스|덮밥/;

/** Sweets named after a meal shape ("현무암 쿠키 샌드", "피자 마카롱") are still a snack. */
const SNACK_WORDS = /쿠키|크래커|비스킷|마카롱|케이크|초콜릿|젤리|아이스크림/;

export function foodCategory(name: string): Category {
  return MEAL_WORDS.test(name) && !SNACK_WORDS.test(name) ? '식사' : '간식';
}

/** A cup size like "591ml" or "12 oz" -> mL. */
export function readCupSize(text: string | null | undefined): number | undefined {
  if (!text) return undefined;
  const m = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(ml|mL|ML|oz|OZ)/);
  if (!m) return undefined;
  const value = Number(m[1]);
  return /oz/i.test(m[2]!) ? Math.round(value * 29.5735) : value;
}

export interface SiteItem {
  brand: BrandId;
  name: string;
  variant?: string;
  category: Category;
  /** The site's own food type (샌드위치, 샐러드), when the name does not say it. */
  foodType?: string;
  /** Overrides 1잔/1개, e.g. "1회 제공량" when a whole cake is listed per 100g. */
  label?: string;
  /** Cup size in mL for drinks, or weight in g for food, when the site gives one. */
  size?: { amount: number; unit: 'g' | 'mL' };
  nutrition: Nutrition;
  /** mg per serving; brand menus list it next to the nutrients. */
  caffeine?: number | null;
  image?: string;
  /** The site's own product code or page, so the item can be found again. */
  ref: string;
}

/**
 * Clears a value that cannot be true: protein or sugar holding more energy (4 kcal/g) than
 * the whole item. Brand pages have typos (메가초코 마카롱 50g, 235kcal, 단백질 60g), and a
 * typo like that would put a macaron at the top of the protein ranking. An unknown value
 * leaves the product unscored for goals that need it instead.
 */
export function clearImpossible(nutrition: Nutrition): Nutrition {
  const { kcal } = nutrition;
  if (kcal === null) return nutrition;
  // 4 kcal of slack for rounding on small items.
  const tooMuch = (grams: number | null) => grams !== null && grams * 4 > kcal + 4;
  return {
    ...nutrition,
    protein: tooMuch(nutrition.protein) ? null : nutrition.protein,
    sugar: tooMuch(nutrition.sugar) ? null : nutrition.sugar,
  };
}

/** Builds a product; checkedAt is today and is carried over later when nothing changed. */
export function siteProduct(item: SiteItem, today: string): Product {
  const serving: Serving = {
    label: item.label ?? (item.category === '음료' ? '1잔' : '1개'),
    ...(item.size ? { amount: item.size.amount, unit: item.size.unit } : {}),
  };
  return {
    id: productId(item.brand, item.name, item.variant),
    name: item.name,
    ...(item.variant ? { variant: item.variant } : {}),
    category: item.category,
    stores: [item.brand],
    ...(item.foodType ? { foodType: item.foodType } : {}),
    serving,
    nutrition: clearImpossible(item.nutrition),
    ...(item.caffeine !== undefined && item.caffeine !== null ? { caffeine: item.caffeine } : {}),
    ...(item.image ? { image: item.image } : {}),
    source: { type: 'brand-site', ref: item.ref, checkedAt: today },
  };
}

/** A product is worth listing only when the site gave its calories. */
export const hasCalories = (p: Product) => p.nutrition.kcal !== null;

/** Keeps the first product for each id (sites list some items under two categories). */
export function uniqueById(products: readonly Product[]): Product[] {
  const seen = new Set<string>();
  return products.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

/**
 * Brand sites have no update date, so a product keeps last run's checkedAt while its
 * values stay the same. Otherwise every daily run would rewrite every product.
 */
export function keepCheckedDates(products: readonly Product[], previous: readonly Product[]): Product[] {
  const old = new Map(previous.map((p) => [p.id, p]));
  return products.map((p) => {
    const before = old.get(p.id);
    if (!before || before.source.type !== p.source.type) return p;
    const same =
      JSON.stringify(before.nutrition) === JSON.stringify(p.nutrition) &&
      JSON.stringify(before.serving) === JSON.stringify(p.serving);
    return same ? { ...p, source: { ...p.source, checkedAt: before.source.checkedAt } } : p;
  });
}

export const todayInKorea = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
