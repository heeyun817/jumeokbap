// 빽다방: menu pages list each product as a photo, then <h3 class="font-bl">name</h3>,
// the cup size ("※ 컵용량 : 440ml") and an ingredient table of <div>열량 (kcal)</div><div>252</div>.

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

/** Category pages first, so an item listed again under 신메뉴 keeps its proper category. */
const PAGES = [
  { page: 'menu_coffee', drink: true },
  { page: 'menu_drink', drink: true },
  { page: 'menu_ccino', drink: true },
  { page: 'menu_dessert', drink: false },
  { page: 'menu_new', drink: undefined },
] as const;

/** Brackets that are a temperature or size; other brackets are part of the name ("(아샷추)"). */
const VARIANT_WORDS = /^(ICED|HOT|BASIC|SOFT|SMALL|LARGE)$/i;

/** "원조커피(ICED)" -> name 원조커피, variant ICED; "딸기 빽스치노 (BASIC)" -> variant BASIC. */
export function splitPaikName(raw: string): { name: string; variant?: string } {
  let rest = raw.replace(/\s+/g, ' ').trim();
  const parts: string[] = [];
  for (let m = rest.match(/\s*\(([^()]+)\)\s*$/); m && VARIANT_WORDS.test(m[1]!.trim()); m = rest.match(/\s*\(([^()]+)\)\s*$/)) {
    parts.unshift(m[1]!.trim().toUpperCase());
    rest = rest.slice(0, m.index).trimEnd();
  }
  return { name: rest, ...(parts.length ? { variant: parts.join(' · ') } : {}) };
}

export function parsePaikPage(html: string, drink: boolean | undefined, today: string): Product[] {
  const products: Product[] = [];
  const chunks = html.split('<h3 class="font-bl">');
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const rawName = chunk.slice(0, chunk.indexOf('</h3>'));
    const { name, variant } = splitPaikName(rawName);
    if (!name) continue;
    // The photo sits just before the name, at the end of the previous chunk.
    const images = [...chunks[i - 1]!.matchAll(/<img src="(https:\/\/paikdabang\.com\/wp-content\/uploads\/[^"]+)"/g)];
    const image = images.at(-1)?.[1];
    const nutrition = emptyNutrition();
    let caffeine: number | null = null;
    for (const [, label, value] of chunk.matchAll(/<li>\s*<div>([^<(]+)\([^)]*\)\s*<\/div>\s*<div>([^<]*)<\/div>/g)) {
      const key = NUTRIENT_NAMES[label!.trim()];
      if (key) nutrition[key] = readNumber(value);
      if (label!.trim() === '카페인') caffeine = readNumber(value);
    }
    const cup = readCupSize(chunk.match(/컵용량\s*:\s*[\d.,]+\s*ml/i)?.[0]);
    const weight = readNumber(chunk.match(/중량\s*:\s*([\d.,]+)\s*g/)?.[1]);
    const isDrink = drink ?? cup !== undefined;
    const amount = isDrink ? cup : weight;
    products.push(
      siteProduct(
        {
          brand: 'paik',
          name,
          ...(variant ? { variant } : {}),
          category: isDrink ? '음료' : foodCategory(name),
          ...(amount ? { size: { amount, unit: isDrink ? ('mL' as const) : ('g' as const) } } : {}),
          nutrition,
          caffeine,
          ...(image ? { image: encodeURI(decodeURI(image)) } : {}),
          ref: image ? decodeURI(image.slice(image.lastIndexOf('/') + 1)) : rawName,
        },
        today,
      ),
    );
  }
  return products;
}

export async function fetchPaikProducts(): Promise<Product[]> {
  const today = todayInKorea();
  const products: Product[] = [];
  for (const { page, drink } of PAGES) {
    const res = await fetchWithRetry(`https://paikdabang.com/menu/${page}/`);
    products.push(...parsePaikPage(await res.text(), drink, today));
    await pause(500);
  }
  if (products.length === 0) throw new Error('빽다방 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
