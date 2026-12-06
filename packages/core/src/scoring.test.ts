import { describe, expect, it } from 'vitest';
import {
  GOAL_COMPONENTS,
  customCriteria,
  evaluateCurve,
  isProteinSource,
  needsProteinSource,
  qualifies,
  rankProducts,
  scoreProduct,
  type GoalId,
} from './scoring';
import { makeProduct } from './testing';

const bigMac = makeProduct();

// 저당고단백서울도시락 from FoodQR (355 g pack).
const lowSugarLunchBox = makeProduct({
  id: 'foodqr-08800336399005',
  name: '저당고단백서울도시락',
  stores: ['cu'],
  serving: { label: '1팩', amount: 355, unit: 'g' },
  nutrition: { kcal: 514, protein: 37, sugar: 1, sodium: 840, satFat: 3.8, carbs: 60, fat: 14 },
});

const blackCoffee = makeProduct({
  id: 'test-americano',
  name: '아메리카노',
  category: '음료',
  stores: ['starbucks'],
  serving: { label: '1잔', amount: 355, unit: 'mL' },
  nutrition: { kcal: 10, protein: 1, sugar: 0, sodium: 10, satFat: 0, carbs: null, fat: null },
});

const score = (product = bigMac, goal: GoalId) => {
  const r = scoreProduct(product, goal);
  if (!r.scored) throw new Error(`not scored: ${r.missing.join(',')}`);
  return r;
};

describe('GOAL_COMPONENTS', () => {
  it('gives every goal weights that add up to 100', () => {
    for (const [goal, parts] of Object.entries(GOAL_COMPONENTS)) {
      expect(parts.reduce((s, p) => s + p.weight, 0), goal).toBe(100);
    }
  });
});

describe('evaluateCurve', () => {
  const lowerIsBetter = [[350, 1], [900, 0]] as const;
  const band = [[250, 0], [500, 1], [900, 1], [1300, 0]] as const;

  it('holds the end values outside the curve', () => {
    expect(evaluateCurve(lowerIsBetter, 100)).toBe(1);
    expect(evaluateCurve(lowerIsBetter, 2000)).toBe(0);
  });

  it('interpolates between points', () => {
    expect(evaluateCurve(lowerIsBetter, 625)).toBeCloseTo(0.5);
    expect(evaluateCurve(band, 375)).toBeCloseTo(0.5);
    expect(evaluateCurve(band, 700)).toBe(1);
    expect(evaluateCurve(band, 1100)).toBeCloseTo(0.5);
  });
});

