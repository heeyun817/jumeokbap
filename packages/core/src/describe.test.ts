import { describe, expect, it } from 'vitest';
import { describeProduct, formatNumber } from './describe';
import { makeProduct } from './testing';

describe('formatNumber', () => {
  it('drops needless decimals and adds separators', () => {
    expect(formatNumber(1380)).toBe('1,380');
    expect(formatNumber(3.8)).toBe('3.8');
    expect(formatNumber(37)).toBe('37');
  });
});

describe('describeProduct', () => {
  it('calls out high protein and almost no sugar in a lunch box', () => {
    const box = makeProduct({
      serving: { label: '1팩', amount: 355, unit: 'g' },
      nutrition: { kcal: 514, protein: 37, sugar: 1, sodium: 840, satFat: 3.8 },
    });
    expect(describeProduct(box)).toEqual({
      strengths: ['단백질 37g, 하루 기준의 67%', '당류 1g, 거의 없음'],
      cautions: [],
    });
  });

  it('warns about sugar, saturated fat, and meal-sized calories in a drink', () => {
    const latte = makeProduct({
      category: '음료',
      serving: { label: '1잔', amount: 473, unit: 'g' },
      nutrition: { kcal: 540, protein: 10, sugar: 45, sodium: 208, satFat: 11 },
    });
    const notes = describeProduct(latte);
    expect(notes.strengths).toEqual(['단백질 10g, 하루 기준의 18%']);
    expect(notes.cautions).toEqual(['당류 45g, 하루 기준의 45%', '포화지방 11g, 하루 기준의 73%', '1잔에 540kcal, 식사 한 끼 수준']);
  });

  it('flags high sodium and praises low sodium meals', () => {
    expect(describeProduct(makeProduct({ nutrition: { sodium: 1380 } })).cautions).toContain('나트륨 1,380mg, 하루 기준의 69%');
    expect(describeProduct(makeProduct({ nutrition: { sodium: 420 } })).strengths).toContain('식사인데 나트륨 420mg으로 낮은 편');
  });

  it('says nothing about nutrients the source does not provide', () => {
    const blank = makeProduct({ nutrition: { kcal: null, protein: null, sugar: null, sodium: null, satFat: null } });
    expect(describeProduct(blank)).toEqual({ strengths: [], cautions: [] });
  });
});
