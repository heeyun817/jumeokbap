// Validates everything in data/ so a bad crawl or a bad hand edit fails the test run.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EndorsementFileSchema, EndorserFileSchema, checkEndorsements } from './endorsement';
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

describe('data/endorsers.json and data/endorsements.json', () => {
  it('only reference existing products and endorsers', () => {
    const products = productFiles.flatMap((f) => ProductFileSchema.parse(readJson(`products/${f}`)));
    const issues = checkEndorsements(
      EndorsementFileSchema.parse(readJson('endorsements.json')),
      EndorserFileSchema.parse(readJson('endorsers.json')),
      products,
    );
    expect(issues).toEqual([]);
  });
});
