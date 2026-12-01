// 이디야: menu lists load in pages from /inc/ajax_brand.php. Each <li> carries the name
// ("(L) ICED 바닐라빈 딥라떼"), the photo, nutrition as <dt>칼로리</dt><dd>(303kcal)</dd>,
// and the size ("컵용량 : 520ml" for drinks, "중량 : 80g" for bakery).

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

const ORIGIN = 'https://www.ediya.com';
/** 7 = 음료, 8 = 베이커리 */
const DRINKS = 7;
const BAKERY = 8;
const MAX_PAGES = 100;

/** Drink-list items without a cup size that are desserts, not drinks. */
const DESSERT_IN_DRINKS = /아이스크림|소프트|빙$|빙수|스무디볼|아포가토/;

/**
 * The drink list also holds toppings (카라멜 소스, 딸기 과육, 달고나 분태, 냉동 바나나): no cup
 * size and little energy. They are not bought on their own, so they are left out.
 */
export function isTopping(name: string, hasCupSize: boolean, kcal: number | null): boolean {
  return !hasCupSize && (kcal ?? 0) < 200 && !DESSERT_IN_DRINKS.test(name) && !/에스프레소/.test(name);
}

const decode = (t: string) => t.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

/** "(L) ICED 바닐라빈 딥라떼" -> name 바닐라빈 딥라떼, variant "ICED · L". */
export function splitEdiyaName(raw: string): { name: string; variant?: string } {
  let rest = decode(raw);
  const size = rest.match(/^\(([A-Z]+)\)\s*/);
  if (size) rest = rest.slice(size[0].length);
  const temp = rest.match(/^(HOT|ICED)\s+/);
  if (temp) rest = rest.slice(temp[0].length);
  const parts = [temp?.[1], size?.[1]].filter(Boolean);
  return { name: rest.replace(/\s+/g, ' ').trim(), ...(parts.length ? { variant: parts.join(' · ') } : {}) };
}

export function parseEdiyaPage(html: string, category: number, today: string): Product[] {
  const products: Product[] = [];
  for (const item of html.split(/<li[\s>]/).slice(1)) {
    const rawName = item.match(/<h2>([^<]+)/)?.[1];
    if (!rawName) continue;
    const { name, variant } = splitEdiyaName(rawName);
    const nutrition = emptyNutrition();
    let caffeine: number | null = null;
    for (const [, label, value] of item.matchAll(/<dt>\s*([^<]+?)\s*<\/dt>\s*<dd>([^<]*)<\/dd>/g)) {
      const key = NUTRIENT_NAMES[label!.trim()];
      if (key) nutrition[key] = readNumber(value);
      if (label!.trim() === '카페인') caffeine = readNumber(value);
    }
    const sizeText = item.match(/class="pro_size">([^<]*)/)?.[1] ?? '';
    const isDrink = category === DRINKS;
    const amount = isDrink ? readCupSize(sizeText) : readNumber(sizeText.match(/(\d[\d.,]*)\s*g/)?.[0]);
    if (isDrink && isTopping(name, amount !== undefined, nutrition.kcal)) continue;
    // Ice cream and 빙수 listed with the drinks are desserts.
    const productCategory = isDrink ? (!amount && DESSERT_IN_DRINKS.test(name) ? '간식' : '음료') : foodCategory(name);
    const image = item.match(/<img src="(\/files\/menu\/[^"]+)"/)?.[1];
    const id = item.match(/id="nutri_(\d+)"/)?.[1];
    products.push(
      siteProduct(
        {
          brand: 'ediya',
          name,
          ...(variant ? { variant } : {}),
          category: productCategory,
          ...(amount ? { size: { amount, unit: isDrink ? ('mL' as const) : ('g' as const) } } : {}),
          nutrition,
          caffeine,
          ...(image ? { image: `${ORIGIN}${encodeURI(decodeURI(image))}` } : {}),
          ref: id ? `ediya:${id}` : name,
        },
        today,
      ),
    );
  }
  return products;
}

export async function fetchEdiyaProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const products: Product[] = [];
  for (const category of [DRINKS, BAKERY]) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${ORIGIN}/inc/ajax_brand.php?gubun=menu_more&product_cate=${category}&chked_val=&skeyword=&page=${page}`;
      const html = await (await fetchWithRetry(url, { method: 'POST' })).text();
      if (html.trim() === 'none') break;
      products.push(...parseEdiyaPage(html, category, today));
      await pause(300);
    }
  }
  if (products.length === 0) throw new Error('이디야 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
