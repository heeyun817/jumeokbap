// Chicken chains from the MFDS nutrition DB (음식). The DB gives chicken per 100 g only (no
// cooked weight for a whole chicken), so products are per 100 g, like the brands publish them.
// Sizes of one menu item ("레드콤보 치킨", "레드콤보 치킨 (S)") have the same values per 100 g
// and become one product. Names follow the brand's current menu, which renamed some items.

import type { BrandId, Product } from '@jumeokbap/core';
import { fetchAllPages } from '../http';
import { productId } from '../ids';
import { ENDPOINT, parseMenuName, rowToProduct, type MfdsRow } from './mfds';

export interface ChickenBrand {
  maker: string;
  brand: BrandId;
  /** Old DB names to the brand's current ones ("교촌콤보" is now "간장콤보"). */
  renames?: readonly [RegExp, string][];
}

export const CHICKEN_BRANDS: readonly ChickenBrand[] = [
  {
    maker: '교촌치킨',
    brand: 'kyochon',
    renames: [
      [/^교촌/, '간장'],
      [/오리지날$/, '한마리'],
      [/^리얼후라이드$/, '후라이드한마리'],
    ],
  },
  // Its site shows nutrition only as a picture of a table: the DB (2023) plus its menu photos.
  { maker: '굽네치킨', brand: 'goobne' },
];

/** MFDS food types that are chicken itself, not a side. */
const CHICKEN_TYPES = new Set(['닭튀김', '닭다리튀김', '닭다리구이']);

export function chickenName(raw: string, spec: ChickenBrand): string {
  let name = raw.replace(/\s*치킨$/, '').trim();
  for (const [from, to] of spec.renames ?? []) name = name.replace(from, to);
  return name;
}

export function chickenProducts(rows: readonly MfdsRow[], spec: ChickenBrand): Product[] {
  const byName = new Map<string, { product: Product; small: boolean }>();
  for (const row of rows) {
    if (row.MAKER_NM !== spec.maker || row.DB_GRP_NM !== '음식') continue;
    const base = rowToProduct(row, spec.brand);
    if (!base) continue;
    const { type, variant } = parseMenuName(row.FOOD_NM_KR);
    const isChicken = type !== null && CHICKEN_TYPES.has(type);
    const name = isChicken ? chickenName(base.name, spec) : base.name;
    const small = variant === 'S';
    const product: Product = {
      ...base,
      id: productId(spec.brand, name),
      name,
      ...(isChicken ? { category: '식사' as const, foodType: '치킨' } : type ? { foodType: type } : {}),
      // Values are per 100 g whatever the size, so the size is not a variant. A side the DB
      // weighs per portion ("웨지감자" 250 g) keeps that portion.
      serving: base.serving.amount === 100 && base.serving.unit === 'g' ? { label: '100g 기준' } : base.serving,
    };
    delete (product as { variant?: string }).variant;
    const seen = byName.get(name);
    // Prefer the regular size's row; "(S)" has the same values per 100 g.
    if (!seen || (seen.small && !small)) byName.set(name, { product, small });
  }
  return [...byName.values()].map((e) => e.product);
}

export async function fetchChickenBrand(key: string, spec: ChickenBrand): Promise<Product[]> {
  const rows = await fetchAllPages<MfdsRow>(ENDPOINT, key, { MAKER_NM: spec.maker });
  return chickenProducts(rows, spec);
}
