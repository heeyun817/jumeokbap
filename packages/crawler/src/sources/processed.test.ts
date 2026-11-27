import { describe, expect, it } from 'vitest';
import { ProcessedFoodIndex, coverage, makerMatches, matchProcessedFood, missingLetters, otherBrand, parseStoreName, type ProcessedFood } from './processed';

const food = (name: string, maker: string, extra: Partial<ProcessedFood> = {}): ProcessedFood => ({
  FOOD_CD: `P-${name}`,
  FOOD_NM_KR: name,
  MAKER_NM: maker,
  FOOD_CAT1_NM: '음료류',
  FOOD_REF_NM: null,
  SERVING_SIZE: '100mL',
  Z10500: '190.000mL',
  ITEM_REPORT_NO: '1',
  UPDATE_DATE: '2026-06-01',
  ...extra,
});

describe('parseStoreName', () => {
  it('splits maker, name, and pack size', () => {
    expect(parseStoreName('매일)바이오드링킹블루190ml')).toEqual({ maker: '매일', name: '바이오드링킹블루', size: { amount: 190, unit: 'mL' } });
    expect(parseStoreName('서울)후레쉬우유1L')).toEqual({ maker: '서울', name: '후레쉬우유', size: { amount: 1000, unit: 'mL' } });
    expect(parseStoreName('오리온)단백질바저당50g')).toEqual({ maker: '오리온', name: '단백질바저당', size: { amount: 50, unit: 'g' } });
    expect(parseStoreName('요거트젤리')).toEqual({ maker: null, name: '요거트젤리' });
  });
});

describe('name matching', () => {
  it('measures how much of a short store name a DB name covers', () => {
    expect(coverage('바이오드링킹블루', '바이오 프로바이오틱 드링킹요거트 블루베리')).toBeGreaterThan(0.7);
    expect(coverage('너구리얼큰', '얼큰한너구리')).toBeGreaterThan(0.7);
    expect(coverage('바이오드링킹블루', '블루베리 잼')).toBeLessThan(0.3);
  });

  it('knows store maker words that differ from company names', () => {
    expect(makerMatches('CJ', '씨제이제일제당(주)')).toBe(true);
    expect(makerMatches('매일', '매일유업(주) 광주공장')).toBe(true);
    expect(makerMatches('농심', '오뚜기')).toBe(false);
  });

  const index = new ProcessedFoodIndex([
    food('바이오 프로바이오틱 드링킹요거트 블루베리', '매일유업(주)'),
    food('바이오 프로바이오틱 드링킹요거트 딸기', '매일유업(주)'),
    food('얼큰한너구리', '(주)농심', { FOOD_CAT1_NM: '면류' }),
    food('셀렉스 프로틴 오리지널', '매일유업(주)'),
    food('셀렉스 프로틴 로우슈거', '매일유업(주)'),
  ]);

  it('links a store product to the one DB product that clearly fits', () => {
    expect(matchProcessedFood('매일)바이오드링킹블루', index)?.food.FOOD_NM_KR).toBe('바이오 프로바이오틱 드링킹요거트 블루베리');
    expect(matchProcessedFood('농심)너구리얼큰', index)?.food.FOOD_NM_KR).toBe('얼큰한너구리');
  });

  it('links nothing when two DB products fit about equally or nothing fits', () => {
    expect(matchProcessedFood('매일)셀렉스프로틴', index)).toBeNull();
    expect(matchProcessedFood('롯데)칸쵸', index)).toBeNull();
  });
});

describe('letters and brands that rule out a match', () => {
  it('rejects a DB name missing a letter of the store name, but allows one pack letter', () => {
    expect(missingLetters('오징어채', '비비고 오징어튀김')).toEqual(['채']);
    expect(missingLetters('녹차미니컵', '녹차미니롤')).toEqual(['컵']);
    expect(missingLetters('솔의눈P', '솔의눈 PinebudDrink')).toEqual([]);
    expect(missingLetters('바이오드링킹블루', '바이오 프로바이오틱 드링킹요거트 블루베리')).toEqual([]);
    expect(missingLetters('OYO사과', 'ICYOO 사과망고')).toEqual(['oyo']);
  });

  it('rejects another company brand in the DB name', () => {
    expect(otherBrand('매일', '빙그레 프로틴 스트링치즈')).toBe(true);
    expect(otherBrand('매일', '매일 바이오 드링킹요거트')).toBe(false);
    expect(otherBrand(null, '빙그레 바나나맛우유')).toBe(false);
  });
});
