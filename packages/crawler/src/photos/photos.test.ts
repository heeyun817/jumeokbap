import type { Product } from '@jumeokbap/core';
import { describe, expect, it } from 'vitest';
import { attachPhotos, keepPreviousPhotos, photoKey } from './match';
import { parseLotteriaMenu } from './lotteria';
import { parseMcdonaldsList } from './mcdonalds';

const product = (name: string, variant?: string, image?: string): Product => ({
  id: `test-${name}-${variant ?? ''}`.replace(/[^a-z0-9-]/gi, 'x').toLowerCase(),
  name,
  ...(variant ? { variant } : {}),
  category: '음료',
  stores: ['starbucks'],
  serving: { label: '1잔', amount: 355, unit: 'mL' },
  nutrition: { kcal: 10, protein: 1, sugar: 0, sodium: 10, satFat: 0, carbs: null, fat: null, transFat: null, cholesterol: null },
  ...(image ? { image } : {}),
  source: { type: 'mfds-nutrition-db', ref: 'x', checkedAt: '2026-11-26' },
});

describe('photoKey', () => {
  it('ignores spacing, brackets, and temperature words', () => {
    expect(photoKey('씨앗호떡라떼 (HOT)')).toBe('씨앗호떡라떼');
    expect(photoKey('아이스 카페 아메리카노')).toBe('카페아메리카노');
    expect(photoKey('Cafe Latte ICED')).toBe('cafelatte');
  });
});

describe('attachPhotos', () => {
  const entries = [
    { name: '카페 아메리카노', image: 'https://img/hot.jpg' },
    { name: '아이스 카페 아메리카노', image: 'https://img/iced.jpg' },
    { name: '빅맥', image: 'https://img/bigmac.jpg' },
    { name: '빽사이즈 초코라떼', image: 'https://img/choco.jpg' },
    { name: '아이스티샷추가(아샷추)', image: 'https://img/ashot.jpg' },
  ];

  it('matches exact names and prefers the iced photo for ICED variants', () => {
    const { products } = attachPhotos([product('카페 아메리카노', 'HOT · Tall'), product('카페 아메리카노', 'ICED · Tall')], entries);
    expect(products.map((p) => p.image)).toEqual(['https://img/hot.jpg', 'https://img/iced.jpg']);
  });

  it('matches when one side adds 버거, reorders words, or adds a nickname', () => {
    const { products, matched } = attachPhotos(
      [product('빅맥 버거'), product('초코 라떼 빽사이즈'), product('아이스티샷추가 아샷추')],
      entries,
    );
    expect(matched).toBe(3);
    expect(products.map((p) => p.image)).toEqual(['https://img/bigmac.jpg', 'https://img/choco.jpg', 'https://img/ashot.jpg']);
  });

  it('does not match a longer name that is a different flavor or a word hidden inside another', () => {
    const more = [
      { name: '얼그레이', image: 'https://img/earlgrey.jpg' },
      { name: '디카페인 콜드브루 라떼', image: 'https://img/decaf-coldbrew.jpg' },
      { name: '청도홍시주스', image: 'https://img/hongsi.jpg' },
      { name: '쿠키프라페', image: 'https://img/frappe.jpg' },
      { name: '불고기 버거', image: 'https://img/bulgogi.jpg' },
    ];
    const { products } = attachPhotos(
      [product('피치 얼그레이'), product('디카페인 카페 라떼'), product('홍시주스'), product('쿠키프라페 마카롱'), product('더블불고기 버거')],
      more,
    );
    expect(products.map((p) => p.image)).toEqual([undefined, undefined, 'https://img/hongsi.jpg', undefined, undefined]);
  });

  it('does not give a whole chicken\'s photo to its wings, even with a one-letter word', () => {
    const { products } = attachPhotos([product('오븐 바사삭 윙'), product('오븐바사삭')], [{ name: '오븐 바사삭', image: 'https://img/oven.png' }]);
    expect(products.map((p) => p.image)).toEqual([undefined, 'https://img/oven.png']);
  });

  it('uses the regular drink photo for a decaf drink, and handles spelling differences', () => {
    const more = [{ name: '(L) HOT 카라멜 마끼아또', image: 'https://img/caramel.jpg' }];
    const { products } = attachPhotos([product('디카페인 카라멜 마끼야또', 'HOT · L')], more);
    expect(products[0]!.image).toBe('https://img/caramel.jpg');
  });

  it('matches names with the brand in front', () => {
    const { products } = attachPhotos([product('새우 버거')], [{ name: '리아 새우', image: 'https://img/shrimp.jpg' }]);
    expect(products[0]!.image).toBe('https://img/shrimp.jpg');
  });

  it('leaves products alone when nothing is close, and reports them', () => {
    const { products, unmatched } = attachPhotos([product('단호박 크림 수프'), product('빅')], entries);
    expect(products.every((p) => !p.image)).toBe(true);
    expect(unmatched).toEqual(['단호박 크림 수프', '빅']);
  });

  it('keeps a photo a product already has', () => {
    const { products } = attachPhotos([product('빅맥 버거', undefined, 'https://img/own.jpg')], entries);
    expect(products[0]!.image).toBe('https://img/own.jpg');
  });
});

