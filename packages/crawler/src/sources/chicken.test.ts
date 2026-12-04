import { describe, expect, it } from 'vitest';
import { kindOf, servingText } from '@jumeokbap/core';
import { parseGoobneMenu } from '../photos/goobne';
import { parseKyochonMenu } from '../photos/kyochon';
import { bbqName, bbqProduct } from '../sites/bbq';
import { bhcProducts } from '../sites/bhc';
import { CHICKEN_BRANDS, chickenName, chickenProducts } from './chicken';
import type { MfdsRow } from './mfds';

const kyochon = CHICKEN_BRANDS.find((b) => b.brand === 'kyochon')!;

const row = (name: string, kcal = '320'): MfdsRow => ({
  FOOD_CD: name,
  FOOD_NM_KR: name,
  DB_GRP_NM: '음식',
  FOOD_CAT1_NM: '튀김류',
  MAKER_NM: '교촌치킨',
  Z10500: '100.000g',
  AMT_NUM1: kcal,
  AMT_NUM3: '20',
});

describe('chicken from the public DB', () => {
  it('renames old menu names to the current ones', () => {
    expect(chickenName('교촌콤보 치킨', kyochon)).toBe('간장콤보');
    expect(chickenName('레드오리지날 치킨', kyochon)).toBe('레드한마리');
    expect(chickenName('허니순살 치킨', kyochon)).toBe('허니순살');
  });

  it('makes one product per menu item per 100 g, whatever the size', () => {
    const products = chickenProducts([row('닭튀김_레드콤보 치킨 (S)', '300'), row('닭튀김_레드콤보 치킨', '303'), row('치즈볼_고르곤 치즈볼', '373')], kyochon);
    expect(products.map((p) => [p.name, servingText(p.serving), p.nutrition.kcal, kindOf(p)])).toEqual([
      ['레드콤보', '100g 기준', 303, 'chicken'],
      ['고르곤 치즈볼', '100g 기준', 373, 'fries'],
    ]);
  });

  it('keeps the portion of a side the DB weighs per portion', () => {
    const wedge = { ...row('감자튀김_웨지감자', '231'), Z10500: '250.000g' };
    const [product] = chickenProducts([wedge], kyochon);
    expect([servingText(product!.serving), product!.nutrition.kcal]).toEqual(['1개 250g', 578]);
  });

  it('reads 굽네 menu cards', () => {
    const html = '<a href="/menu/menu_view_p?itemId=30001" class="item">\n  <span><img src="https://cdn.goob-ne.com/goobne/img/menu/a.png" alt="바질&amp;토마토 피자(S)"></span>';
    expect(parseGoobneMenu(html)).toEqual([{ name: '바질&토마토 피자(S)', image: 'https://cdn.goob-ne.com/goobne/img/menu/a.png' }]);
  });

  it('reads 교촌 menu cards', () => {
    const html = '<p class="img"><img src="/uploadFiles/TB_ITEM/간장콤보_list.png" alt="간장콤보 제품 이미지" width="300"/></p>';
    expect(parseKyochonMenu(html)).toEqual([
      { name: '간장콤보', image: `https://www.kyochon.com${encodeURI('/uploadFiles/TB_ITEM/간장콤보_list.png')}` },
    ]);
  });
});

describe('bhc', () => {
  const nutrition = { calories: '232.3', proteins: '16.1', sugars: '3.4', saturatedFat: '1.2', sodium: '544.3', carbs: '', fat: '', cholesterol: '' };

  it('makes a product per option, per 100 g, as chicken', () => {
    const products = bhcProducts(
      { productCd: '1', productNm: '맛초킹', optionList: [{ optionNm: '순살', optionImg: 'https://x/a.png', optionNutrition: nutrition }, { optionNm: '콤보', optionNutrition: nutrition }] },
      'https://x/list.png',
      true,
      '2026-12-01',
    );
    expect(products.map((p) => [p.name, p.variant, servingText(p.serving), p.nutrition.kcal, p.image, kindOf(p)])).toEqual([
      ['맛초킹', '순살', '100g 기준', 232.3, 'https://x/a.png', 'chicken'],
      ['맛초킹', '콤보', '100g 기준', 232.3, 'https://x/list.png', 'chicken'],
    ]);
  });

  it('skips sets and sauces', () => {
    const option = [{ optionNm: '기본', optionNutrition: nutrition }];
    expect(bhcProducts({ productCd: '2', productNm: '뿌링클(반)+맛초킹라이스\n+콜라500ml', optionList: option }, undefined, true, '2026-12-01')).toEqual([]);
    expect(bhcProducts({ productCd: '3', productNm: '허니버터요거트 소스', optionList: option }, undefined, false, '2026-12-01')).toEqual([]);
  });
});

describe('BBQ', () => {
  const nutrient = { calorie: 253, sugars: 0, protein: 18, saturatedFat: 2, natrium: 408 };

  it('cleans names: no [NEW] tag, no ™, a half is the same as the whole', () => {
    expect(bbqName('황금올리브치킨™핫크리스피')).toBe('황금올리브치킨 핫크리스피');
    expect(bbqName('[NEW] 쏘이뿜 반마리')).toBe('쏘이뿜');
    expect(bbqName('[황.양.반] 황올 반+양념 반')).toBe('[황.양.반] 황올 반+양념 반');
  });

  it('makes a product per item, per 100 g, as chicken or a side', () => {
    const chicken = bbqProduct({ id: 3003, menuName: '황금올리브치킨™', menuImageUrl: 'https://x/a.jpg', nutrient }, true, '2026-12-04')!;
    expect([chicken.name, servingText(chicken.serving), chicken.nutrition.kcal, chicken.nutrition.sodium, chicken.image, kindOf(chicken)]).toEqual([
      '황금올리브치킨', '100g 기준', 253, 408, 'https://x/a.jpg', 'chicken',
    ]);
    const side = bbqProduct({ id: 1, menuName: '오감볼', nutrient: { ...nutrient, calorie: 259 } }, false, '2026-12-04')!;
    expect([side.category, kindOf(side)]).toEqual(['간식', 'fries']);
  });

  it('skips items without calories or with every value at 0', () => {
    expect(bbqProduct({ id: 2, menuName: '필크런치', nutrient: null }, true, '2026-12-04')).toBeUndefined();
    expect(bbqProduct({ id: 3, menuName: 'BBQ볼(5개)', nutrient: { calorie: 0, sugars: 0, protein: 0, saturatedFat: 0, natrium: 0 } }, false, '2026-12-04')).toBeUndefined();
  });
});
