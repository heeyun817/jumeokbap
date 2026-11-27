// Server-only: reads data/products/*.json and the recommendation files.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  EndorsementFileSchema,
  EndorserFileSchema,
  ProductFileSchema,
  brandsOfStoreType,
  groupEndorsements,
  kindOf,
  rankProducts,
  type KindId,
  type BrandId,
  type Product,
  type ProductEndorsement,
  type RankedProduct,
} from '@jumeokbap/core';
import type { Selection } from './selection';

interface Catalog {
  products: Product[];
  byId: Map<string, Product>;
  endorsements: Map<string, ProductEndorsement[]>;
  countByBrand: Map<string, number>;
  /** Each product's kind (프로틴 음료, 요거트...), worked out once when loading. */
  kinds: Map<string, KindId>;
}

/** Walks up from the working directory to the repository's data/ folder. */
function findDataDir(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(/*turbopackIgnore: true*/ dir, 'data');
    if (existsSync(path.join(candidate, 'products'))) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error('data/products 폴더를 찾지 못했습니다');
}

function load(): Catalog {
  const dir = findDataDir();
  const readJson = (file: string) => JSON.parse(readFileSync(path.join(/*turbopackIgnore: true*/ dir, file), 'utf8'));
  const products = readdirSync(path.join(/*turbopackIgnore: true*/ dir, 'products'))
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => ProductFileSchema.parse(readJson(path.join('products', f))));
  const endorsements = groupEndorsements(
    EndorsementFileSchema.parse(readJson('endorsements.json')),
    EndorserFileSchema.parse(readJson('endorsers.json')),
  );
  const countByBrand = new Map<string, number>();
  for (const p of products) for (const s of p.stores) countByBrand.set(s, (countByBrand.get(s) ?? 0) + 1);
  const kinds = new Map(products.map((p) => [p.id, kindOf(p)]));
  return { products, byId: new Map(products.map((p) => [p.id, p])), endorsements, countByBrand, kinds };
}

let cached: Catalog | undefined;

/** Loaded once in production; re-read on every request in development so data edits show up. */
export function catalog(): Catalog {
  if (process.env.NODE_ENV !== 'production') return load();
  cached ??= load();
  return cached;
}

/** Products in the selected category, store type or brand, and (optionally) only recommended ones. */
export function productsFor(selection: Selection, data = catalog()): Product[] {
  const allowed: Set<string> | null =
    selection.brand !== 'all'
      ? new Set<string>([selection.brand])
      : selection.store !== 'all'
        ? new Set(brandsOfStoreType(selection.store).map((b) => b.id))
        : null;
  return data.products.filter(
    (p) =>
      p.category === selection.category &&
      (!allowed || p.stores.some((s) => allowed.has(s))) &&
      (!selection.recommendedOnly || data.endorsements.has(p.id)),
  );
}

export function ranking(selection: Selection, data = catalog()): RankedProduct[] {
  return rankProducts(productsFor(selection, data), selection.goal);
}

export function productCount(brand: BrandId, data = catalog()): number {
  return data.countByBrand.get(brand) ?? 0;
}
