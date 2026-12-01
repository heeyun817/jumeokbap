import type { Product } from '@jumeokbap/core';
import { ProductSchema } from '@jumeokbap/core';
import { describe, expect, it } from 'vitest';
import { clearImpossible, foodCategory, keepCheckedDates, readCupSize, readNumber } from './common';
import { parseComposeGallery, parseComposeItem, splitComposeName } from './compose';
import { isTopping, parseEdiyaPage, splitEdiyaName } from './ediya';
import { parseHollysPage } from './hollys';
import { parseMegaPage } from './mega';
import { parsePaikPage, splitPaikName } from './paik';
import { starbucksProduct } from './starbucks';
import { parseSubwayList, parseSubwayNutrition } from './subway';

const TODAY = '2026-11-27';
const valid = (products: (Product | null)[]) => products.forEach((p) => expect(ProductSchema.safeParse(p).success).toBe(true));

describe('common helpers', () => {
  it('reads numbers out of menu text', () => {
    expect(readNumber('(303kcal)')).toBe(303);
    expect(readNumber('1,152 mg')).toBe(1152);
    expect(readNumber('11.1g (73%)')).toBe(11.1);
    expect(readNumber('')).toBeNull();
    expect(readNumber('-')).toBeNull();
  });

  it('reads cup sizes in mL or oz', () => {
    expect(readCupSize('컵용량 : 591ml')).toBe(591);
    expect(readCupSize('12 oz')).toBe(355);
    expect(readCupSize('중량 : 80g')).toBeUndefined();
  });

  it('calls sandwiches and salads a meal, other food a snack', () => {
    expect(foodCategory('바질 치킨 토마토 샌드위치')).toBe('식사');
    expect(foodCategory('매콤 로제 구운주먹밥')).toBe('식사');
    expect(foodCategory('클래식 스콘')).toBe('간식');
    expect(foodCategory('제주 담은 현무암 쿠키 샌드')).toBe('간식');
  });

  it('keeps last run date while values stay the same', () => {
    const p = (kcal: number, checkedAt: string) =>
      starbucksProduct({ product_CD: '1', product_NM: '카페 라떼', f_CATE_CD: '//W0000001/W0000003', kcal: String(kcal) }, { oz: 12 }, checkedAt)!;
    expect(keepCheckedDates([p(180, TODAY)], [p(180, '2026-11-01')])[0]!.source.checkedAt).toBe('2026-11-01');
    expect(keepCheckedDates([p(190, TODAY)], [p(180, '2026-11-01')])[0]!.source.checkedAt).toBe(TODAY);
  });
});

describe('starbucksProduct', () => {
  it('maps the menu JSON and uses the Tall cup size for drinks', () => {
    const drink = starbucksProduct(
      {
        product_CD: '9200000002262',
        product_NM: '아이스 블랙 글레이즈드 라떼',
        f_CATE_CD: '//W0000001/W0000003',
        img_UPLOAD_PATH: 'https://www.istarbucks.co.kr',
        file_PATH: '/upload/store/skuimg/2026/02/[9200000002262]_1.jpg',
        kcal: '290',
        chabo: '40',
        sugars: '31',
        protein: '6',
        fat: '11',
        sat_FAT: '7',
        trans_FAT: '',
        sodium: '150',
      },
      { oz: 12 },
      TODAY,
    );
    expect(drink).toMatchObject({
      name: '아이스 블랙 글레이즈드 라떼',
      variant: 'Tall',
      category: '음료',
      serving: { label: '1잔', amount: 355, unit: 'mL' },
      nutrition: { kcal: 290, carbs: 40, sugar: 31, protein: 6, satFat: 7, sodium: 150, transFat: null },
      image: 'https://www.istarbucks.co.kr/upload/store/skuimg/2026/02/%5B9200000002262%5D_1.jpg',
      source: { type: 'brand-site', ref: '9200000002262', checkedAt: TODAY },
    });
    const sandwich = starbucksProduct(
      { product_CD: '9300000006829', product_NM: '무화과 잠봉 루꼴라 샌드위치', f_CATE_CD: '//W0000012/W0000033/W0000095', kcal: '375' },
      undefined,
      TODAY,
    );
    expect(sandwich).toMatchObject({ category: '식사', serving: { label: '1개' } });
    expect(sandwich!.serving.amount).toBeUndefined();
    valid([drink, sandwich]);
  });
});

