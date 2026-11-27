// Validates everything in data/ so a bad crawl or a bad hand edit fails the test run.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ProductFileSchema, type Product } from './product';
import { findDuplicateIds } from './validate';

const DATA = fileURLToPath(new URL('../../../data/', import.meta.url));
const readJson = (path: string) => JSON.parse(readFileSync(`${DATA}${path}`, 'utf8'));

const productFiles = existsSync(`${DATA}products`)
  ? readdirSync(`${DATA}products`).filter((f) => f.endsWith('.json'))
  : [];

describe('data/products', () => {
  const all: Product[] = [];

  it.each(productFiles)('%s matches the product schema and is sorted by id', (file) => {
    const products = ProductFileSchema.parse(readJson(`products/${file}`));
    const ids = products.map((p) => p.id);
    expect(ids).toEqual([...ids].sort((a, b) => a.localeCompare(b)));
    all.push(...products);
  });

  it('has no id used twice across files', () => {
    expect(findDuplicateIds(all)).toEqual([]);
  });
});

