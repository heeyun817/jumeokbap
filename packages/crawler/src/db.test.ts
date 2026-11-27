import { describe, expect, it } from 'vitest';
import type { Product } from '@jumeokbap/core';
import { fromRow, toRow, type ProductRow } from './db';

const latte: Product = {
  id: 'mega-01557e5307',
  name: '꿀아메리카노',
  variant: 'HOT',
  category: '음료',
  stores: ['mega'],
  foodType: '액상커피',
  serving: { label: '1잔', amount: 591, unit: 'mL' },
  nutrition: { kcal: 201.5, protein: 1.1, sugar: 36.9, sodium: 3.1, satFat: 0.2, carbs: null, fat: null, transFat: null, cholesterol: null },
  caffeine: 236,
  image: 'https://img.mega-mgccoffee.com/a.jpg',
  source: { type: 'brand-site', ref: 'a.jpg', checkedAt: '2026-11-27' },
};

describe('products table rows', () => {
  it('round-trips a product, including numbers that come back as text', () => {
    const row = toRow('mega', latte);
    expect(row).toMatchObject({ collector: 'mega', food_type: '액상커피', sat_fat: 0.2, serving_unit: 'mL', checked_at: '2026-11-27' });
    // Postgres numeric columns arrive as strings, and dates as Date objects.
    const fromDb = { ...row, kcal: '201.5', serving_amount: '591', caffeine: '236', checked_at: new Date('2026-11-27T00:00:00Z') } as ProductRow;
    expect(fromRow(fromDb)).toEqual(latte);
  });

  it('keeps a serving without a size and leaves out empty optional fields', () => {
    const muffin: Product = { ...latte, id: 'x', variant: undefined, foodType: undefined, caffeine: undefined, image: undefined, category: '간식', serving: { label: '1개' } };
    const { variant, foodType, caffeine, image, ...expected } = muffin;
    expect(fromRow(toRow('mega', muffin) as ProductRow)).toEqual(expected);
  });
});
