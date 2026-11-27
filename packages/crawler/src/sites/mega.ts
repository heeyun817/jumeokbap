// 메가커피: menu lists load from /menu/menu.php, 20 items a page. Each item has an
// optional ICE/HOT label, the photo, the name in <b>, then in its detail box the size
// ("컵용량 : 591ml" or "220g"), "1회 제공량 604kcal", and <li>당류 90.7g</li> lines.

import type { Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import {
  NUTRIENT_NAMES,
  emptyNutrition,
  foodCategory,
  hasCalories,
  pause,
  readCupSize,
  readNumber,
  siteProduct,
  todayInKorea,
  uniqueById,
} from './common';

/** menu_category1: 1 = 음료, 2 = 푸드 */
const DRINKS = 1;
const FOOD = 2;
const MAX_PAGES = 40;

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function parseMegaPage(html: string, category: number, today: string): Product[] {
  const products: Product[] = [];
  for (const item of html.split('<a class="inner_modal_open">').slice(1)) {
    const name = item.match(/<b>([^<]+)<\/b>/)?.[1]?.trim();
    if (!name) continue;
    const label = item.match(/cont_gallery_list_label[^>]*>\s*([^<]*?)\s*</)?.[1];
    const temperature = label === 'ICE' ? 'ICED' : label === 'HOT' ? 'HOT' : undefined;
    const image = item.match(/<img src="(https:\/\/img\.mega-mgccoffee\.com\/[^"]+)"/)?.[1];
    const body = text(item);
    const nutrition = emptyNutrition();
    nutrition.kcal = readNumber(body.match(/1회 제공량\s*([\d.,]+)\s*kcal/)?.[1]);
    let caffeine: number | null = null;
    for (const [, li] of item.matchAll(/<li>([^<]+)<\/li>/g)) {
      const m = li!.trim().match(/^([가-힣]+)\s*([\d.,]+)/);
      const key = m && NUTRIENT_NAMES[m[1]!];
      if (key) nutrition[key] = readNumber(m[2]);
      if (m?.[1] === '카페인') caffeine = readNumber(m[2]);
    }
    const isDrink = category === DRINKS;
    // The size is the box right before "1회 제공량": "컵용량 : 591ml", "220g", or "One size" (unknown).
    const sizeBox = item.match(/<div class="cont_text_inner">\s*([^<]*?)\s*<\/div>\s*<div class="cont_text_inner">\s*1회 제공량/)?.[1] ?? '';
    const amount = isDrink ? readCupSize(sizeBox) : readNumber(sizeBox.match(/^([\d.,]+)\s*g$/)?.[1]);
    products.push(
      siteProduct(
        {
          brand: 'mega',
          name,
          ...(temperature ? { variant: temperature } : {}),
          category: isDrink ? '음료' : foodCategory(name),
          ...(amount ? { size: { amount, unit: isDrink ? ('mL' as const) : ('g' as const) } } : {}),
          nutrition,
          caffeine,
          ...(image ? { image: encodeURI(decodeURI(image)) } : {}),
          ref: image ? image.slice(image.lastIndexOf('/') + 1) : name,
        },
        today,
      ),
    );
  }
  return products;
}

export async function fetchMegaProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const products: Product[] = [];
  for (const category of [DRINKS, FOOD]) {
    const seen = new Set<string>();
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `https://www.mega-mgccoffee.com/menu/menu.php?page=${page}&menu_category1=${category}&menu_category2=${category}&category=&list_checkbox_all=all`;
      const found = parseMegaPage(await (await fetchWithRetry(url)).text(), category, today);
      // Past the last page the site repeats a page or returns nothing.
      const fresh = found.filter((p) => !seen.has(p.source.ref));
      if (fresh.length === 0) break;
      for (const p of fresh) seen.add(p.source.ref);
      products.push(...fresh);
      await pause(300);
    }
  }
  if (products.length === 0) throw new Error('메가커피 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
