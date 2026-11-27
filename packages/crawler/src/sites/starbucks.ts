// 스타벅스: each menu category is JSON at /upload/json/menu/<code>.js with name, photo, and
// nutrition per item (drinks per Tall). The cup size comes from the product detail call.

import type { Nutrition, Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import { emptyNutrition, foodCategory, hasCalories, pause, readNumber, siteProduct, todayInKorea, uniqueById } from './common';

const ORIGIN = 'https://www.starbucks.co.kr';

/** Drink and food category codes from /menu/drink_list.do and /menu/food_list.do. */
const CATEGORY_CODES = [
  'W0000003', 'W0000004', 'W0000005', 'W0000053', 'W0000060', 'W0000061', 'W0000062', 'W0000075',
  'W0000171', 'W0000422', 'W0000013', 'W0000032', 'W0000033', 'W0000054', 'W0000055', 'W0000056',
  'W0000064', 'W0000347',
];
const DRINK_ROOT = 'W0000001';
/** 샌드위치 & 샐러드, 따뜻한 푸드 */
const MEAL_CODES = ['W0000033', 'W0000054'];
const SIZE_NAMES: Record<number, string> = { 8: 'Short', 12: 'Tall', 16: 'Grande', 20: 'Venti' };

export interface StarbucksItem {
  product_CD?: string;
  product_NM?: string;
  f_CATE_CD?: string;
  img_UPLOAD_PATH?: string;
  file_PATH?: string;
  kcal?: string;
  chabo?: string;
  sugars?: string;
  protein?: string;
  fat?: string;
  sat_FAT?: string;
  trans_FAT?: string;
  cholesterol?: string;
  sodium?: string;
  caffeine?: string;
}

/** Cup size from the detail call: { standard: "12", unit: "oz" }. */
export interface StarbucksSize {
  oz: number;
}

export function starbucksNutrition(item: StarbucksItem): Nutrition {
  return {
    ...emptyNutrition(),
    kcal: readNumber(item.kcal),
    carbs: readNumber(item.chabo),
    sugar: readNumber(item.sugars),
    protein: readNumber(item.protein),
    fat: readNumber(item.fat),
    satFat: readNumber(item.sat_FAT),
    transFat: readNumber(item.trans_FAT),
    cholesterol: readNumber(item.cholesterol),
    sodium: readNumber(item.sodium),
  };
}

export function starbucksProduct(item: StarbucksItem, size: StarbucksSize | undefined, today: string): Product | null {
  const name = item.product_NM?.trim();
  if (!name || !item.product_CD) return null;
  const isDrink = (item.f_CATE_CD ?? '').includes(DRINK_ROOT);
  const category = isDrink ? '음료' : MEAL_CODES.some((c) => item.f_CATE_CD?.includes(c)) ? '식사' : foodCategory(name);
  const sizeName = size && SIZE_NAMES[size.oz];
  return siteProduct(
    {
      brand: 'starbucks',
      name,
      ...(isDrink && sizeName ? { variant: sizeName } : {}),
      category,
      ...(isDrink && size ? { size: { amount: Math.round(size.oz * 29.5735), unit: 'mL' as const } } : {}),
      nutrition: starbucksNutrition(item),
      caffeine: readNumber(item.caffeine),
      ...(item.img_UPLOAD_PATH && item.file_PATH ? { image: encodeURI(`${item.img_UPLOAD_PATH}${item.file_PATH}`) } : {}),
      ref: item.product_CD,
    },
    today,
  );
}

async function fetchSize(productCode: string): Promise<StarbucksSize | undefined> {
  try {
    const res = await fetchWithRetry(`${ORIGIN}/menu/productViewAjax.do`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `product_cd=${encodeURIComponent(productCode)}`,
    }, 2);
    const view = ((await res.json()) as { view?: { standard?: string; unit?: string } | null }).view;
    const oz = readNumber(view?.standard);
    // Cups run from Short (8 oz) to Trenta (30 oz); anything else is a data slip (espresso says 75).
    return view?.unit === 'oz' && oz && oz >= 4 && oz <= 32 ? { oz } : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchStarbucksProducts(): Promise<Product[]> {
  const items: StarbucksItem[] = [];
  for (const code of CATEGORY_CODES) {
    try {
      const res = await fetchWithRetry(`${ORIGIN}/upload/json/menu/${code}.js`, {}, 2);
      items.push(...((JSON.parse(await res.text()) as { list?: StarbucksItem[] }).list ?? []));
    } catch {
      // A category without a menu file (section header); skip it.
    }
  }
  if (items.length === 0) throw new Error('스타벅스 메뉴를 하나도 읽지 못함');
  const today = todayInKorea();
  const products: Product[] = [];
  for (const item of items) {
    const isDrink = (item.f_CATE_CD ?? '').includes(DRINK_ROOT);
    const size = isDrink && item.product_CD ? await fetchSize(item.product_CD) : undefined;
    if (isDrink) await pause(150);
    const product = starbucksProduct(item, size, today);
    if (product && hasCalories(product)) products.push(product);
  }
  return uniqueById(products);
}
