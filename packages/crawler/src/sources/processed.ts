// Matches convenience-store products (short names like "매일)바이오드링킹블루") to the
// processed-food rows of the MFDS nutrition DB ("바이오 프로바이오틱 드링킹요거트 블루베리").
// Store sites have no nutrition, and only a few of their barcodes are in the public barcode
// registry, so the name is what links them. A wrong match is worse than none: a product
// is linked only when one DB product clearly fits better than any other.

import {
  parseAmount,
  parseQuantity,
  per100ToServing,
  roundNutrient,
  type BrandId,
  type Category,
  type NutrientKey,
  type Nutrition,
  type Product,
} from '@jumeokbap/core';
import { productId } from '../ids';
import { NUTRIENT_FIELDS } from './mfds';

export interface ProcessedFood {
  FOOD_CD: string;
  FOOD_NM_KR: string;
  MAKER_NM: string | null;
  FOOD_CAT1_NM: string | null;
  FOOD_REF_NM: string | null;
  SERVING_SIZE: string | null;
  /** 1회 제공량 on the label, such as 30g. */
  NUTRI_AMOUNT_SERVING?: string | null;
  Z10500: string | null;
  ITEM_REPORT_NO: string | null;
  UPDATE_DATE: string | null;
  [nutrient: `AMT_NUM${number}`]: string | null;
}

export interface StoreName {
  /** The maker or brand before ")", such as 매일 or CJ. */
  maker: string | null;
  /** The name without maker and size, as written by the store. */
  name: string;
  /** Pack size from the name ("190ml", "2입" is not a size). */
  size?: { amount: number; unit: 'g' | 'mL' };
}

/** "매일)바이오드링킹블루190ml" -> maker 매일, name 바이오드링킹블루, size 190 mL. */
export function parseStoreName(raw: string): StoreName {
  const m = raw.match(/^([^)]{1,10})\)\s*(.+)$/);
  let name = (m ? m[2]! : raw).trim();
  let size: StoreName['size'];
  const sizeMatch = name.match(/(\d+(?:\.\d+)?)\s*(ml|mL|ML|l|L|g|G|kg|KG)(?![a-z가-힣])/);
  if (sizeMatch) {
    const value = Number(sizeMatch[1]);
    const unit = sizeMatch[2]!.toLowerCase();
    size = unit === 'kg' ? { amount: value * 1000, unit: 'g' } : unit === 'l' ? { amount: value * 1000, unit: 'mL' } : { amount: value, unit: unit === 'ml' ? 'mL' : 'g' };
    name = (name.slice(0, sizeMatch.index) + name.slice(sizeMatch.index! + sizeMatch[0].length)).trim();
  }
  return { maker: m ? m[1]!.trim() : null, name, ...(size ? { size } : {}) };
}

/** Letters and digits only, lowercase. */
export const compact = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

export function bigrams(s: string): string[] {
  const c = compact(s);
  const grams: string[] = [];
  for (let i = 0; i < c.length - 1; i++) grams.push(c.slice(i, i + 2));
  return grams;
}

/** Share of the store name's two-letter pieces found in the DB name (store names are short forms). */
export function coverage(storeName: string, dbName: string): number {
  const a = bigrams(storeName);
  if (a.length === 0) return 0;
  const b = new Set(bigrams(dbName));
  return a.filter((g) => b.has(g)).length / a.length;
}

/** Maker words on store labels that differ from the company name in the DB. */
const MAKER_ALIASES: Record<string, string[]> = {
  CJ: ['씨제이', 'CJ'],
  코카: ['코카콜라'],
  삼립: ['삼립'],
  롯데: ['롯데'],
  서울: ['서울우유'],
  남양: ['남양유업'],
  매일: ['매일유업', '매일'],
  빙그레: ['빙그레'],
  동원: ['동원'],
  오뚜기: ['오뚜기'],
  농심: ['농심'],
  풀무원: ['풀무원'],
  해태: ['해태'],
  크라운: ['크라운'],
  오리온: ['오리온'],
  하림: ['하림'],
  대상: ['대상'],
  동서: ['동서식품'],
};

