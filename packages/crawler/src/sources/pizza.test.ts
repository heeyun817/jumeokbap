import { describe, expect, it } from 'vitest';
import { kindOf } from '@jumeokbap/core';
import { parseDominosMenu } from '../photos/dominos';
import { parsePizzaschoolMenu } from '../photos/pizzaschool';
import type { MfdsRow } from './mfds';
import { PIZZA_BRANDS, brandRows, pizzaBrandProducts, splitCrust } from './pizza';

const spec = (brand: string) => PIZZA_BRANDS.find((b) => b.brand === brand)!;

const row = (maker: string, name: string, weight: string, year = '2025', kcal = '250'): MfdsRow => ({
  FOOD_CD: `${maker}-${name}`,
  FOOD_NM_KR: name,
  DB_GRP_NM: '음식',
  FOOD_CAT1_NM: '빵 및 과자류',
  MAKER_NM: maker,
  Z10500: weight,
  RESEARCH_YMD: `${year}-03-01`,
  UPDATE_DATE: `${year}-06-01`,
  AMT_NUM1: kcal,
  AMT_NUM3: '11',
  AMT_NUM13: '500',
});

describe('splitCrust', () => {
  it('takes the crust off the end, with or without a space', () => {
    expect(splitCrust('리얼불고기 피자 오리지널', spec('dominos').crusts)).toEqual({ name: '리얼불고기 피자', crust: '오리지널' });
    expect(splitCrust('LA BBQ 불고기오리지널', spec('pizzahut').crusts)).toEqual({ name: 'LA BBQ 불고기', crust: '오리지널' });
    expect(splitCrust('LA BBQ 불고기치즈크러스트 골드', spec('pizzahut').crusts)).toEqual({ name: 'LA BBQ 불고기', crust: '치즈크러스트 골드' });
    expect(splitCrust('고구마 피자', spec('pizzaschool').crusts)).toEqual({ name: '고구마 피자', crust: '' });
  });
});

describe('pizzaBrandProducts', () => {
  it('keeps one product per pizza at the usual size and crust, per slice', () => {
    const rows = [
      row('도미노피자', '피자_리얼불고기 피자 오리지널 (L)', '922.000g'),
      row('도미노피자', '피자_리얼불고기 피자 씬 (L)', '587.000g'),
      row('도미노피자', '피자_리얼불고기 피자 오리지널 (M)', '600.000g'),
    ];
    const [pizza, ...rest] = pizzaBrandProducts(rows, spec('dominos'));
    expect(rest).toHaveLength(0);
    expect(pizza).toMatchObject({ name: '리얼불고기 피자', variant: 'L 오리지널', category: '식사', foodType: '피자' });
    expect(pizza!.serving).toEqual({ label: '1조각 (8조각 중)', amount: 115, unit: 'g' });
    // 250 kcal per 100 g x 115 g.
    expect(pizza!.nutrition.kcal).toBe(288);
  });

  it('counts a one-person pizza as one serving and keeps the brand\'s other menu items', () => {
    const rows = [row('고피자', '피자_불새피자', '432.000g'), row('고피자', '스파게티_까르보나라 파스타', '384.000g')];
    const products = pizzaBrandProducts(rows, spec('gopizza'));
    expect(products.map((p) => [p.name, p.serving.label, kindOf(p)])).toEqual([
      ['불새피자', '1판', 'pizza'],
      ['까르보나라 파스타', '1개', 'noodle'],
    ]);
  });

  it('merges names written with and without spaces, and calls a 치즈버거 pizza a pizza', () => {
    const rows = [row('파파존스', '피자_가든 스페셜 (F)', '1,047.000g'), row('파파존스', '피자_가든스페셜 (L)', '778.000g'), row('파파존스', '피자_더블 치즈버거 피자 (L)', '789.000g')];
    const products = pizzaBrandProducts(rows, spec('papajohns'));
    expect(products.map((p) => `${p.name} ${p.variant}`)).toEqual(['가든스페셜 피자 L', '더블 치즈버거 피자 L']);
    expect(kindOf(products[1]!)).toBe('pizza');
  });

  it('uses only the latest survey year for brands without a menu page', () => {
    const rows = [row('피자헛', '피자_옛날 피자오리지널 (L)', '800.000g', '2023'), row('피자헛', '피자_새 피자오리지널 (L)', '800.000g', '2025')];
    expect(brandRows(rows, spec('pizzahut')).map((r) => r.FOOD_NM_KR)).toEqual(['피자_새 피자오리지널 (L)']);
  });
});

describe('pizza menu pages', () => {
  it('reads 도미노 cards and skips half-and-half', () => {
    const html = `<img class="lazyload" src="bg.gif" data-src="https://cdn.dominos.co.kr/admin/upload/goods/a.jpg" onerror="x" alt="리얼불고기" />
      <img class="lazyload" src="bg.gif" data-src="https://cdn.dominos.co.kr/admin/upload/goods/b.jpg" onerror="x" alt="무진장 슈림프 스테이크+포테이토" />`;
    expect(parseDominosMenu(html)).toEqual([{ name: '리얼불고기', image: 'https://cdn.dominos.co.kr/admin/upload/goods/a.jpg' }]);
  });

  it('reads 피자스쿨 cards', () => {
    const html = `<a href="http://pizzaschool.net/menu/%ec%bd%98/" title='콘치즈피자' class='grid-image'> <img post-id="1" src="data:image/png;base64,AAA" data-src="https://lh3.googleusercontent.com/pw/x=w800" /></a>`;
    expect(parsePizzaschoolMenu(html)).toEqual([{ name: '콘치즈피자', image: 'https://lh3.googleusercontent.com/pw/x=w800' }]);
  });
});
