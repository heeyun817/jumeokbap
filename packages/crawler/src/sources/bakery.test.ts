import { describe, expect, it } from 'vitest';
import { kindOf } from '@jumeokbap/core';
import { parseDunkinPage } from '../photos/dunkin';
import { parseParisProducts } from '../photos/parisbaguette';
import { BAKERY_BRANDS, bakeryProducts } from './bakery';
import type { MfdsRow } from './mfds';

const spec = (brand: string) => BAKERY_BRANDS.find((b) => b.brand === brand)!;

const row = (maker: string, name: string, weight: string, year = '2025'): MfdsRow => ({
  FOOD_CD: `${maker}-${name}`,
  FOOD_NM_KR: name,
  DB_GRP_NM: '음식',
  FOOD_CAT1_NM: '빵 및 과자류',
  MAKER_NM: maker,
  Z10500: weight,
  RESEARCH_YMD: `${year}-03-01`,
  AMT_NUM1: '300',
  AMT_NUM3: '8',
});

describe('bakeryProducts', () => {
  it('keeps single items over packs and sorts by the DB food type', () => {
    const products = bakeryProducts(
      [
        row('파리바게뜨', '감자빵_강원도알감자빵 (5개입)', '160.000g'),
        row('파리바게뜨', '감자빵_강원도알감자빵', '32.00g'),
        row('파리바게뜨', '피자빵_불고기피자빵', '120.000g'),
        row('파리바게뜨', '크로켓(고로케)_야채고로케', '90.000g'),
      ],
      spec('parisbaguette'),
    );
    expect(products.map((p) => [p.name, p.variant ?? '', p.serving.amount, kindOf(p)])).toEqual([
      ['강원도알감자빵', '', 32, 'sweet-bread'],
      ['불고기피자빵', '', 120, 'savory-bread'],
      ['야채고로케', '', 90, 'savory-bread'],
    ]);
  });

  it('reads both of 던킨\'s company names, and only the latest survey for 뚜레쥬르', () => {
    const dunkin = bakeryProducts([row('던킨', '도넛_소금우유 도넛', '60.00g'), row('던킨도너츠', '도넛_보스톤크림 도넛', '67.00g', '2023')], spec('dunkin'));
    expect(dunkin.map((p) => p.name).sort()).toEqual(['보스톤크림 도넛', '소금우유 도넛']);
    // The same item under both names, with and without "도넛": the newer survey stays.
    const twice = bakeryProducts([row('던킨도너츠', '도넛_스트로베리 먼치킨 도넛', '10.00g', '2023'), row('던킨', '도넛_스트로베리 먼치킨', '10.00g', '2025')], spec('dunkin'));
    expect(twice.map((p) => p.name)).toEqual(['스트로베리 먼치킨']);
    const tlj = bakeryProducts([row('뚜레쥬르', '식빵_옛날 식빵', '400.000g', '2023'), row('뚜레쥬르', '식빵_새 식빵', '400.000g', '2025')], spec('touslesjours'));
    expect(tlj.map((p) => p.name)).toEqual(['새 식빵']);
  });
});

describe('bakery menu sources', () => {
  it('reads 파리바게뜨 products from the WordPress API', () => {
    const items = [
      { title: { rendered: '당근이세요? 케이크' }, _embedded: { 'wp:featuredmedia': [{ source_url: 'https://cdn/a.png', media_details: { sizes: { medium: { source_url: 'https://cdn/a-800.png' } } } }] } },
      { title: { rendered: '사진 없는 상품' } },
    ];
    expect(parseParisProducts(items)).toEqual([{ name: '당근이세요? 케이크', image: 'https://cdn/a-800.png' }]);
  });

  it('reads one page of 던킨\'s menu and its page count', () => {
    const page = { props: { products: { data: [{ TITLE: '페이머스 글레이즈드', MAIN_IMG_FILE: '/storage/p/a.png' }], meta: { last_page: 9 } } } };
    const html = `<div id="app" data-page="${JSON.stringify(page).replace(/"/g, '&quot;')}"></div>`;
    expect(parseDunkinPage(html)).toEqual({
      entries: [{ name: '페이머스 글레이즈드', image: 'https://www.dunkindonuts.co.kr/storage/p/a.png' }],
      lastPage: 9,
    });
  });
});