export function makerMatches(maker: string | null, dbMaker: string | null): boolean {
  if (!maker || !dbMaker) return false;
  const words = MAKER_ALIASES[maker] ?? [maker];
  return words.some((w) => dbMaker.includes(w));
}

export interface Match {
  food: ProcessedFood;
  score: number;
}

/** An index from two-letter pieces to DB rows, so matching thousands of names is quick. */
export class ProcessedFoodIndex {
  private readonly byGram = new Map<string, number[]>();
  constructor(readonly foods: readonly ProcessedFood[]) {
    foods.forEach((f, i) => {
      for (const g of new Set(bigrams(f.FOOD_NM_KR))) {
        let list = this.byGram.get(g);
        if (!list) this.byGram.set(g, (list = []));
        list.push(i);
      }
    });
  }

  /** DB rows sharing the most two-letter pieces with the name. */
  candidates(name: string, limit = 60): ProcessedFood[] {
    const counts = new Map<number, number>();
    for (const g of new Set(bigrams(name))) for (const i of this.byGram.get(g) ?? []) counts.set(i, (counts.get(i) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([i]) => this.foods[i]!);
  }
}

const MIN_COVERAGE = 0.7;
const MIN_MARGIN = 0.08;

/**
 * The DB product for a store product, or null when no candidate is a clear fit.
 * Score: how much of the store name the DB name covers, minus how much longer the DB name
 * is (a short store name fits many long names), plus a little when the maker agrees.
 */
export function matchProcessedFood(raw: string, index: ProcessedFoodIndex): Match | null {
  const store = parseStoreName(raw);
  const storeKey = compact(store.name);
  if (storeKey.length < 3) return null;
  const scored = index.candidates(store.name).map((food) => {
    const dbKey = compact(food.FOOD_NM_KR);
    const cover = coverage(store.name, food.FOOD_NM_KR);
    const lengthPenalty = Math.max(0, dbKey.length - storeKey.length) / Math.max(dbKey.length, 1) * 0.3;
    const maker = makerMatches(store.maker, food.MAKER_NM) ? 0.1 : 0;
    return { food, cover, score: cover - lengthPenalty + maker };
  });
  // The same product appears once per survey date and pack size; keep its best row.
  const byName = new Map<string, (typeof scored)[number]>();
  for (const s of scored) {
    const key = compact(s.food.FOOD_NM_KR);
    const prev = byName.get(key);
    if (!prev || s.score > prev.score || (s.score === prev.score && (s.food.UPDATE_DATE ?? '') > (prev.food.UPDATE_DATE ?? ''))) byName.set(key, s);
  }
  const ranked = [...byName.values()]
    .filter((s) => missingLetters(store.name, s.food.FOOD_NM_KR).length === 0 && !otherBrand(store.maker, s.food.FOOD_NM_KR))
    .sort((a, b) => b.score - a.score);
  const [best, second] = ranked;
  if (!best || best.cover < MIN_COVERAGE) return null;
  if (second && best.score - second.score < MIN_MARGIN) return null;
  return { food: best.food, score: best.score };
}

/** Letters a store adds for the pack, not the food: 봉, 2입, 캔, "솔의눈P". (컵 is not one: "녹차미니컵" ≠ "녹차미니롤".) */
const PACK_LETTERS = new Set([...'봉입개팩캔병소대중p']);

/**
 * Letters of the store name that the DB name lacks. Store names shorten words but do not
 * add new ones, so a missing letter usually means another product: "오징어채" is not
 * "오징어튀김", "녹차미니컵" is not "녹차미니롤". One pack letter may be missing.
 */
export function missingLetters(storeName: string, dbName: string): string[] {
  // Latin words must appear whole: "OYO" is not in "ICYOO" even though its letters are.
  const latin = (storeName.toLowerCase().match(/[a-z]{2,}/g) ?? []).filter((w) => !compact(dbName).includes(w));
  if (latin.length) return latin;
  const have = new Set([...compact(dbName)]);
  const missing = [...new Set([...compact(storeName).replace(/\d+/g, '')])].filter((ch) => !have.has(ch));
  const notPack = missing.filter((ch) => !PACK_LETTERS.has(ch));
  return notPack.length === 0 && missing.length <= 1 ? [] : missing;
}

/** Brand words that mark a DB product as another company's ("빙그레 프로틴 스트링치즈" for a 매일 product). */
const BRAND_WORDS: Record<string, string> = { 빙그레: '빙그레', 매일: '매일', 남양: '남양', 서울우유: '서울', 비비고: 'CJ', 햇반: 'CJ', 오뚜기: '오뚜기', 농심: '농심', 풀무원: '풀무원', 동원: '동원', 롯데: '롯데', 해태: '해태', 오리온: '오리온', 하림: '하림' };

export function otherBrand(storeMaker: string | null, dbName: string): boolean {
  if (!storeMaker) return false;
  return Object.entries(BRAND_WORDS).some(([word, maker]) => dbName.includes(word) && maker !== storeMaker && !dbName.includes(storeMaker));
}

/** Store categories this module reads, and what they hold. */
export type StoreSection = 'meal' | 'hot-food' | 'snack' | 'ice-cream' | 'food' | 'drink';

/** Groceries that make a meal (instant rice, cup noodles, porridge, soup). */
const MEAL_FOOD = /도시락|피자|햇반|즉석밥|컵밥|컵반|덮밥|비빔밥|볶음밥|죽$|국$|탕$|찌개|라면|면$|우동|짜장|짬뽕|파스타|스파게티|만두|샌드위치|버거|김밥|주먹밥/;

/** Food types that are a snack whatever the name says ("프레첼 피자맛", "샌드위치크래커"). */
const SNACK_TYPES = /과자|비스킷|쿠키|크래커|웨이퍼|강냉이|팝콘|시리얼|견과|사탕|캐러멜|젤리|초콜릿|껌|아이스크림|아이스밀크|빙과|샤베트|케이크|빵|도넛|파이/;

export function categoryOf(section: StoreSection, name: string, food: ProcessedFood): Category {
  if (section === 'drink') return '음료';
  if (section === 'meal') return '식사';
  if (/음료|커피|차류|우유|발효유|두유/.test(`${food.FOOD_CAT1_NM ?? ''} ${food.FOOD_REF_NM ?? ''}`) && section === 'food') return '음료';
  if (SNACK_TYPES.test(food.FOOD_REF_NM ?? '')) return '간식';
  return MEAL_FOOD.test(name) ? '식사' : '간식';
}

/**
 * Food groups eaten as bought. Cooking ingredients (식용유, 설탕, 장류, 양념, 잼), side
 * dishes, and alcohol are sold at convenience stores too but make no sense ranked per pack.
 */
const EATEN_AS_IS = new Set([
  '과자류·빵류 또는 떡류',
  '음료류',
  '즉석식품류',
  '빙과류',
  '식육가공품 및 포장육',
  '수산가공식품류',
  '면류',
  '유가공품류',
  '농산가공식품류',
  '코코아가공품류 또는 초콜릿류',
  '두부류 또는 묵류',
  '알가공품류',
  '특수영양식품',
]);

/** Seasonings filed under food groups that are otherwise eaten as is (멸치액젓 is 수산가공식품). */
const COOKING_TYPES = /젓갈|액젓|소스|양념(?!육)|드레싱|시럽|분말|식용유|기름|잼|식초|조미료|당면/;

/**
 * Drops packs that are not one serving or values that point to a wrong match: over 1,500
 * kcal (a 1L bottle of oil), drinks denser than 1.5 kcal/mL (a can matched to a powder),
 * or protein or sugar alone holding more energy than the whole pack.
 */
export function plausibleServing(n: Nutrition, size: { amount: number; unit?: 'g' | 'mL' }): boolean {
  const kcal = n.kcal;
  if (kcal === null || kcal > 1500) return false;
  if (size.unit === 'mL' && kcal / size.amount > 1.5) return false;
  const tooMuch = (g: number | null) => g !== null && g * 4 > kcal + 4;
  return !tooMuch(n.protein) && !tooMuch(n.sugar);
}

export interface StoreProduct {
  brand: BrandId;
  /** From the photo file name; missing when the store shows a default picture. */
  barcode?: string;
  /** The store's name, with maker and size: "매일)바이오드링킹블루190ml". */
  rawName: string;
  section: StoreSection;
  price?: number;
  image?: string;
}

/**
 * The amount one serving is counted for. A pack the store names a size for is one serving
 * ("바이오드링킹블루190ml"), unless it is food by weight holding more than two label
 * servings (a 194g box of cookies counts as its 30g 1회 제공량). Without a size in the
 * store name the DB's total is often a box of several, so the label serving is used.
 */
export function servingOf(storeSize: StoreName['size'], food: ProcessedFood): { amount: number; unit?: 'g' | 'mL'; label: string } | null {
  const perServing = parseQuantity(food.NUTRI_AMOUNT_SERVING);
  const total = parseQuantity(food.Z10500);
  const labelServing = perServing && (!total || perServing.amount <= total.amount) ? perServing : null;
  if (storeSize) {
    if (storeSize.unit === 'g' && labelServing?.unit === 'g' && storeSize.amount > labelServing.amount * 2) return { ...labelServing, label: '1회 제공량' };
    return { ...storeSize, label: '1개' };
  }
  // A drink bottle is drunk whole: "셀렉스프로핏" counts as its 330mL bottle, not a 200mL label serving.
  if (total?.unit === 'mL' && total.amount <= 600) return { ...total, label: '1개' };
  if (labelServing) return { ...labelServing, label: '1회 제공량' };
  // Only the DB total: over 500 it is a multipack or a box, not one serving.
  return total && total.amount <= 500 ? { ...total, label: '1개' } : null;
}

/** Turns a matched DB row into a product. The DB gives values per 100g or 100mL. */
export function processedProduct(item: StoreProduct, food: ProcessedFood): Product | null {
  const store = parseStoreName(item.rawName);
  const size = servingOf(store.size, food);
  if (!size || !EATEN_AS_IS.has(food.FOOD_CAT1_NM ?? '') || COOKING_TYPES.test(food.FOOD_REF_NM ?? '')) return null;
  const nutrition = {} as Nutrition;
  for (const [key, field] of Object.entries(NUTRIENT_FIELDS) as [NutrientKey, string][]) {
    nutrition[key] = roundNutrient(key, per100ToServing(parseAmount(food[field as `AMT_NUM${number}`]), size.amount));
  }
  if (!plausibleServing(nutrition, size)) return null;
  // Dairy sold by weight (그릭요거트 100g, 스트링치즈) is eaten, not drunk; by volume it is a drink.
  const dairy = /우유|발효유|두유|치즈/.test(food.FOOD_REF_NM ?? '');
  const category = dairy && item.section !== 'meal' ? (size.unit === 'mL' ? '음료' : '간식') : categoryOf(item.section, store.name, food);
  // A meal under 100 kcal ("국대급시너지도시락" at 7 kcal) is a wrong match.
  if (category === '식사' && (nutrition.kcal ?? 0) < 100) return null;
  return {
    // By barcode, so the same product sold at several stores becomes one product.
    id: item.barcode ? `bc-${item.barcode}` : productId(item.brand, store.name),
    name: store.name,
    category,
    stores: [item.brand],
    ...(food.MAKER_NM ? { maker: food.MAKER_NM } : {}),
    ...(food.FOOD_REF_NM ? { foodType: food.FOOD_REF_NM } : {}),
    serving: { label: size.label, amount: size.amount, unit: size.unit },
    nutrition,
    ...(item.price ? { price: item.price } : {}),
    ...(item.image ? { image: item.image } : {}),
    source: { type: 'mfds-nutrition-db', ref: food.FOOD_CD, checkedAt: food.UPDATE_DATE ?? '' },
  };
}