describe('ediya', () => {
  it('splits size and temperature off the name', () => {
    expect(splitEdiyaName('(L) ICED 바닐라빈 딥라떼')).toEqual({ name: '바닐라빈 딥라떼', variant: 'ICED · L' });
    expect(splitEdiyaName('콘치즈설기')).toEqual({ name: '콘치즈설기' });
  });

  it('leaves out toppings but keeps drinks without a cup size and desserts', () => {
    expect(isTopping('카라멜 소스', false, 30)).toBe(true);
    expect(isTopping('냉동 바나나', false, 43)).toBe(true);
    expect(isTopping('바닐라빈 딥라떼', true, 303)).toBe(false);
    expect(isTopping('든든 베리 망고', false, 337)).toBe(false);
    expect(isTopping('(컵)소프트 아이스크림', false, 150)).toBe(false);
    expect(isTopping('에스프레소', false, 5)).toBe(false);
  });

  it('reads nutrition and cup size from a list item', () => {
    const html = `<li><div class="pro_detail" style="display:none; " id="nutri_1368"><div class="detail_con"><h2>(L) ICED 바닐라빈 딥라떼<span>(L) ICED Vanilla Bean Deep Latte</span></h2></div>
      <div class="pro_comp"><div class="pro_nutri"><dl><dt>칼로리</dt><dd>(303kcal)</dd></dl><dl><dt> 당류</dt><dd>(33g)</dd></dl><dl><dt> 단백질</dt><dd>(5g)</dd></dl>
      <dl><dt> 포화지방</dt><dd>(9g)</dd></dl><dl><dt> 나트륨</dt><dd>(119mg)</dd></dl><dl><dt> 카페인</dt><dd>(7mg)</dd></dl></div>
      <div class="pro_size">컵용량 : 520ml</div></div></div><a href="#c"><img src="/files/menu/IMG_1795573053656.png" alt=""/></a></li>`;
    const [latte] = parseEdiyaPage(html, 7, TODAY);
    expect(latte).toMatchObject({
      name: '바닐라빈 딥라떼',
      variant: 'ICED · L',
      category: '음료',
      serving: { label: '1잔', amount: 520, unit: 'mL' },
      nutrition: { kcal: 303, sugar: 33, protein: 5, satFat: 9, sodium: 119 },
      image: 'https://www.ediya.com/files/menu/IMG_1795573053656.png',
      source: { ref: 'ediya:1368' },
    });
    valid([latte!]);
  });
});

describe('parseMegaPage', () => {
  it('reads the ICE label, cup size, calories, and nutrient lines', () => {
    const html = `<li><a class="inner_modal_open"><div class="cont_gallery_list_img"><div class="cont_gallery_list_label cont_gallery_list_label2">ICE</div>
      <img src="https://img.mega-mgccoffee.com/megahp/manager/upload/menu/20261021_TSL3J4XMIy.png"></div>
      <div class="cont_text_inner text_wrap cont_text_title"><div class="text text1"><b>딥 초코 체리 프라페</b></div></div></a>
      <div class="inner_modal"><div class="cont_text_inner">컵용량 :
591ml</div><div class="cont_text_inner">1회 제공량 604kcal</div>
      <ul><li>포화지방 11.1g</li><li>당류 90.7g</li><li>나트륨 273.6mg</li><li>단백질 10.9g</li><li>카페인 26.0mg</li></ul></div></li>`;
    const [frappe] = parseMegaPage(html, 1, TODAY);
    expect(frappe).toMatchObject({
      name: '딥 초코 체리 프라페',
      variant: 'ICED',
      serving: { amount: 591, unit: 'mL' },
      nutrition: { kcal: 604, satFat: 11.1, sugar: 90.7, sodium: 273.6, protein: 10.9 },
    });
    valid([frappe!]);
  });
});

