import { describe, expect, it } from 'vitest';
import { parseCuList, splitCuName } from './cu';
import { findFoodQrMatch, labelToNutrition, type FoodQrNutrientRow } from './foodqr';

// Trimmed from the real productAjax.do response.
const LIST_HTML = `
<ul>
  <li class="prod_list">
    <div class="prod_img" onclick="view(28864);">
      <img src="//tqklhszfkvzk6518638.edge.naverncp.com/product/8800387754020.jpg" alt="8800387754020.jpg" class="prod_img"/>
    </div>
    <div class="prod_text">
      <div class="name" onclick="view(28864);"><p>핫)고추장제육핫도그</p></div>
      <div class="price"><strong>3,900</strong><span class="won">원</span></div>
    </div>
  </li>
  <li class="prod_list">
    <div class="prod_img"><img src="//tqklhszfkvzk6518638.edge.naverncp.com/product/8800387753627.jpg" alt="" class="prod_img"/></div>
    <div class="name"><p>도)덕연이딸원이간장찜닭</p></div>
    <div class="price"><strong>5,900</strong></div>
  </li>
</ul>`;

describe('parseCuList', () => {
  it('reads barcode, name, price, and an https photo URL', () => {
    expect(parseCuList(LIST_HTML)).toEqual([
      { barcode: '8800387754020', name: '핫)고추장제육핫도그', price: 3900, image: 'https://tqklhszfkvzk6518638.edge.naverncp.com/product/8800387754020.jpg' },
      { barcode: '8800387753627', name: '도)덕연이딸원이간장찜닭', price: 5900, image: 'https://tqklhszfkvzk6518638.edge.naverncp.com/product/8800387753627.jpg' },
    ]);
  });

  it('returns nothing for an empty page', () => {
    expect(parseCuList('<div class="prodListWrap"><ul></ul></div>')).toEqual([]);
  });
});

describe('splitCuName', () => {
  it('splits the type prefix', () => {
    expect(splitCuName('도)한돈불백정식')).toEqual({ type: '도', name: '한돈불백정식' });
    expect(splitCuName('빅삼)튀김어묵닭강정')).toEqual({ type: '빅삼', name: '튀김어묵닭강정' });
    expect(splitCuName('이름만')).toEqual({ type: null, name: '이름만' });
  });
});

describe('findFoodQrMatch', () => {
  const list = [
    { BRCD_NO: '08800387753290', PRDCT_NM: '덕연이딸원이간장찜닭', VER_NO: '1' },
    { BRCD_NO: '08800387754020', PRDCT_NM: '고추장제육핫도그', VER_NO: '1' },
    { BRCD_NO: '08801111111111', PRDCT_NM: '한돈불백정식', VER_NO: '1' },
  ];

  it('prefers an exact barcode match', () => {
    expect(findFoodQrMatch('8800387754020', '핫)아무이름', list)?.BRCD_NO).toBe('08800387754020');
  });

  it('falls back to the same name from the same company prefix', () => {
    expect(findFoodQrMatch('8800387753627', '도)덕연이딸원이간장찜닭', list)?.BRCD_NO).toBe('08800387753290');
  });

  it('does not match the same name from another company', () => {
    expect(findFoodQrMatch('8800387750000', '도)한돈불백정식', list)).toBeUndefined();
  });
});

describe('labelToNutrition', () => {
  // 저당고단백서울도시락 label rows, per total content (355 g).
  const row = (name: string, value: string, unit: string, ver = '2'): FoodQrNutrientRow => ({
    BRCD_NO: '08800336399005', VER_NO: ver, NTRTN_INDCT_CD: '총 내용량당', NTRTN_INDCT_TCT: '355.000', NTRTN_INDCT_TCD: 'g',
    NIRWMT_NM: name, CTA: value, IGRD_UCD: unit, LAST_MDFCN_DT: '2026-07-30 19:06:48',
  });
  const rows = [
    row('열량', '514.000', 'kcal'), row('나트륨', '840.000', 'mg'), row('탄수화물', '60.000', 'g'), row('당류', '1.000', 'g'),
    row('지방', '14.000', 'g'), row('트랜스지방', '0.000', 'g'), row('포화지방', '3.800', 'g'), row('콜레스테롤', '115.000', 'mg'),
    row('단백질', '37.000', 'g'), row('열량', '999.000', 'kcal', '1'),
  ];

  it('reads a per-package label and uses the latest version', () => {
    expect(labelToNutrition(rows)).toEqual({
      nutrition: { kcal: 514, protein: 37, sugar: 1, sodium: 840, satFat: 3.8, carbs: 60, fat: 14, transFat: 0, cholesterol: 115 },
      serving: { amount: 355, unit: 'g' },
      updated: '2026-07-30',
    });
  });

  it('scales a per-100 g label to the whole package', () => {
    const per100 = rows.map((r) => ({ ...r, NTRTN_INDCT_CD: '100g당', NTRTN_INDCT_TCT: '100' }));
    const result = labelToNutrition(per100, '200g');
    expect(result?.serving).toEqual({ amount: 200, unit: 'g' });
    expect(result?.nutrition.kcal).toBe(1028);
  });

  it('gives up when a per-100 g label has no package size', () => {
    const per100 = rows.map((r) => ({ ...r, NTRTN_INDCT_CD: '100g당', NTRTN_INDCT_TCT: '100' }));
    expect(labelToNutrition(per100)).toBeNull();
  });
});
