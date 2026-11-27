import { describe, expect, it } from 'vitest';
import { ProductFileSchema, ProductSchema, servingText } from './product';
import { makeProduct } from './testing';

describe('ProductSchema', () => {
  it('accepts a complete product', () => {
    expect(ProductSchema.safeParse(makeProduct()).success).toBe(true);
  });

  it('accepts missing nutrients as null', () => {
    const drink = makeProduct({
      id: 'mfds-test-latte',
      category: '음료',
      stores: ['starbucks'],
      variant: 'Grande · ICED',
      serving: { label: '1잔', amount: 473, unit: 'mL' },
      nutrition: { carbs: null, fat: null },
    });
    expect(ProductSchema.safeParse(drink).success).toBe(true);
  });

  it('rejects unknown brands, categories, and negative values', () => {
    expect(ProductSchema.safeParse(makeProduct({ stores: ['nowhere' as never] })).success).toBe(false);
    expect(ProductSchema.safeParse(makeProduct({ category: '디저트' as never })).success).toBe(false);
    expect(ProductSchema.safeParse(makeProduct({ nutrition: { sodium: -1 } })).success).toBe(false);
  });

  it('rejects ids that are not URL-safe', () => {
    expect(ProductSchema.safeParse(makeProduct({ id: '빅맥' })).success).toBe(false);
    expect(ProductSchema.safeParse(makeProduct({ id: 'Big Mac' })).success).toBe(false);
  });

  it('requires at least one store and a dated source', () => {
    expect(ProductSchema.safeParse(makeProduct({ stores: [] })).success).toBe(false);
    expect(
      ProductSchema.safeParse(makeProduct({ source: { type: 'manual', ref: 'photo', checkedAt: '11/26' } })).success,
    ).toBe(false);
  });
});

describe('ProductFileSchema', () => {
  it('parses an array of products', () => {
    expect(ProductFileSchema.parse([makeProduct()])).toHaveLength(1);
  });
});

describe('serving size', () => {
  it('may be left out for brand-site food without a weight, but not half given', () => {
    const muffin = makeProduct({ serving: { label: '1개' }, source: { type: 'brand-site', ref: '9300000006829', checkedAt: '2026-11-27' } });
    expect(ProductSchema.safeParse(muffin).success).toBe(true);
    expect(ProductSchema.safeParse(makeProduct({ serving: { label: '1개', amount: 100 } })).success).toBe(false);
  });

  it('reads as label plus size, or the label alone', () => {
    expect(servingText({ label: '1잔', amount: 355, unit: 'mL' })).toBe('1잔 355mL');
    expect(servingText({ label: '1개', amount: 1234.5, unit: 'g' })).toBe('1개 1234.5g');
    expect(servingText({ label: '1개' })).toBe('1개');
  });
});