describe('parseHollysPage', () => {
  it('makes one product per temperature row of a drink table', () => {
    const html = `<div class="menu_view01" id="menuView1_1248" ><img src="//admin.hollys.co.kr/upload/menu/etc/menuEtc_1.png" alt="블랙 티라미수 라떼">
      <p><span>블랙 티라미수 라떼</span> Black Tiramisu Latte</p></div>
      <div class="menu_info02" id="menuView2_1248"><span class="ft16B" style="float:left">제품영양정보 (1회 제공량 / Regular / 354ml 기준 ( Grande / 472ml ))</span>
      <table><thead><tr><th scope="col" class="noline"></th><th scope="col">칼로리</th><th scope="col">당류</th><th scope="col">단백질</th><th scope="col">포화지방</th><th scope="col">나트륨</th><th scope="col">카페인</th></tr></thead>
      <tbody><tr><th>HOT</th><td>383 kcal</td><td>32g (32%)</td><td>11g (19%)</td><td>13.8g (92%)</td><td>211mg (11%)</td><td>128mg</td></tr>
      <tr><th>ICED</th><td>270 kcal</td><td>21g (21%)</td><td>7g (12%)</td><td>10.2g (68%)</td><td>128mg (6%)</td><td>128mg</td></tr></tbody></table></div>`;
    const products = parseHollysPage(html, true, TODAY);
    expect(products.map((p) => [p.variant, p.nutrition.kcal, p.nutrition.sugar, p.serving.amount])).toEqual([
      ['HOT · Regular', 383, 32, 354],
      ['ICED · Regular', 270, 21, 354],
    ]);
    valid(products);
  });

  it('reads food tables without a label column, per serving of a whole cake', () => {
    const html = `<div id="menuView1_1264" ><img src="//admin.hollys.co.kr/upload/menu/etc/menuEtc_2.png" alt="갓고 싶은 케이크"><p><span>갓고 싶은 케이크</span></p></div>
      <div id="menuView2_1264"><span class="ft16B" style="float:left">제품영양정보 (총 중량 330g, 1회 제공량 100g)</span>
      <table><thead><tr><th scope="col" class="noline">칼로리</th><th scope="col">당류</th><th scope="col">단백질</th><th scope="col">포화지방</th><th scope="col">나트륨</th></tr></thead>
      <tbody><tr><td class="center_t noline">305 kcal</td><td>15g (15%)</td><td>4g (7%)</td><td>11.0g (73%)</td><td>512mg (26%)</td></tr></tbody></table></div>`;
    const [cake] = parseHollysPage(html, false, TODAY);
    expect(cake).toMatchObject({
      category: '간식',
      serving: { label: '1회 제공량', amount: 100, unit: 'g' },
      nutrition: { kcal: 305, sugar: 15, protein: 4, satFat: 11, sodium: 512 },
    });
    expect(cake!.variant).toBeUndefined();
  });
});

describe('paik', () => {
  it('keeps nicknames in the name and takes only temperature or size as the variant', () => {
    expect(splitPaikName('원조커피(ICED)')).toEqual({ name: '원조커피', variant: 'ICED' });
    expect(splitPaikName('딸기 빽스치노 (basic)')).toEqual({ name: '딸기 빽스치노', variant: 'BASIC' });
    expect(splitPaikName('아이스티샷추가(아샷추)')).toEqual({ name: '아이스티샷추가(아샷추)' });
  });

  it('pairs each name with the photo before it and reads the ingredient table', () => {
    const html = `<img src="https://paikdabang.com/wp-content/uploads/2018/05/ICED-원조커피-450x588.png" alt="">
      <h3 class="font-bl">원조커피(ICED)</h3><p class="menu_ingredient_basis">※ 컵용량 : 660ml</p>
      <ul class="ingredient_table"><li><div>열량 (kcal)</div><div>633.8</div></li><li><div>나트륨 (mg)</div><div>90</div></li>
      <li><div>당류 (g)</div><div>68.1</div></li><li><div>포화지방 (g)</div><div>12</div></li><li><div>단백질 (g)</div><div>3.4</div></li></ul>`;
    const [coffee] = parsePaikPage(html, true, TODAY);
    expect(coffee).toMatchObject({
      name: '원조커피',
      variant: 'ICED',
      serving: { amount: 660, unit: 'mL' },
      nutrition: { kcal: 633.8, sodium: 90, sugar: 68.1, satFat: 12, protein: 3.4 },
      image: 'https://paikdabang.com/wp-content/uploads/2018/05/ICED-%EC%9B%90%EC%A1%B0%EC%BB%A4%ED%94%BC-450x588.png',
    });
    valid([coffee!]);
  });
});

