import { describe, expect, it } from 'vitest';
import { parseAmount, parseQuantity, per100ToServing, roundNutrient } from './normalize';

describe('parseAmount', () => {
  it('reads numbers with thousands separators', () => {
    expect(parseAmount('1,845.000')).toBe(1845);
    expect(parseAmount('261.000')).toBe(261);
  });

  it('treats blanks and junk as missing', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('  ')).toBeNull();
    expect(parseAmount(null)).toBeNull();
    expect(parseAmount(undefined)).toBeNull();
    expect(parseAmount('n/a')).toBeNull();
  });
});

describe('parseQuantity', () => {
  it('reads grams and millilitres', () => {
    expect(parseQuantity('223.000g')).toEqual({ amount: 223, unit: 'g' });
    expect(parseQuantity('94.50mL')).toEqual({ amount: 94.5, unit: 'mL' });
    expect(parseQuantity('16,500.000g')).toEqual({ amount: 16500, unit: 'g' });
  });

  it('rejects missing or unknown units', () => {
    expect(parseQuantity('')).toBeNull();
    expect(parseQuantity('3개')).toBeNull();
    expect(parseQuantity('0g')).toBeNull();
  });
});

describe('per100ToServing', () => {
  it('scales a Big Mac from per 100 g to one 223 g burger', () => {
    // Values from the MFDS nutrition DB entry 버거_빅맥 버거.
    expect(roundNutrient('kcal', per100ToServing(261, 223))).toBe(582);
    expect(roundNutrient('sodium', per100ToServing(404, 223))).toBe(901);
    expect(roundNutrient('protein', per100ToServing(12.11, 223))).toBe(27);
  });

  it('keeps missing values missing', () => {
    expect(per100ToServing(null, 223)).toBeNull();
  });
});

describe('roundNutrient', () => {
  it('rounds kcal and mg to whole numbers and grams to one decimal', () => {
    expect(roundNutrient('kcal', 581.53)).toBe(582);
    expect(roundNutrient('sodium', 900.92)).toBe(901);
    expect(roundNutrient('sugar', 8.0057)).toBe(8);
    expect(roundNutrient('satFat', 10.9939)).toBe(11);
    expect(roundNutrient('protein', 27.0053)).toBe(27);
    expect(roundNutrient('fat', 30.997)).toBe(31);
  });
});