describe('keepPreviousPhotos', () => {
  it('copies photos from the last run by product id', () => {
    const previous = [product('빅맥 버거', undefined, 'https://img/old.jpg')];
    expect(keepPreviousPhotos([product('빅맥 버거')], previous)[0]!.image).toBe('https://img/old.jpg');
  });
});

describe('parseLotteriaMenu', () => {
  it('reads the alt text and asks the image server for a larger size', () => {
    const html = `<img src="https://img.lotteeatz.com/upload/product/2026/11/17/1_0.png/dims/resize/x214/optimize"
      alt="리아 불고기" class="mn-card-img">`;
    expect(parseLotteriaMenu(html)).toEqual([
      { name: '리아 불고기', image: 'https://img.lotteeatz.com/upload/product/2026/11/17/1_0.png/dims/resize/x400/optimize' },
    ]);
  });
});

describe('parseMcdonaldsList', () => {
  it('cleans trademark tags and marks set and combo photos as fallbacks', () => {
    const json = {
      resultObject: {
        list: [
          { korName: '빅맥<sub class=reg>®</sub> 세트', pcImageUrl: '/upload/big.png' },
          { korName: '소시지 에그 맥머핀 콤보', pcImageUrl: '/upload/combo.png' },
          { korName: '불고기 버거', pcImageUrl: '/upload/2026/01/불고기.png' },
          { korName: '맥너겟<sub>®</sub> 4조각', pcImageUrl: '' },
        ],
      },
    };
    expect(parseMcdonaldsList(json)).toEqual([
      { name: '빅맥 세트', image: 'https://www.mcdonalds.co.kr/upload/big.png', fallback: true },
      { name: '소시지 에그 맥머핀 콤보', image: 'https://www.mcdonalds.co.kr/upload/combo.png', fallback: true },
      { name: '불고기 버거', image: 'https://www.mcdonalds.co.kr/upload/2026/01/%EB%B6%88%EA%B3%A0%EA%B8%B0.png' },
    ]);
  });

  it('also lists 맥크리스피 without 치킨, as the nutrition DB names it', () => {
    const json = { resultObject: { list: [{ korName: '맥크리스피™ 치킨 디럭스 세트', pcImageUrl: '/upload/m.png' }] } };
    expect(parseMcdonaldsList(json).map((e) => e.name)).toEqual(['맥크리스피 치킨 디럭스 세트', '맥크리스피 디럭스 세트']);
  });
});

describe('fallback photos and bracket nicknames', () => {
  it('uses a set photo only when the item itself has no photo', () => {
    const entries = [
      { name: '불고기 버거 세트', image: 'https://img/bulgogi-set.jpg', fallback: true },
      { name: '불고기 버거', image: 'https://img/bulgogi.jpg' },
      { name: '빅맥 세트', image: 'https://img/bigmac-set.jpg', fallback: true },
    ];
    const { products } = attachPhotos([product('불고기 버거'), product('빅맥 버거')], entries);
    expect(products.map((p) => p.image)).toEqual(['https://img/bulgogi.jpg', 'https://img/bigmac-set.jpg']);
  });

  it('matches a nickname in brackets exactly, but not as part of a longer name', () => {
    const entries = [{ name: '리아 불고기 더블(빅불)', image: 'https://img/bigbul.jpg' }];
    const { products } = attachPhotos([product('빅불 버거'), product('빅불고기 샌드')], entries);
    expect(products.map((p) => p.image)).toEqual(['https://img/bigbul.jpg', undefined]);
  });
});
