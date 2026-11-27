// 서브웨이: each menu list (/menuList/sandwich ...) shows the items with photo, name, and
// data-menuitemidx; the item page (/menuView/sandwich?menuItemIdx=...) has a table of
// 중량(g), 열량, 단백질, 포화지방, 당류, 나트륨 for the standard size (sandwich 15cm).

import type { Category, Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import { NUTRIENT_NAMES, emptyNutrition, hasCalories, pause, readNumber, siteProduct, todayInKorea, uniqueById } from './common';

const ORIGIN = 'https://www.subway.co.kr';
/** Menu lists to read. Catering platters and single toppings are not one serving. */
const LISTS: { list: string; category: Category | 'side'; foodType?: string }[] = [
  { list: 'sandwich', category: '식사', foodType: '샌드위치' },
  { list: 'salad', category: '식사', foodType: '샐러드' },
  { list: 'grain_salad', category: '식사', foodType: '샐러드' },
  { list: 'morning', category: '식사', foodType: '샌드위치' },
  { list: 'sidedrink', category: 'side' },
];

export interface SubwayListItem {
  idx: string;
  category: string;
  name: string;
  image?: string;
}

const decode = (t: string) => t.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

export function parseSubwayList(html: string): SubwayListItem[] {
  const items: SubwayListItem[] = [];
  for (const block of html.split(/<li[\s>]/).slice(1)) {
    const link = block.match(/data-category="([a-z_]+)"\s+data-menuitemidx="(\d+)"/);
    const name = block.match(/<strong class="tit">([^<]+)<\/strong>/)?.[1];
    if (!link || !name) continue;
    const image = block.match(/<img[^>]+src="(\/upload\/menu\/[^"]+)"/)?.[1];
    items.push({ category: link[1]!, idx: link[2]!, name: decode(name), ...(image ? { image: `${ORIGIN}${encodeURI(decodeURI(image))}` } : {}) });
  }
  return items;
}

/** The nutrition table on an item page: header cells "단백질(g)", value cells "21(38%)". */
export function parseSubwayNutrition(html: string): { weight: number | null; nutrition: ReturnType<typeof emptyNutrition> } {
  const nutrition = emptyNutrition();
  const table = html.match(/<table>\s*<thead>([\s\S]*?)<\/thead>\s*<tbody>([\s\S]*?)<\/tbody>/i);
  if (!table) return { weight: null, nutrition };
  const headers = [...table[1]!.matchAll(/<th[^>]*>([^<(]+)/gi)].map((m) => m[1]!.trim());
  const firstRow = table[2]!.match(/<tr>([\s\S]*?)<\/tr>/i)?.[1] ?? '';
  const values = [...firstRow.matchAll(/<td[^>]*>([^<]*)<\/td>/gi)].map((m) => m[1]!);
  let weight: number | null = null;
  headers.forEach((header, i) => {
    if (header === '중량') weight = readNumber(values[i]);
    const key = NUTRIENT_NAMES[header];
    if (key) nutrition[key] = readNumber(values[i]);
  });
  return { weight, nutrition };
}

const DRINK = /커피|아메리카노|음료|에이드|콜라|사이다|스프라이트|탄산|주스|티$|우유/;

export async function fetchSubwayProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const products: Product[] = [];
  for (const { list, category, foodType } of LISTS) {
    const items = parseSubwayList(await (await fetchWithRetry(`${ORIGIN}/menuList/${list}`)).text());
    for (const item of items) {
      let page: string;
      try {
        page = await (await fetchWithRetry(`${ORIGIN}/menuView/${item.category}?menuItemIdx=${item.idx}`, {}, 2)).text();
      } catch {
        continue; // Some item pages answer 500; the rest of the menu is still good.
      }
      const { weight, nutrition } = parseSubwayNutrition(page);
      const kind: Category = category !== 'side' ? category : DRINK.test(item.name) ? '음료' : '간식';
      products.push(
        siteProduct(
          {
            brand: 'subway',
            name: item.name,
            ...(list === 'sandwich' ? { variant: '15cm' } : {}),
            category: kind,
            ...(foodType ? { foodType } : {}),
            ...(weight ? { size: { amount: weight, unit: kind === '음료' ? ('mL' as const) : ('g' as const) } } : {}),
            nutrition,
            ...(item.image ? { image: item.image } : {}),
            ref: `subway:${item.idx}`,
          },
          today,
        ),
      );
      await pause(250);
    }
  }
  if (products.length === 0) throw new Error('서브웨이 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
