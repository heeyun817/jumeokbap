import { ProductSchema } from '@jumeokbap/core';
import { describe, expect, it } from 'vitest';
import { categorize, parseMenuName, rowToProduct, rowsToProducts, type MfdsRow } from './mfds';

// Shape and values from the real 버거_빅맥 버거 row (trimmed to the fields we read).
const bigMacRow: MfdsRow = {
  NUM: '3',
  FOOD_CD: 'D303-145010000-0002',
  FOOD_NM_KR: '버거_빅맥 버거',
  DB_GRP_NM: '음식',
  FOOD_CAT1_NM: '빵 및 과자류',
  MAKER_NM: '맥도날드',
  Z10500: '223.000g',
  AMT_NUM1: '261.000',
  AMT_NUM3: '12.11',
  AMT_NUM4: '13.90',
  AMT_NUM6: '22.42',
  AMT_NUM7: '3.59',
  AMT_NUM13: '404.000',
  AMT_NUM23: '25.56',
  AMT_NUM24: '4.93',
  AMT_NUM25: '',
  RESEARCH_YMD: '2024-01-01',
  UPDATE_DATE: '2026-10-13',
};

describe('parseMenuName', () => {
  it('splits type, name, temperature, and size', () => {
    expect(parseMenuName('커피_바닐라 라떼 아이스(ICED) (L)')).toEqual({ type: '커피', name: '바닐라 라떼', variant: 'ICED · L' });
    expect(parseMenuName('뱅쇼_홀리데이 레드뱅쇼 핫(HOT) (EX)')).toEqual({ type: '뱅쇼', name: '홀리데이 레드뱅쇼', variant: 'HOT · EX' });
    expect(parseMenuName('라떼_제주 까망 라떼 아이스(ICED) (Grande)')).toEqual({ type: '라떼', name: '제주 까망 라떼', variant: 'ICED · Grande' });
  });

  it('handles names without temperature, size, or type', () => {
    expect(parseMenuName('버거_빅맥 버거')).toEqual({ type: '버거', name: '빅맥 버거' });
    expect(parseMenuName('기타차_폼폼 유스베리티 (Grande)')).toEqual({ type: '기타차', name: '폼폼 유스베리티', variant: 'Grande' });
    expect(parseMenuName('케이크_딸기 생크림 (조각)')).toEqual({ type: '케이크', name: '딸기 생크림', variant: '조각' });
    expect(parseMenuName('그냥 이름')).toEqual({ type: null, name: '그냥 이름' });
  });
});

describe('categorize', () => {
  it('sorts menu types into 식사, 간식, 음료', () => {
    expect(categorize('버거', '빵 및 과자류')).toBe('식사');
    expect(categorize('샌드위치', '빵 및 과자류')).toBe('식사');
    expect(categorize('주먹밥', '밥류')).toBe('식사');
    expect(categorize('케이크', '빵 및 과자류')).toBe('간식');
    expect(categorize('감자튀김', '튀김류')).toBe('간식');
    expect(categorize('커피', '음료 및 차류')).toBe('음료');
    expect(categorize('우유', '유제품류 및 빙과류')).toBe('음료');
    expect(categorize('아이스크림', '유제품류 및 빙과류')).toBe('간식');
  });
});

describe('rowToProduct', () => {
  it('converts the Big Mac to one 223 g burger', () => {
    const product = rowToProduct(bigMacRow, 'mcdonalds')!;
    expect(ProductSchema.parse(product)).toEqual(product);
    expect(product).toMatchObject({
      name: '빅맥 버거',
      category: '식사',
      stores: ['mcdonalds'],
      serving: { label: '1개', amount: 223, unit: 'g' },
      nutrition: { kcal: 582, protein: 27, fat: 31, carbs: 50, sugar: 8, sodium: 901, satFat: 11, cholesterol: 57, transFat: null },
      source: { type: 'mfds-nutrition-db', ref: 'D303-145010000-0002', checkedAt: '2026-10-13' },
    });
    expect(product.id).toMatch(/^mcdonalds-[0-9a-f]{10}$/);
  });

  it('skips rows without a weight', () => {
    expect(rowToProduct({ ...bigMacRow, Z10500: '' }, 'mcdonalds')).toBeNull();
  });
});

describe('rowsToProducts', () => {
  it('keeps the latest of duplicate rows and skips packaged goods and other makers', () => {
    const older = { ...bigMacRow, NUM: '1', UPDATE_DATE: '2025-01-01', AMT_NUM1: '200.000' };
    const packaged = { ...bigMacRow, FOOD_NM_KR: '버거_냉동 버거', DB_GRP_NM: '가공식품' };
    const otherMaker = { ...bigMacRow, FOOD_NM_KR: '버거_다른 버거', MAKER_NM: '(주)맥도날드유통' };
    const products = rowsToProducts([older, bigMacRow, packaged, otherMaker], '맥도날드', 'mcdonalds');
    expect(products).toHaveLength(1);
    expect(products[0]!.nutrition.kcal).toBe(582);
  });
});