describe('compose', () => {
  it('finds product pages on a gallery page, without the page number', () => {
    const html = `<a href="/index.php?mid=compose&amp;act=dispCafemenuGalleryItem&amp;category_srl=303364&amp;page=1&amp;item_srl=303751" class="cafemenu-menu-item">`;
    expect(parseComposeGallery(html)).toEqual(['/index.php?mid=compose&act=dispCafemenuGalleryItem&category_srl=303364&item_srl=303751']);
  });

  it('reads temperature from H-/I- and nutrition from the product page', () => {
    expect(splitComposeName('I-빅포즈 아메리카노')).toEqual({ name: '빅포즈 아메리카노', variant: 'ICED' });
    const html = `<img src="/files/attach/images/272857/751/303/a.jpg" alt="H-더블초코라떼" class="cafemenu-detail-image" id="detailImage">
      <span class="cafemenu-nutrition-label">컵용량</span>
      <span class="cafemenu-nutrition-value" id="capacity">
591<span class="cafemenu-nutrition-unit">ml</span></span>
      <span class="cafemenu-nutrition-label">칼로리</span>
      <span class="cafemenu-nutrition-value" id="calories">
580.00<span class="cafemenu-nutrition-unit">kcal</span></span>
      <span class="cafemenu-nutrition-label">당류</span>
      <span class="cafemenu-nutrition-value" id="sugars">
66.70<span class="cafemenu-nutrition-unit">g</span></span>`;
    const latte = parseComposeItem(html, '/index.php?item_srl=303878', TODAY);
    expect(latte).toMatchObject({
      name: '더블초코라떼',
      variant: 'HOT',
      serving: { label: '1잔', amount: 591, unit: 'mL' },
      nutrition: { kcal: 580, sugar: 66.7 },
      source: { ref: 'compose:303878' },
    });
    valid([latte]);
  });
});

describe('clearImpossible', () => {
  it('clears protein or sugar that holds more energy than the item, keeps the rest', () => {
    const n = clearImpossible({ kcal: 235, protein: 60, sugar: 18, sodium: 46, satFat: 8, carbs: null, fat: null, transFat: null, cholesterol: null });
    expect(n).toMatchObject({ kcal: 235, protein: null, sugar: 18, sodium: 46 });
  });
});

describe('subway', () => {
  it('reads list items and the nutrition table of an item page', () => {
    const list = `<li data-menusubsort="1"><div class="img"><img src="/upload/menu/1791792537590_jNhWrL.png" alt="램 &amp; 후무스" /></div>
      <strong class="tit">램 &amp; 후무스</strong>
      <a href="#" onclick="menuDetail(this); return false;" data-category="sandwich" data-menuitemidx="1615" class="btn_view"></a></li>`;
    expect(parseSubwayList(list)).toEqual([
      { category: 'sandwich', idx: '1615', name: '램 & 후무스', image: 'https://www.subway.co.kr/upload/menu/1791792537590_jNhWrL.png' },
    ]);
    const page = `<table>
<thead>
<TR><th scope="col">중량(g)</th>
<th scope="col">열량(kcal)</th><th scope="col">단백질(g)</th><th scope="col">포화지방(g)</th><th scope="col">당류(g)</th><th scope="col">나트륨(mg)</th>
</TR></thead><tbody>
<TR><td>241</td>
<td>406</td><td>21(38%)</td><td>3.7(25%)</td><td>6.5</td><td>680(34%)</td></TR></tbody></table>`;
    expect(parseSubwayNutrition(page)).toMatchObject({ weight: 241, nutrition: { kcal: 406, protein: 21, satFat: 3.7, sugar: 6.5, sodium: 680 } });
  });
});
