// CU ready meals (간편식사): names, prices, photos, and barcodes from the CU site,
// with nutrition from FoodQR. Items FoodQR does not cover are left out for now.

import type { Product } from '@jumeokbap/core';
import { fetchWithRetry } from '../http';
import { fetchFoodQrList, fetchFoodQrNutrients, findFoodQrMatch, labelToNutrition } from './foodqr';

const LIST_URL = 'https://cu.bgfretail.com/product/productAjax.do';
const READY_MEALS = '10';
const MAX_PAGES = 40;

export interface CuItem {
  barcode: string;
  name: string;
  price?: number;
  image?: string;
}

/** Parses one page of the CU product list HTML. */
export function parseCuList(html: string): CuItem[] {
  return html
    .split('<li class="prod_list"')
    .slice(1)
    .flatMap((block) => {
      const img = block.match(/<img src="([^"]*\/product\/(\d{8,14})\.(?:jpg|png))"/i);
      const name = block.match(/class="name"[^>]*>\s*<p>([^<]+)</)?.[1]?.trim();
      const price = block.match(/class="price"[^>]*>\s*<strong>([\d,]+)</)?.[1];
      if (!img || !name) return [];
      const src = img[1]!;
      return [{
        barcode: img[2]!,
        name,
        ...(price ? { price: Number(price.replaceAll(',', '')) } : {}),
        image: src.startsWith('//') ? `https:${src}` : src,
      }];
    });
}

/** CU names start with a type such as "도)" (도시락). The label says what one serving is. */
const SERVING_LABELS: Record<string, string> = { 도: '1팩', 김: '1줄', 삼: '1개', 빅삼: '1개', 주: '1개', 샌: '1개', 햄: '1개', 샐: '1개', 면: '1개', 핫: '1개' };
/** The same prefixes as food types, for sorting products into kinds. */
const FOOD_TYPES: Record<string, string> = { 도: '도시락', 김: '김밥', 삼: '삼각김밥', 빅삼: '삼각김밥', 주: '주먹밥', 샌: '샌드위치', 햄: '햄버거', 샐: '샐러드', 면: '면', 핫: '핫도그' };

export function splitCuName(raw: string): { type: string | null; name: string } {
  const m = raw.match(/^([^)]{1,4})\)\s*(.+)$/);
  return m ? { type: m[1]!, name: m[2]!.trim() } : { type: null, name: raw.trim() };
}

async function fetchReadyMeals(): Promise<CuItem[]> {
  const items = new Map<string, CuItem>();
  for (let page = 1; page <= MAX_PAGES; page++) {
    const body = new URLSearchParams({ pageIndex: String(page), searchMainCategory: READY_MEALS, listType: '0', searchCondition: 'setA', codeParent: READY_MEALS });
    const res = await fetchWithRetry(LIST_URL, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const pageItems = parseCuList(await res.text());
    const before = items.size;
    for (const item of pageItems) if (!items.has(item.barcode)) items.set(item.barcode, item);
    if (pageItems.length === 0 || items.size === before) break;
    await new Promise((r) => setTimeout(r, 700)); // be gentle with the store site
  }
  return [...items.values()];
}

export async function fetchCuProducts(key: string): Promise<Product[]> {
  const [items, foodQr] = await Promise.all([fetchReadyMeals(), fetchFoodQrList(key)]);
  if (items.length === 0) throw new Error('CU 목록이 비어 있음 (사이트 구조 변경 가능성)');
  const products: Product[] = [];
  for (const item of items) {
    const match = findFoodQrMatch(item.barcode, item.name, foodQr);
    if (!match) continue;
    const label = labelToNutrition(await fetchFoodQrNutrients(key, match.BRCD_NO), match.CTV);
    if (!label) continue;
    const { type, name } = splitCuName(item.name);
    products.push({
      id: `cu-${item.barcode}`,
      name,
      category: '식사',
      stores: ['cu'],
      ...(match.BZENTY_NM ? { maker: match.BZENTY_NM } : {}),
      ...(type && FOOD_TYPES[type] ? { foodType: FOOD_TYPES[type] } : {}),
      serving: { label: (type && SERVING_LABELS[type]) || '1개', ...label.serving },
      nutrition: label.nutrition,
      ...(item.price ? { price: item.price } : {}),
      ...(item.image ? { image: item.image } : {}),
      source: { type: 'foodqr', ref: match.BRCD_NO, checkedAt: label.updated || (match.LAST_MDFCN_DT ?? '').slice(0, 10) },
    });
  }
  return products;
}
