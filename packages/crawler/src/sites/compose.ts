// 컴포즈커피: the menu is a gallery per category on the site's CMS; each product has its
// own page with the photo (alt "H-아메리카노", H-/I- for hot or iced), the cup size, and
// nutrition as label/value pairs.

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

const ORIGIN = 'https://composecoffee.com';
const MAX_PAGES = 20;

/** Category ids from the menu links on the site's front page. */
export function parseComposeCategories(html: string): string[] {
  return [...new Set([...html.matchAll(/act=dispCafemenuGalleryList&amp;category_srl=(\d+)/g)].map((m) => m[1]!))];
}

/** Product page links on one gallery page. */
export function parseComposeGallery(html: string): string[] {
  // Links carry the gallery page too ("&page=1&item_srl=..."); keep only what names the item.
  return [...html.matchAll(/dispCafemenuGalleryItem&amp;category_srl=(\d+)(?:&amp;page=\d+)?&amp;item_srl=(\d+)/g)].map(
    (m) => `/index.php?mid=compose&act=dispCafemenuGalleryItem&category_srl=${m[1]}&item_srl=${m[2]}`,
  );
}

/** "I-아메리카노" -> name 아메리카노, variant ICED. */
export function splitComposeName(raw: string): { name: string; variant?: string } {
  const m = raw.trim().match(/^([HI])-\s*(.+)$/);
  if (!m) return { name: raw.trim() };
  return { name: m[2]!.trim(), variant: m[1] === 'I' ? 'ICED' : 'HOT' };
}

export function parseComposeItem(html: string, path: string, today: string): Product | null {
  const photo = html.match(/<img src="(\/files\/attach\/images\/[^"]+)" alt="([^"]+)" class="cafemenu-detail-image"/);
  if (!photo) return null;
  const { name, variant } = splitComposeName(photo[2]!);
  const nutrition = emptyNutrition();
  let cup: number | null = null;
  let caffeine: number | null = null;
  for (const [, label, value] of html.matchAll(/cafemenu-nutrition-label">([^<]+)<\/span>\s*<span class="cafemenu-nutrition-value"[^>]*>\s*([^<]*)/g)) {
    if (label!.trim() === '컵용량') cup = readNumber(value);
    if (label!.trim() === '카페인') caffeine = readNumber(value);
    const key = NUTRIENT_NAMES[label!.trim()];
    if (key) nutrition[key] = readNumber(value);
  }
  const isDrink = cup !== null || variant !== undefined;
  return siteProduct(
    {
      brand: 'compose',
      name,
      ...(variant ? { variant } : {}),
      category: isDrink ? '음료' : foodCategory(name),
      ...(cup ? { size: { amount: cup, unit: 'mL' as const } } : {}),
      nutrition,
      caffeine,
      image: `${ORIGIN}${encodeURI(decodeURI(photo[1]!))}`,
      ref: `compose:${path.match(/item_srl=(\d+)/)?.[1] ?? path}`,
    },
    today,
  );
}

export async function fetchComposeProducts(): Promise<Product[]> {
  const front = await (await fetchWithRetry(`${ORIGIN}/index1`)).text();
  const categories = parseComposeCategories(front);
  if (categories.length === 0) throw new Error('컴포즈 메뉴 분류를 찾지 못함 (사이트 구조 변경 가능성)');
  const paths = new Set<string>();
  for (const category of categories) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${ORIGIN}/index.php?mid=compose&act=dispCafemenuGalleryList&category_srl=${category}&page=${page}`;
      const found = parseComposeGallery(await (await fetchWithRetry(url)).text()).filter((p) => !paths.has(p));
      if (found.length === 0) break;
      for (const p of found) paths.add(p);
      await pause(300);
    }
  }
  const today = todayInKorea();
  const products: Product[] = [];
  for (const path of paths) {
    const product = parseComposeItem(await (await fetchWithRetry(`${ORIGIN}${path}`)).text(), path, today);
    if (product) products.push(product);
    await pause(250);
  }
  if (products.length === 0) throw new Error('컴포즈 메뉴를 하나도 읽지 못함');
  return uniqueById(products.filter(hasCalories));
}
