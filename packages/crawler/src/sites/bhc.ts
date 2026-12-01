// bhc: the menu site reads JSON from /api/v1/web. A product ("뿌링클") has options (순살, 콤보,
// 윙…), each with its photo and nutrition per 100 g ("100g당 함량 기준"). The site gives no
// cooked weight, so these products are per 100 g, like the brand publishes them.

import type { Category, Nutrition, Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import { emptyNutrition, foodCategory, hasCalories, readNumber, siteProduct, todayInKorea, uniqueById } from './common';

const API = 'https://www.bhc.co.kr/api/v1/web';
/** 치킨, 신메뉴, 콜팝, 사이드. Sets ("뿌링클(반)+맛초킹라이스+콜라") are skipped by name. */
const CATEGORIES = [1, 22, 47, 50];
/** Categories whose products are chicken; the rest are sides. */
const CHICKEN_CATEGORIES = new Set([1, 22, 47]);

interface BhcNutrition {
  calories?: string;
  proteins?: string;
  sugars?: string;
  saturatedFat?: string;
  sodium?: string;
  carbs?: string;
  fat?: string;
  cholesterol?: string;
}

export interface BhcProduct {
  productCd: string;
  productNm: string;
  mainImg?: string | null;
  optionList?: { optionNm: string; optionImg?: string | null; optionNutrition?: BhcNutrition | null }[];
}

const clean = (name: string) => name.replace(/\s+/g, ' ').trim();

function readNutrition(n: BhcNutrition): Nutrition {
  return {
    ...emptyNutrition(),
    kcal: readNumber(n.calories),
    protein: readNumber(n.proteins),
    sugar: readNumber(n.sugars),
    satFat: readNumber(n.saturatedFat),
    sodium: readNumber(n.sodium),
    carbs: readNumber(n.carbs),
    fat: readNumber(n.fat),
    cholesterol: readNumber(n.cholesterol),
  };
}

/** One product per option that has nutrition; a set or a sauce is not a menu item to rank. */
export function bhcProducts(detail: BhcProduct, listImage: string | undefined, isChicken: boolean, today: string): Product[] {
  const name = clean(detail.productNm);
  if (name.includes('+') || /소스$/.test(name)) return [];
  const category: Category = isChicken ? '식사' : foodCategory(name);
  const options = detail.optionList ?? [];
  return options.map((option) => {
    const variant = clean(option.optionNm);
    const image = option.optionImg || detail.mainImg || listImage;
    return siteProduct(
      {
        brand: 'bhc',
        name,
        // A product with one option is just the product.
        ...(options.length > 1 && variant && variant !== name ? { variant } : {}),
        category,
        ...(isChicken ? { foodType: '치킨' } : {}),
        label: '100g 기준',
        nutrition: readNutrition(option.optionNutrition ?? {}),
        ...(image ? { image } : {}),
        ref: `bhc:${detail.productCd}`,
      },
      today,
    );
  });
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetchWithRetry(`${API}${path}`, { headers: { accept: 'application/json' } });
  return ((await res.json()) as { body: T }).body;
}

export async function fetchBhcProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const listed = new Map<string, { image?: string; chicken: boolean }>();
  for (const category of CATEGORIES) {
    for (const item of await getJson<{ productCd: string; mainImg?: string | null }[]>(`/categories/${category}/products`)) {
      const seen = listed.get(item.productCd);
      listed.set(item.productCd, {
        ...(item.mainImg ?? seen?.image ? { image: (item.mainImg ?? seen?.image)! } : {}),
        chicken: (seen?.chicken ?? false) || CHICKEN_CATEGORIES.has(category),
      });
    }
  }
  const products: Product[] = [];
  for (const [code, { image, chicken }] of listed) {
    products.push(...bhcProducts(await getJson<BhcProduct>(`/products/${code}`), image, chicken, today));
  }
  if (products.length === 0) throw new Error('bhc 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
