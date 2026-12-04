// Burger and cafe menus from the MFDS nutrition DB (식품영양성분DB).
// Rows give values per 100 g (or mL) plus the total weight in Z10500.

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
import { fetchAllPages } from '../http';
import { productId } from '../ids';

export const ENDPOINT = 'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03';

export interface MfdsRow {
  NUM?: string;
  FOOD_CD: string;
  FOOD_NM_KR: string;
  DB_GRP_NM: string;
  FOOD_CAT1_NM: string | null;
  MAKER_NM: string | null;
  Z10500: string;
  RESEARCH_YMD?: string;
  UPDATE_DATE?: string;
  [field: string]: unknown;
}

/** MAKER_NM values (matched exactly) for each first-release brand. */
export const MFDS_BRANDS: readonly { maker: string; brand: BrandId }[] = [
  { maker: '맥도날드', brand: 'mcdonalds' },
  { maker: '버거킹', brand: 'burgerking' },
  { maker: '롯데리아', brand: 'lotteria' },
  { maker: '맘스터치', brand: 'momstouch' },
  { maker: 'KFC', brand: 'kfc' },
  { maker: '스타벅스', brand: 'starbucks' },
  { maker: '이디야', brand: 'ediya' },
  { maker: '투썸플레이스', brand: 'twosome' },
  { maker: '메가커피', brand: 'mega' },
  { maker: '컴포즈커피', brand: 'compose' },
  { maker: '빽다방', brand: 'paik' },
  { maker: '할리스', brand: 'hollys' },
  { maker: '노브랜드버거', brand: 'nobrand' },
  { maker: '프랭크버거', brand: 'frank' },
  // Not in the DB; its own site is read instead (sites/subway.ts).
  { maker: '서브웨이', brand: 'subway' },
  // Not in the DB either; its site has nutrition per 100 g (sites/bhc.ts).
  { maker: 'bhc', brand: 'bhc' },
  // In the DB only up to 2023; its order site has the current menu per 100 g (sites/bbq.ts).
  { maker: '비비큐', brand: 'bbq' },
];

/**
 * Which AMT_NUM field holds each nutrient. 24/23/25 were checked against the data:
 * saturated fat never exceeds fat, cholesterol often does (it is in mg), and trans
 * fat stays under 1 g. See docs/data-sources.md.
 */
export const NUTRIENT_FIELDS: Record<NutrientKey, string> = {
  kcal: 'AMT_NUM1',
  protein: 'AMT_NUM3',
  fat: 'AMT_NUM4',
  carbs: 'AMT_NUM6',
  sugar: 'AMT_NUM7',
  sodium: 'AMT_NUM13',
  cholesterol: 'AMT_NUM23',
  satFat: 'AMT_NUM24',
  transFat: 'AMT_NUM25',
};

export interface MenuName {
  /** The DB's food type before the underscore, such as 버거 or 커피. */
  type: string | null;
  name: string;
  variant?: string;
}

/** Splits "커피_바닐라 라떼 아이스(ICED) (L)" into type 커피, name 바닐라 라떼, variant "ICED · L". */
export function parseMenuName(raw: string): MenuName {
  const underscore = raw.indexOf('_');
  const type = underscore > 0 ? raw.slice(0, underscore) : null;
  let rest = (underscore > 0 ? raw.slice(underscore + 1) : raw).trim();

  let temperature: string | undefined;
  rest = rest.replace(/\s*(?:아이스|핫)?\s*\((ICED|HOT)\)/g, (_, t: string) => {
    temperature = t;
    return '';
  });
  const sizes: string[] = [];
  for (let m = rest.match(/\s*\(([^()]+)\)\s*$/); m; m = rest.match(/\s*\(([^()]+)\)\s*$/)) {
    sizes.unshift(m[1]!.trim());
    rest = rest.slice(0, m.index).trimEnd();
  }
  const parts = [temperature, ...sizes].filter((p): p is string => Boolean(p));
  const name = rest.replace(/\s+/g, ' ').trim();
  return { type, name, ...(parts.length ? { variant: parts.join(' · ') } : {}) };
}

const DRINK_CATEGORIES = new Set(['음료 및 차류', '음료류']);
const DRINK_TYPES = new Set(['우유', '요구르트(액상)']);
const MEAL_CATEGORIES = new Set(['밥류', '죽 및 스프류']);
const MEAL_TYPES = new Set(['버거', '햄버거', '또띠아', '샌드위치', '샐러드', '주먹밥', '리소토/리조또', '스프', '파스타', '스파게티', '오븐스파게티', '그라탕', '피자']);

/** Maps the DB's category and food type to 식사, 간식, or 음료. */
export function categorize(type: string | null, category: string | null): Category {
  if ((category && DRINK_CATEGORIES.has(category)) || (type && DRINK_TYPES.has(type))) return '음료';
  if ((category && MEAL_CATEGORIES.has(category)) || (type && MEAL_TYPES.has(type))) return '식사';
  return '간식';
}

/** Turns one DB row into a per-serving product, or null when it has no usable weight. */
export function rowToProduct(row: MfdsRow, brand: BrandId): Product | null {
  const quantity = parseQuantity(row.Z10500);
  if (!quantity) return null;
  const { type, name, variant } = parseMenuName(row.FOOD_NM_KR);
  if (!name) return null;
  const category = categorize(type, row.FOOD_CAT1_NM);

  const nutrition = {} as Nutrition;
  for (const [key, field] of Object.entries(NUTRIENT_FIELDS) as [NutrientKey, string][]) {
    const per100 = parseAmount(row[field] as string | null | undefined);
    nutrition[key] = roundNutrient(key, per100ToServing(per100, quantity.amount));
  }

  return {
    id: productId(brand, name, variant),
    name,
    ...(variant ? { variant } : {}),
    category,
    stores: [brand],
    serving: {
      label: category === '음료' ? '1잔' : variant?.includes('조각') ? '1조각' : '1개',
      amount: quantity.amount,
      unit: quantity.unit,
    },
    nutrition,
    source: { type: 'mfds-nutrition-db', ref: row.FOOD_CD, checkedAt: row.UPDATE_DATE || row.RESEARCH_YMD || '' },
  };
}

/** Keeps the most recently updated row when the same menu item appears more than once. */
export function latestPerProduct(products: readonly { product: Product; row: MfdsRow }[]): Product[] {
  const byId = new Map<string, { product: Product; row: MfdsRow }>();
  const updated = (r: MfdsRow) => `${r.UPDATE_DATE ?? ''}|${r.RESEARCH_YMD ?? ''}|${(r.NUM ?? '').padStart(8, '0')}`;
  for (const entry of products) {
    const current = byId.get(entry.product.id);
    if (!current || updated(entry.row) > updated(current.row)) byId.set(entry.product.id, entry);
  }
  return [...byId.values()].map((e) => e.product);
}

/** Converts all rows for one maker. Only menu items (음식) count; packaged retail goods are skipped. */
export function rowsToProducts(rows: readonly MfdsRow[], maker: string, brand: BrandId): Product[] {
  const converted = rows
    .filter((row) => row.MAKER_NM === maker && row.DB_GRP_NM === '음식')
    .map((row) => ({ row, product: rowToProduct(row, brand) }))
    .filter((e): e is { row: MfdsRow; product: Product } => e.product !== null);
  return latestPerProduct(converted);
}

export async function fetchBrand(key: string, maker: string, brand: BrandId): Promise<Product[]> {
  const rows = await fetchAllPages<MfdsRow>(ENDPOINT, key, { MAKER_NM: maker });
  return rowsToProducts(rows, maker, brand);
}
