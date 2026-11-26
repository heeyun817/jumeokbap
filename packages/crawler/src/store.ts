// Reading and writing data/products/<brand>.json, and comparing runs.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ProductFileSchema, type Product } from '@jumeokbap/core';
import { ROOT } from './env';

export const PRODUCTS_DIR = `${ROOT}data/products/`;

export function productFile(brand: string): string {
  return `${PRODUCTS_DIR}${brand}.json`;
}

export function readProducts(brand: string): Product[] {
  const file = productFile(brand);
  return existsSync(file) ? ProductFileSchema.parse(JSON.parse(readFileSync(file, 'utf8'))) : [];
}

/** Sorted by id with fixed key order, so a re-run with the same data writes the same bytes. */
export function serializeProducts(products: readonly Product[]): string {
  const sorted = [...products].sort((a, b) => a.id.localeCompare(b.id));
  return `${JSON.stringify(ProductFileSchema.parse(sorted), null, 2)}\n`;
}

export function writeProducts(brand: string, products: readonly Product[]): void {
  mkdirSync(PRODUCTS_DIR, { recursive: true });
  writeFileSync(productFile(brand), serializeProducts(products));
}

export interface ProductChange {
  before: Product;
  after: Product;
  fields: string[];
}

export interface ProductDiff {
  added: Product[];
  removed: Product[];
  changed: ProductChange[];
}

/** Lists which top-level fields and nutrients differ, such as "name" or "nutrition.sodium". */
function changedFields(before: Product, after: Product): string[] {
  const fields: string[] = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)] as (keyof Product)[]);
  for (const key of keys) {
    if (key === 'nutrition') {
      for (const n of Object.keys(after.nutrition) as (keyof Product['nutrition'])[]) {
        if (before.nutrition[n] !== after.nutrition[n]) fields.push(`nutrition.${n}`);
      }
    } else if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      fields.push(key);
    }
  }
  return fields;
}

export function diffProducts(before: readonly Product[], after: readonly Product[]): ProductDiff {
  const old = new Map(before.map((p) => [p.id, p]));
  const next = new Map(after.map((p) => [p.id, p]));
  const changed: ProductChange[] = [];
  for (const [id, p] of next) {
    const prev = old.get(id);
    if (!prev) continue;
    const fields = changedFields(prev, p);
    if (fields.length) changed.push({ before: prev, after: p, fields });
  }
  return {
    added: after.filter((p) => !old.has(p.id)),
    removed: before.filter((p) => !next.has(p.id)),
    changed,
  };
}

/**
 * A run that suddenly loses most of a brand's products usually means the source broke,
 * not that the menu changed. Such results are not written.
 */
export function looksBroken(before: readonly Product[], after: readonly Product[]): boolean {
  return before.length >= 10 && after.length < before.length / 2;
}
