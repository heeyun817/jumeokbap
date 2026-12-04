// BBQ: the order site (bbq.co.kr) reads its menu from /api/delivery/menu. Each item has a photo
// and nutrition per 100 g: the values match the public DB's 100 g rows (황금올리브치킨 253 kcal
// here, 254 there). The site gives no cooked weight, so these products are per 100 g.
// Drinks are left out: their values mix per bottle and per 200 mL.

import type { Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import { emptyNutrition, foodCategory, siteProduct, todayInKorea, uniqueById } from './common';

const API = 'https://bbq.co.kr/api/delivery/menu';
/** Categories to read, by name: the chicken list, sides, pizza, and new items. */
const WANTED = /^(신메뉴|치킨|사이드|피자)/;
/** Items listed under this category are chicken; the rest are sides. */
const CHICKEN_CATEGORY = '치킨';

export interface BbqCategory {
  id: number;
  categoryName: string;
}

export interface BbqItem {
  id: number;
  menuName: string;
  menuImageUrl?: string | null;
  nutrient?: { calorie?: number | null; sugars?: number | null; protein?: number | null; saturatedFat?: number | null; natrium?: number | null } | null;
}

/** "[NEW] 쏘이뿜 반마리" → "쏘이뿜", "황금올리브치킨™핫크리스피" → "황금올리브치킨 핫크리스피". */
export function bbqName(raw: string): string {
  return raw
    .replace(/^\s*\[NEW\]\s*/i, '')
    .replace(/™/g, ' ')
    // A half has the same values per 100 g as the whole chicken.
    .replace(/\s*반마리$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** One product per menu item; none when the site lists no calories (or all zeros). */
export function bbqProduct(item: BbqItem, isChicken: boolean, today: string): Product | undefined {
  const n = item.nutrient;
  if (!n || !n.calorie) return undefined;
  const name = bbqName(item.menuName);
  return siteProduct(
    {
      brand: 'bbq',
      name,
      category: isChicken ? '식사' : foodCategory(name),
      ...(isChicken ? { foodType: '치킨' } : {}),
      label: '100g 기준',
      nutrition: { ...emptyNutrition(), kcal: n.calorie, sugar: n.sugars ?? null, protein: n.protein ?? null, satFat: n.saturatedFat ?? null, sodium: n.natrium ?? null },
      ...(item.menuImageUrl ? { image: item.menuImageUrl } : {}),
      ref: `bbq:${item.id}`,
    },
    today,
  );
}

async function getJson<T>(path: string): Promise<T> {
  return (await (await fetchWithRetry(`${API}${path}`, { headers: { accept: 'application/json' } })).json()) as T;
}

export async function fetchBbqProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const categories = (await getJson<BbqCategory[]>('/category')).filter((c) => WANTED.test(c.categoryName));
  const lists = await Promise.all(categories.map(async (c) => ({ category: c, items: await getJson<BbqItem[]>(`/${c.id}`) })));
  const chickenIds = new Set(lists.filter((l) => l.category.categoryName === CHICKEN_CATEGORY).flatMap((l) => l.items.map((i) => i.id)));
  if (chickenIds.size === 0) throw new Error('BBQ 치킨 메뉴를 하나도 읽지 못함');
  const products = lists.flatMap((l) => l.items).flatMap((item) => bbqProduct(item, chickenIds.has(item.id), today) ?? []);
  return uniqueById(products);
}
