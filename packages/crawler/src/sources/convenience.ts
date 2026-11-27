// Packaged goods sold at convenience stores (프로틴 음료, 요거트, 과자...): the stores' own
// lists say what is on the shelf; the MFDS processed-food DB gives the nutrition.
// The same product at several stores becomes one product with all of those stores.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { Product } from '@jumeokbap/core';
import { ROOT } from '../env';
import { compact, ProcessedFoodIndex, matchProcessedFood, processedProduct, type ProcessedFood, type StoreProduct } from './processed';
import { fetchCuCatalog, fetchEmart24Catalog, fetchSevenCatalog } from './stores';

const ENDPOINT = 'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03';
const ROWS = 500;
const CONCURRENCY = 6;
/** The processed-food DB changes slowly and takes minutes to download, so a week-old copy is fine. */
const MAX_AGE_DAYS = 7;
export const PROCESSED_FOODS_FILE = `${ROOT}data/raw/processed-foods.json`;

const KEEP = [
  'FOOD_CD', 'FOOD_NM_KR', 'MAKER_NM', 'FOOD_CAT1_NM', 'FOOD_REF_NM', 'SERVING_SIZE', 'NUTRI_AMOUNT_SERVING', 'Z10500', 'ITEM_REPORT_NO', 'UPDATE_DATE',
  'AMT_NUM1', 'AMT_NUM3', 'AMT_NUM4', 'AMT_NUM6', 'AMT_NUM7', 'AMT_NUM13', 'AMT_NUM23', 'AMT_NUM24', 'AMT_NUM25',
] as const;

async function fetchPage(key: string, pageNo: number): Promise<{ totalCount: number; items: Record<string, unknown>[] }> {
  const url = new URL(ENDPOINT);
  url.searchParams.set('serviceKey', key);
  url.searchParams.set('type', 'json');
  url.searchParams.set('numOfRows', String(ROWS));
  url.searchParams.set('pageNo', String(pageNo));
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      const body = ((await res.json()) as { body?: { totalCount: number; items?: Record<string, unknown>[] } }).body;
      if (!body) throw new Error('응답에 body가 없음');
      return { totalCount: body.totalCount, items: body.items ?? [] };
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
  }
}

/** Every 가공식품 row of the nutrition DB, about 320,000 (six pages at a time, ~12 minutes). */
export async function downloadProcessedFoods(key: string): Promise<ProcessedFood[]> {
  const rows: ProcessedFood[] = [];
  const keep = (items: Record<string, unknown>[]) => {
    for (const item of items) {
      if (item.DB_GRP_NM !== '가공식품') continue;
      rows.push(Object.fromEntries(KEEP.map((k) => [k, item[k] ?? null])) as unknown as ProcessedFood);
    }
  };
  const first = await fetchPage(key, 1);
  keep(first.items);
  const pages = Math.ceil(first.totalCount / ROWS);
  for (let start = 2; start <= pages; start += CONCURRENCY) {
    const batch = [];
    for (let p = start; p < start + CONCURRENCY && p <= pages; p++) batch.push(fetchPage(key, p));
    for (const page of await Promise.all(batch)) keep(page.items);
  }
  return rows;
}

/** The cached copy when it is recent, else a fresh download (saved for next time). */
export async function loadProcessedFoods(key: string): Promise<ProcessedFood[]> {
  if (existsSync(PROCESSED_FOODS_FILE)) {
    const ageDays = (Date.now() - statSync(PROCESSED_FOODS_FILE).mtimeMs) / 86_400_000;
    if (ageDays < MAX_AGE_DAYS) return JSON.parse(readFileSync(PROCESSED_FOODS_FILE, 'utf8')) as ProcessedFood[];
  }
  const foods = await downloadProcessedFoods(key);
  if (foods.length < 100_000) throw new Error(`가공식품 영양 DB가 ${foods.length}건뿐 (다운로드 문제 가능성)`);
  mkdirSync(`${ROOT}data/raw`, { recursive: true });
  writeFileSync(PROCESSED_FOODS_FILE, JSON.stringify(foods));
  return foods;
}

/**
 * Products from the store lists that match the DB. A product is one DB product at one pack
 * size; stores selling it are merged in, and the first store's photo and price are kept.
 */
export function buildConvenienceGoods(lists: readonly StoreProduct[][], index: ProcessedFoodIndex): Product[] {
  const byFood = new Map<string, Product>();
  for (const item of lists.flat()) {
    const match = matchProcessedFood(item.rawName, index);
    if (!match) continue;
    const product = processedProduct(item, match.food);
    if (!product || product.nutrition.kcal === null) continue;
    const key = `${compact(match.food.FOOD_NM_KR)}|${product.serving.amount}${product.serving.unit}`;
    const existing = byFood.get(key);
    if (!existing) {
      byFood.set(key, product);
      continue;
    }
    for (const store of product.stores) if (!existing.stores.includes(store)) existing.stores.push(store);
    if (!existing.image && product.image) existing.image = product.image;
    if (!existing.price && product.price) existing.price = product.price;
  }
  // Two stores can list one product under different barcodes; keep ids unique.
  const seen = new Set<string>();
  return [...byFood.values()].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

export async function fetchConvenienceGoods(key: string): Promise<Product[]> {
  const foods = await loadProcessedFoods(key);
  const lists: [string, StoreProduct[]][] = [
    ['CU', await fetchCuCatalog()],
    ['세븐일레븐', await fetchSevenCatalog()],
    ['이마트24', await fetchEmart24Catalog()],
  ];
  for (const [store, list] of lists) if (list.length === 0) throw new Error(`${store} 상품 목록이 비어 있음 (사이트 구조 변경 가능성)`);
  return buildConvenienceGoods(
    lists.map(([, list]) => list),
    new ProcessedFoodIndex(foods),
  );
}
