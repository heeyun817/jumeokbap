import { describe, expect, it } from 'vitest';
import { ProductFileSchema, ProductSchema } from './product';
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