describe('scoreProduct', () => {
  it('makes the breakdown add up to the total', () => {
    for (const goal of Object.keys(GOAL_COMPONENTS) as GoalId[]) {
      const r = score(bigMac, goal);
      expect(r.components.reduce((s, c) => s + c.points, 0)).toBe(r.score);
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });

  it('scores the Big Mac for weight loss from kcal, protein density, and sugar', () => {
    const r = score(bigMac, 'weight-loss');
    // 582 kcal -> 29/50, 4.6 g/100kcal -> 10/30, 8 g sugar -> 15/20
    expect(r.components.map((c) => c.points)).toEqual([29, 10, 15]);
    expect(r.score).toBe(54);
  });

  it('ranks a high-protein lunch box above a Big Mac for weight loss and high protein', () => {
    expect(score(lowSugarLunchBox, 'weight-loss').score).toBeGreaterThan(score(bigMac, 'weight-loss').score);
    expect(score(lowSugarLunchBox, 'high-protein').score).toBeGreaterThan(score(bigMac, 'high-protein').score);
  });

  it('does not let a sugary latte score well for muscle gain on calories alone', () => {
    // 제주 까망 라떼 ICED Grande: 440 kcal, 10 g protein, 45 g sugar, 11 g saturated fat.
    const latte = makeProduct({
      category: '음료',
      serving: { label: '1잔', amount: 473, unit: 'g' },
      nutrition: { kcal: 440, protein: 10, sugar: 45, sodium: 208, satFat: 11, carbs: null, fat: null },
    });
    const proteinDrink = makeProduct({
      category: '음료',
      serving: { label: '1병', amount: 250, unit: 'mL' },
      nutrition: { kcal: 120, protein: 20, sugar: 2, sodium: 150, satFat: 0.5, carbs: null, fat: null },
    });
    expect(score(latte, 'muscle-gain').score).toBeLessThan(50);
    expect(score(proteinDrink, 'muscle-gain').score).toBeGreaterThan(85);
  });

  it('gives black coffee full marks for low sugar but nothing for protein', () => {
    expect(score(blackCoffee, 'low-sugar').score).toBe(100);
    expect(score(blackCoffee, 'high-protein').score).toBeLessThan(10);
  });

  it('still gives a low-calorie protein drink full protein density', () => {
    const proteinWater = makeProduct({
      id: 'test-protein-water',
      category: '음료',
      serving: { label: '1병', amount: 350, unit: 'mL' },
      nutrition: { kcal: 50, protein: 10, sugar: 0, sodium: 50, satFat: 0, carbs: null, fat: null },
    });
    const density = score(proteinWater, 'high-protein').components.find((c) => c.metric === 'proteinDensity')!;
    expect(density.points).toBe(density.maxPoints);
  });

  it('uses per-category curves', () => {
    const asDrink = makeProduct({ category: '음료', nutrition: { kcal: 300 } });
    const asMeal = makeProduct({ category: '식사', nutrition: { kcal: 300 } });
    const kcalPoints = (p: typeof asDrink) => score(p, 'low-sugar').components.find((c) => c.metric === 'kcal')!.points;
    expect(kcalPoints(asMeal)).toBe(20);
    expect(kcalPoints(asDrink)).toBeLessThan(20);
  });

  it('cannot score a product missing a needed nutrient', () => {
    const r = scoreProduct(makeProduct({ nutrition: { sugar: null } }), 'low-sugar');
    expect(r).toEqual({ scored: false, missing: ['sugar'] });
  });

  it('does not need nutrients the goal does not use', () => {
    // Franchise data often lacks carbs and fat; no goal depends on them.
    const r = scoreProduct(makeProduct({ nutrition: { carbs: null, fat: null } }), 'weight-loss');
    expect(r.scored).toBe(true);
  });
});

describe('customCriteria', () => {
  it('scales relative weights to points that add up to 100', () => {
    expect(customCriteria({ kcal: 2, sugar: 1 })).toEqual([
      { metric: 'kcal', weight: 67 },
      { metric: 'sugar', weight: 33 },
    ]);
    expect(customCriteria({ kcal: 50, sugar: 50, sodium: 50 })!.reduce((s, c) => s + c.weight, 0)).toBe(100);
  });

  it('leaves out metrics at 0, and has nothing to score with when every weight is 0', () => {
    expect(customCriteria({ protein: 100, sodium: 0 })).toEqual([{ metric: 'protein', weight: 100 }]);
    expect(customCriteria({ kcal: 0 })).toBeNull();
    expect(customCriteria({})).toBeNull();
  });

  it('scores the same as the goal when given the goal\'s own weights', () => {
    const weights = Object.fromEntries(GOAL_COMPONENTS['muscle-gain'].map((c) => [c.metric, c.weight]));
    const custom = score(bigMac, 'muscle-gain');
    const chosen = scoreProduct(bigMac, customCriteria(weights)!);
    if (!chosen.scored) throw new Error('not scored');
    const byMetric = (r: typeof custom) => Object.fromEntries(r.components.map((c) => [c.metric, c.points]));
    expect([chosen.score, byMetric(chosen)]).toEqual([custom.score, byMetric(custom)]);
  });

  it('needs every nutrient the chosen metrics use', () => {
    const noSodium = makeProduct({ nutrition: { sodium: null } });
    expect(scoreProduct(noSodium, customCriteria({ kcal: 1 })!).scored).toBe(true);
    expect(scoreProduct(noSodium, customCriteria({ kcal: 1, sodium: 1 })!)).toEqual({ scored: false, missing: ['sodium'] });
  });
});

describe('protein sources', () => {
  const latte = makeProduct({
    id: 'test-latte',
    name: '카페라떼',
    category: '음료',
    serving: { label: '1잔', amount: 473, unit: 'mL' },
    nutrition: { kcal: 180, protein: 10, sugar: 15, sodium: 140, satFat: 5 },
  });
  // 6 g of protein, but in 450 kcal: 1.3 g per 100 kcal.
  const cake = makeProduct({ id: 'test-cake', name: '치즈케이크', category: '간식', nutrition: { kcal: 450, protein: 6, sugar: 30 } });

  it('needs 5.5 g a serving and 2.75 g per 100 kcal', () => {
    expect(isProteinSource(bigMac)).toBe(true);
    expect(isProteinSource(latte)).toBe(true);
    expect(isProteinSource(blackCoffee)).toBe(false);
    expect(isProteinSource(cake)).toBe(false);
    expect(isProteinSource(makeProduct({ nutrition: { protein: null } }))).toBe(false);
  });

  it('is required when protein outweighs every other metric', () => {
    expect(needsProteinSource('muscle-gain')).toBe(true);
    expect(needsProteinSource('high-protein')).toBe(true);
    expect(needsProteinSource('weight-loss')).toBe(false);
    expect(needsProteinSource('low-sugar')).toBe(false);
    expect(needsProteinSource(customCriteria({ protein: 30, proteinDensity: 30, kcal: 40 })!)).toBe(true);
    expect(needsProteinSource(customCriteria({ protein: 1, kcal: 1 })!)).toBe(false);
  });

  it('leaves black coffee out of a muscle-gain ranking but not out of a low-sugar one', () => {
    expect(qualifies(blackCoffee, 'muscle-gain')).toBe(false);
    expect(qualifies(blackCoffee, 'low-sugar')).toBe(true);
    expect(rankProducts([blackCoffee, latte], 'muscle-gain').map((r) => r.product.id)).toEqual(['test-latte']);
    expect(rankProducts([blackCoffee, latte], 'low-sugar')).toHaveLength(2);
  });
});

describe('rankProducts', () => {
  it('orders by score, shares ranks on ties, and puts unscored products last', () => {
    const twin = makeProduct({ id: 'twin' });
    const unknown = makeProduct({ id: 'unknown', nutrition: { kcal: null } });
    const ranked = rankProducts([unknown, bigMac, lowSugarLunchBox, twin], 'weight-loss');
    expect(ranked.map((r) => [r.product.id, r.rank])).toEqual([
      ['foodqr-08800336399005', 1],
      ['mfds-test-bigmac', 2],
      ['twin', 2],
      ['unknown', null],
    ]);
  });
});
