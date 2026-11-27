import { describe, expect, it } from 'vitest';
import { checkProduct, findDuplicateIds } from './validate';
import { makeProduct } from './testing';

const codes = (...args: Parameters<typeof makeProduct>) => checkProduct(makeProduct(...args)).map((i) => i.code);

describe('checkProduct', () => {
  it('passes a plausible product', () => {
    // Big Mac: 50*4 + 27*4 + 31*9 = 587 kcal vs 582 kcal on the label.
    expect(codes()).toEqual([]);
  });

  it('flags kcal that does not match carbs, protein, and fat', () => {
    expect(codes({ nutrition: { kcal: 2582 } })).toEqual(['energy-mismatch']);
  });

  it('skips the energy check when a macro is missing', () => {
    expect(codes({ nutrition: { kcal: 2582, carbs: null } })).toEqual([]);
  });

  it('flags sugar above carbs and saturated fat above fat', () => {
    expect(codes({ nutrition: { sugar: 60 } })).toContain('sugar-over-carbs');
    expect(codes({ nutrition: { satFat: 40 } })).toContain('satfat-over-fat');
  });

  it('flags macros heavier than the serving itself', () => {
    expect(codes({ serving: { label: '1개', amount: 50, unit: 'g' } })).toContain('macros-over-weight');
  });

  it('does not compare macros to a volume', () => {
    expect(codes({ serving: { label: '1잔', amount: 50, unit: 'mL' } })).not.toContain('macros-over-weight');
  });

  it('flags implausible sodium', () => {
    expect(codes({ nutrition: { sodium: 9000 } })).toEqual(['sodium-too-high']);
  });
});

describe('findDuplicateIds', () => {
  it('lists ids used more than once', () => {
    const a = makeProduct({ id: 'a' });
    const b = makeProduct({ id: 'b' });
    expect(findDuplicateIds([a, b, a])).toEqual(['a']);
    expect(findDuplicateIds([a, b])).toEqual([]);
  });
});

describe('nutrient-over-energy', () => {
  it('flags protein or sugar with more energy than the whole item', () => {
    const macaron = makeProduct({ nutrition: { kcal: 235, protein: 60, sugar: 18, carbs: null, fat: null } });
    expect(checkProduct(macaron).map((i) => i.code)).toContain('nutrient-over-energy');
    const latte = makeProduct({ nutrition: { kcal: 180, protein: 10, sugar: 17, carbs: null, fat: null } });
    expect(checkProduct(latte).map((i) => i.code)).not.toContain('nutrient-over-energy');
  });
});
