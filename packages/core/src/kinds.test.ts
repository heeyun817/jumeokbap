import { describe, expect, it } from 'vitest';
import { kindOf } from './kinds';
import { makeProduct } from './testing';

const drink = (name: string, nutrition = {}) => makeProduct({ name, category: '음료', stores: ['starbucks'], nutrition });
const snack = (name: string, stores: NonNullable<Parameters<typeof makeProduct>[0]>['stores'] = ['cu'], nutrition = {}) =>
  makeProduct({ name, category: '간식', stores, nutrition });

describe('kindOf', () => {
  it('tells protein drinks from big milk lattes by how much of the energy is protein', () => {
    expect(kindOf(drink('셀렉스 프로틴 오리지널', { kcal: 120, protein: 20 }))).toBe('protein-drink');
    expect(kindOf(drink('고단백 쉐이크 밀크', { kcal: 150, protein: 24 }))).toBe('protein-drink');
    expect(kindOf(drink('말차라떼', { kcal: 420, protein: 16 }))).toBe('tea');
  });

  it('tells coffee lattes from lattes without coffee', () => {
    expect(kindOf(drink('바닐라 라떼'))).toBe('coffee');
    expect(kindOf(drink('카라멜 마끼아또'))).toBe('coffee');
    expect(kindOf(drink('고구마 라떼'))).toBe('tea');
    expect(kindOf(drink('호지 글레이즈드 티 라떼'))).toBe('tea');
  });

  it('puts blended drinks, shaved ice, juice, and yogurt in their own kinds', () => {
    expect(kindOf(drink('플레인 요거트 할리치노'))).toBe('blended');
    expect(kindOf(drink('컵 망코빙'))).toBe('ice-cream');
    expect(kindOf(drink('아이스크림 카페라떼'))).toBe('coffee');
    expect(kindOf(drink('블루레몬에이드'))).toBe('juice');
    expect(kindOf(drink('플레인그릭요거트'))).toBe('yogurt');
  });

  it('uses the food type when the name does not say it', () => {
    const meal = makeProduct({ name: '뚝배기불고기정식', category: '식사', stores: ['cu'], foodType: '도시락' });
    expect(kindOf(meal)).toBe('dosirak');
  });

  it('sorts burger-store items into burgers and sides', () => {
    const meal = (name: string) => makeProduct({ name, category: '식사', stores: ['burgerking'] });
    expect(kindOf(meal('치킨킹BLT'))).toBe('burger');
    expect(kindOf(meal('오리지널스 페퍼잭 더블'))).toBe('burger');
    expect(kindOf(makeProduct({ name: '징거통다리', category: '식사', stores: ['kfc'] }))).toBe('side');
    expect(kindOf(snack('토네이도초코쿠키', ['lotteria']))).toBe('ice-cream');
    expect(kindOf(snack('양념감자', ['lotteria']))).toBe('side');
  });

  it('finds protein snacks and keeps yogurt-flavored sweets out of yogurt', () => {
    expect(kindOf(snack('하림 닭가슴살 블랙페퍼'))).toBe('chicken-breast');
    expect(kindOf(snack('맥반석 구운란 2입'))).toBe('egg');
    expect(kindOf(snack('오리온 단백질바 저당'))).toBe('protein-bar');
    expect(kindOf(snack('요거트젤리 복숭아'))).toBe('snack');
    expect(kindOf(snack('딸기요거트 마카롱', ['mega']))).toBe('bakery');
  });
});

describe('kindOf for convenience-store goods', () => {
  const goods = (name: string, category: '음료' | '간식', foodType: string) => makeProduct({ name, category, stores: ['cu'], foodType });

  it('uses the DB food type for yogurt, milk, eggs, and cheese', () => {
    expect(kindOf(goods('유자그릭', '간식', '농후발효유'))).toBe('yogurt');
    expect(kindOf(goods('바이오드링킹블루', '음료', '발효유'))).toBe('yogurt');
    expect(kindOf(goods('990바나나우유', '음료', '가공우유'))).toBe('milk');
    expect(kindOf(goods('맥반석란2입', '간식', '달걀/메추리알'))).toBe('egg');
    expect(kindOf(goods('스모크스트링치즈', '간식', '치즈'))).toBe('cheese');
  });
});

describe('kindOf corner cases from store names', () => {
  const goods = (name: string, category: '식사' | '간식' | '음료', foodType?: string) =>
    makeProduct({ name, category, stores: ['cu'], ...(foodType ? { foodType } : {}), nutrition: { kcal: 300, protein: 12 } });

  it('does not take 소바 for a bar, 스파이시 for a pie, or 팝콘 for ice cream', () => {
    expect(kindOf(goods('메밀소바', '간식', '건면'))).not.toBe('protein-bar');
    expect(kindOf(goods('감자칩핫앤스파이시', '간식', '스낵과자'))).toBe('snack');
    expect(kindOf(goods('카라멜치즈팝콘', '간식', '강냉이/팝콘'))).toBe('snack');
  });

  it('keeps yogurt-flavored sweets and egg snacks out of yogurt and eggs', () => {
    expect(kindOf(goods('요거트향츄잉캔디', '간식', '사탕'))).toBe('snack');
    expect(kindOf(goods('계란과자', '간식', '일반과자'))).toBe('snack');
  });

  it('puts hot bars and sausages in their own kind', () => {
    expect(kindOf(goods('핫바오리지널', '간식', '어묵'))).toBe('sausage');
    expect(kindOf(goods('맥스봉청양후랑크바', '간식', '소시지'))).toBe('sausage');
  });
});

describe('kindOf puts the food type before names', () => {
  const item = (name: string, foodType: string, category: '식사' | '간식' = '간식') => makeProduct({ name, category, stores: ['cu'], foodType });

  it('keeps every cookie together whether or not its name says 쿠키', () => {
    expect(kindOf(item('치즈쿠키N', '비스킷/쿠키/크래커'))).toBe('snack');
    expect(kindOf(item('에이스', '비스킷/쿠키/크래커'))).toBe('snack');
    expect(kindOf(item('리츠샌드치즈', '비스킷/쿠키/크래커'))).toBe('snack');
    expect(kindOf(makeProduct({ name: '초코칩 쿠키', category: '간식', stores: ['compose'] }))).toBe('snack');
  });

  it('lets a meal type win over a 닭가슴살 name, and sorts jerky', () => {
    expect(kindOf(item('그릴드닭가슴살샐러드랩', '샐러드', '식사'))).toBe('salad');
    expect(kindOf(item('비비고닭가슴살만두', '만두'))).toBe('meal');
    expect(kindOf(item('닭가슴살직화스테이크', '햄'))).toBe('chicken-breast');
    expect(kindOf(item('한입우육포', '육포'))).toBe('jerky');
    expect(kindOf(item('숏다리mix매운맛', '조미건어포'))).toBe('jerky');
  });
});
