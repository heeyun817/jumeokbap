import { describe, expect, it } from 'vitest';
import { ProcessedFoodIndex, categoryOf, coverage, makerMatches, matchProcessedFood, missingLetters, otherBrand, parseStoreName, plausibleServing, servingOf, type ProcessedFood } from './processed';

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

describe('serving and plausibility', () => {
  const row = (extra: Partial<ProcessedFood>) => food('x', 'y', extra);

  it('counts a big box of cookies by its label serving, a drink by its bottle', () => {
    expect(servingOf({ amount: 194, unit: 'g' }, row({ NUTRI_AMOUNT_SERVING: '30g', Z10500: '194.000g' }))).toEqual({ amount: 30, unit: 'g', label: '1회 제공량' });
    expect(servingOf({ amount: 190, unit: 'mL' }, row({ NUTRI_AMOUNT_SERVING: '100ml', Z10500: '190.000mL' }))).toEqual({ amount: 190, unit: 'mL', label: '1개' });
  });

  it('uses the label serving when the store name has no size, and skips a big DB total', () => {
    expect(servingOf(undefined, row({ NUTRI_AMOUNT_SERVING: '40g', Z10500: '210.000g' }))).toEqual({ amount: 40, unit: 'g', label: '1회 제공량' });
    expect(servingOf(undefined, row({ NUTRI_AMOUNT_SERVING: null, Z10500: '900.000g' }))).toBeNull();
    expect(servingOf(undefined, row({ NUTRI_AMOUNT_SERVING: '200ml', Z10500: '330.000mL' }))).toEqual({ amount: 330, unit: 'mL', label: '1개' });
  });

  it('rejects packs that are not one serving or values from a wrong match', () => {
    const n = (kcal: number, protein = 1, sugar = 1) => ({ kcal, protein, sugar, sodium: 0, satFat: 0, carbs: null, fat: null, transFat: null, cholesterol: null });
    expect(plausibleServing(n(4500), { amount: 1000, unit: 'mL' })).toBe(false);
    expect(plausibleServing(n(1395), { amount: 355, unit: 'mL' })).toBe(false);
    expect(plausibleServing(n(235, 60), { amount: 50, unit: 'g' })).toBe(false);
    expect(plausibleServing(n(130, 27), { amount: 250, unit: 'mL' })).toBe(true);
  });
});

describe('categoryOf', () => {
  const food = (type: string) => ({ FOOD_CAT1_NM: '과자류·빵류 또는 떡류', FOOD_REF_NM: type }) as ProcessedFood;
  it('goes by the food type before meal words in the name', () => {
    expect(categoryOf('snack', '프레첼믹스바질토마토피자맛', food('일반과자'))).toBe('간식');
    expect(categoryOf('snack', '샌드위치크래커화이트', food('비스킷/쿠키/크래커'))).toBe('간식');
    expect(categoryOf('food', '햇반라이스크림흰쌀밥', food('아이스크림'))).toBe('간식');
  });
  it('still calls instant meals a meal', () => {
    expect(categoryOf('food', '비비고갈비탕', food('국/탕류'))).toBe('식사');
    expect(categoryOf('food', '컵누들우동맛소컵', food('국수'))).toBe('식사');
  });
});
