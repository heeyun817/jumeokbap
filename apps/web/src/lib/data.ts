// Server-only: reads products from Supabase (the products table, visible rows only).
// The crawler writes the table once a day, so a copy kept for a few minutes is fresh enough
// and keeps page loads from fetching 4,000+ rows each time.

import {
  brandsOfStoreType,
  kindOf,
  productFromRow,
  rankProducts,
  type BrandId,
  type KindId,
  type Product,
  type ProductRow,
  type RankedProduct,
} from '@jumeokbap/core';
import { criteriaOf, type Selection } from './selection';

export interface Catalog {
  products: Product[];
  byId: Map<string, Product>;
  countByBrand: Map<string, number>;
  /** Each product's kind (프로틴 음료, 요거트...), worked out once when loading. */
  kinds: Map<string, KindId>;
}

/** Rows per request: the Supabase API returns at most 1,000 at a time. */
const PAGE = 1000;
const KEEP_FOR_MS = 10 * 60 * 1000;

async function fetchRows(): Promise<ProductRow[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL과 SUPABASE_PUBLISHABLE_KEY가 설정되지 않았습니다 (apps/web/.env.local)');
  const rows: ProductRow[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(`${url}/rest/v1/products?select=*&order=id&limit=${PAGE}&offset=${offset}`, {
      headers: { apikey: key },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`상품을 불러오지 못했습니다 (HTTP ${res.status})`);
    const page = (await res.json()) as ProductRow[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

async function load(): Promise<Catalog> {
  const products = (await fetchRows()).map(productFromRow);
  const countByBrand = new Map<string, number>();
  for (const p of products) for (const s of p.stores) countByBrand.set(s, (countByBrand.get(s) ?? 0) + 1);
  const kinds = new Map(products.map((p) => [p.id, kindOf(p)]));
  return { products, byId: new Map(products.map((p) => [p.id, p])), countByBrand, kinds };
}

let cached: { at: number; data: Promise<Catalog> } | undefined;

/** All visible products, re-read from the database at most every ten minutes. */
export function catalog(): Promise<Catalog> {
  if (!cached || Date.now() - cached.at > KEEP_FOR_MS) {
    const data = load();
    cached = { at: Date.now(), data };
    // A failed load is not kept, so the next request tries again.
    data.catch(() => {
      if (cached?.data === data) cached = undefined;
    });
  }
  return cached.data;
}

/** Products in the selected category and store type or brand. */
export function productsFor(selection: Selection, data: Catalog): Product[] {
  const allowed: Set<string> | null =
    selection.brand !== 'all'
      ? new Set<string>([selection.brand])
      : selection.store !== 'all'
        ? new Set(brandsOfStoreType(selection.store).map((b) => b.id))
        : null;
  return data.products.filter((p) => p.category === selection.category && (!allowed || p.stores.some((s) => allowed.has(s))));
}

export function ranking(selection: Selection, data: Catalog): RankedProduct[] {
  return rankProducts(productsFor(selection, data), criteriaOf(selection));
}

/** The products picked for comparison that are still in the catalog, in the order picked. */
export function comparedProducts(selection: Pick<Selection, 'compare'>, data: Catalog): Product[] {
  return selection.compare.flatMap((id) => data.byId.get(id) ?? []);
}

export function productCount(brand: BrandId, data: Catalog): number {
  return data.countByBrand.get(brand) ?? 0;
}
