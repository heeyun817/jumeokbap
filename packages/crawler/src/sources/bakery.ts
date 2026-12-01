// Bakery chains from the MFDS nutrition DB (음식): each item with its own weight, per item.
// A pack ("강원도알감자빵 (5개입)") is left out when the single item is listed too.
// With a photo source the brand's menu decides what is still sold; without one, only rows
// from the brand's latest survey year are kept.

import type { BrandId, Product } from '@jumeokbap/core';
import { fetchAllPages } from '../http';
import { ENDPOINT, parseMenuName, rowsToProducts, type MfdsRow } from './mfds';

export interface BakeryBrand {
  /** DB company names; 던킨 is filed under both "던킨" and its older name "던킨도너츠". */
  makers: readonly string[];
  /** The search term for the DB, matching every maker name above. */
  query: string;
  brand: BrandId;
  latestSurveyOnly?: boolean;
}

export const BAKERY_BRANDS: readonly BakeryBrand[] = [
  { makers: ['파리바게뜨'], query: '파리바게뜨', brand: 'parisbaguette' },
  { makers: ['뚜레쥬르'], query: '뚜레쥬르', brand: 'touslesjours', latestSurveyOnly: true },
  { makers: ['던킨', '던킨도너츠'], query: '던킨', brand: 'dunkin' },
];

const surveyYear = (row: MfdsRow) => (row.RESEARCH_YMD ?? '').slice(0, 4);
const isPack = (variant: string | undefined) => variant !== undefined && /개입|입$|세트|박스/.test(variant);

export function bakeryProducts(rows: readonly MfdsRow[], spec: BakeryBrand): Product[] {
  let own = rows.filter((r) => spec.makers.includes(r.MAKER_NM ?? '') && r.DB_GRP_NM === '음식');
  if (spec.latestSurveyOnly) {
    const latest = own.map(surveyYear).sort().at(-1);
    own = own.filter((r) => surveyYear(r) === latest);
  }
  // The DB's food type ("케이크", "식빵", "크로켓(고로케)") sorts the products into kinds.
  const typeOf = new Map(own.map((r) => [r.FOOD_CD, parseMenuName(r.FOOD_NM_KR).type]));
  const products = spec.makers.flatMap((maker) => rowsToProducts(own, maker, spec.brand)).map((p) => {
    const type = typeOf.get(p.source.ref);
    return type ? { ...p, foodType: type } : p;
  });
  const singles = new Set(products.filter((p) => !isPack(p.variant)).map((p) => p.name));
  // One item filed twice, under the old and new company name, with or without "도넛"
  // ("스트로베리 먼치킨" / "스트로베리 먼치킨 도넛"): keep the most recent survey.
  const sameItem = (p: Product) => `${p.name.replace(/\s+/g, '').replace(/도넛$/, '')}|${p.variant ?? ''}`;
  const newest = new Map<string, Product>();
  for (const p of products) {
    if (isPack(p.variant) && singles.has(p.name)) continue;
    const current = newest.get(sameItem(p));
    if (!current || p.source.checkedAt > current.source.checkedAt) newest.set(sameItem(p), p);
  }
  return [...newest.values()];
}

export async function fetchBakeryBrand(key: string, spec: BakeryBrand): Promise<Product[]> {
  const rows = await fetchAllPages<MfdsRow>(ENDPOINT, key, { MAKER_NM: spec.query });
  return bakeryProducts(rows, spec);
}
