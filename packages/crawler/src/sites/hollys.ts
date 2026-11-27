// 할리스: each menu page shows every product with its photo (menuView1_<id>) and a
// nutrition table (menuView2_<id>): a header row of nutrient names and one row per
// temperature (HOT, ICED). The table title gives the size: "1회 제공량 / Regular / 354ml 기준".

import type { Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import {
  NUTRIENT_NAMES,
  emptyNutrition,
  foodCategory,
  hasCalories,
  pause,
  readNumber,
  siteProduct,
  todayInKorea,
  uniqueById,
} from './common';

const DRINK_PAGES = ['signature', 'espresso', 'hollyccino', 'tea', 'juice'];
const FOOD_PAGES = ['bakery'];

const cells = (row: string, tag: 'th' | 'td') => [...row.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

export function parseHollysPage(html: string, isDrink: boolean, today: string): Product[] {
  const products: Product[] = [];
  for (const chunk of html.split('id="menuView1_').slice(1)) {
    const id = chunk.match(/^(\d+)/)?.[1];
    const name = chunk
      .match(/<p><span>([\s\S]*?)<\/span>/)?.[1]
      ?.replace(/<\/?br\s*\/?>/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!id || !name) continue;
    const image = chunk.match(/<img src="(\/\/admin\.hollys\.co\.kr\/upload\/menu\/[^"]+)"/)?.[1];
    const title = chunk.match(/class="ft16B"[^>]*>([^<]*)/)?.[1] ?? '';
    const sizeName = title.match(/\/\s*(Regular|Tall|Grande|Venti|Small|Large)\s*\//)?.[1];
    // Food: "총 중량 330g, 1회 제공량 100g" means the values are per 100g, not per cake.
    const perServing = readNumber(title.match(/1회 제공량\s*(\d[\d.,]*)\s*g/)?.[1]);
    const total = readNumber(title.match(/총 중량\s*(\d[\d.,]*)\s*g/)?.[1]);
    const amount = isDrink ? readNumber(title.match(/(\d[\d.,]*)\s*ml/i)?.[1]) : (perServing ?? total);
    const servingLabel = !isDrink && perServing && total && perServing < total ? '1회 제공량' : undefined;
    // Drink tables start with an empty corner cell above the HOT/ICED labels; food tables do not.
    const headers = cells(chunk.match(/<thead>([\s\S]*?)<\/thead>/)?.[1] ?? '', 'th').filter((h) => h !== '');
    const body = chunk.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? '';
    for (const row of body.split(/<tr[^>]*>/).slice(1)) {
      const rowLabel = cells(row, 'th')[0] ?? '';
      const values = cells(row, 'td');
      if (values.length === 0) continue;
      const nutrition = emptyNutrition();
      let caffeine: number | null = null;
      headers.forEach((header, i) => {
        const key = NUTRIENT_NAMES[header];
        if (key) nutrition[key] = readNumber(values[i]);
        if (header === '카페인') caffeine = readNumber(values[i]);
      });
      const temperature = /^(HOT|ICED)$/.test(rowLabel) ? rowLabel : undefined;
      const variant = [temperature, isDrink ? sizeName : undefined].filter(Boolean).join(' · ');
      products.push(
        siteProduct(
          {
            brand: 'hollys',
            name,
            ...(variant ? { variant } : {}),
            category: isDrink ? '음료' : foodCategory(name),
            ...(servingLabel ? { label: servingLabel } : {}),
            ...(amount ? { size: { amount, unit: isDrink ? ('mL' as const) : ('g' as const) } } : {}),
            nutrition,
            caffeine,
            ...(image ? { image: `https:${encodeURI(decodeURI(image))}` } : {}),
            ref: `hollys:${id}${temperature ? `:${temperature}` : ''}`,
          },
          today,
        ),
      );
    }
  }
  return products;
}

export async function fetchHollysProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const products: Product[] = [];
  for (const [pages, isDrink] of [[DRINK_PAGES, true], [FOOD_PAGES, false]] as const) {
    for (const page of pages) {
      const res = await fetchWithRetry(`https://www.hollys.co.kr/menu/${page}.do`);
      products.push(...parseHollysPage(await res.text(), isDrink, today));
      await pause(500);
    }
  }
  if (products.length === 0) throw new Error('할리스 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
