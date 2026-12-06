import { describe, expect, it } from 'vitest';
import { KINDS, KIND_GROUPS, kindOf, menuGroups } from './kinds';
import { makeProduct } from './testing';

const drink = (name: string, nutrition = {}) => makeProduct({ name, category: '음료', stores: ['starbucks'], nutrition });
const snack = (name: string, stores: NonNullable<Parameters<typeof makeProduct>[0]>['stores'] = ['cu'], nutrition = {}) =>
  makeProduct({ name, category: '간식', stores, nutrition });

describe('KINDS', () => {
  it('gives every kind a unique id and name and a known group', () => {
    expect(new Set(KINDS.map((k) => k.id)).size).toBe(KINDS.length);
    expect(new Set(KINDS.map((k) => k.name)).size).toBe(KINDS.length);
    for (const k of KINDS) expect(KIND_GROUPS).toContain(k.group);
  });
});

describe('menuGroups', () => {
  const groupOf = (store: Parameters<typeof menuGroups>[0], kind: string) =>
    menuGroups(store).find((g) => g.kinds.some((k) => k.id === kind))?.name;

  it('puts every kind in exactly one group for each store type', () => {
    for (const store of ['all', 'cafe', 'convenience', 'burger', 'restaurant', 'pizza'] as const) {
      expect(menuGroups(store).flatMap((g) => g.kinds).length).toBe(KINDS.length);
    }
  });

  it('groups a cafe menu the way a cafe does', () => {
    expect(menuGroups('cafe').map((g) => g.name)).toEqual(['커피', '논커피', '식사', '디저트', '병음료']);
    expect(groupOf('cafe', 'latte')).toBe('커피');
    expect(groupOf('cafe', 'milk')).toBe('논커피');
    expect(groupOf('cafe', 'drink-yogurt')).toBe('논커피');
    expect(groupOf('cafe', 'cookie')).toBe('디저트');
    expect(groupOf('cafe', 'bottled')).toBe('병음료');
  });

  it('groups a burger store into burgers, sides, desserts, and drinks', () => {
    expect(menuGroups('burger').map((g) => g.name)).toEqual(['버거', '치킨·사이드', '디저트', '음료']);
    expect(menuGroups('burger')[0]!.kinds.map((k) => k.id)).toEqual(['burger', 'sandwich']);
    expect(groupOf('burger', 'sandwich')).toBe('버거');
    expect(groupOf('burger', 'fries')).toBe('치킨·사이드');
    expect(groupOf('burger', 'americano')).toBe('음료');
  });

  it('opens a pizza store on pizza, with sides apart', () => {
    expect(menuGroups('pizza').map((g) => g.name)).toEqual(['피자', '사이드', '디저트', '음료']);
    expect(menuGroups('pizza')[0]!.kinds.map((k) => k.id)).toEqual(['pizza']);
    expect(groupOf('pizza', 'chicken')).toBe('사이드');
    expect(groupOf('pizza', 'noodle')).toBe('사이드');
  });

  it('keeps the overall groups for convenience stores', () => {
    expect(menuGroups('convenience').map((g) => g.name)).toEqual([...KIND_GROUPS]);
    expect(groupOf('convenience', 'milk')).toBe('유제품');
  });
});

describe('kindOf for drinks', () => {
  it('puts bottled drinks at cafes in their own kind', () => {
    const cafe = (name: string, stores: NonNullable<Parameters<typeof makeProduct>[0]>['stores']) =>
      makeProduct({ name, category: '음료', stores, nutrition: { protein: 1 } });
    expect(kindOf(cafe('망고주스 190ML', ['starbucks']))).toBe('bottled');
    expect(kindOf(cafe('(병)프루츠 스파클링 사과', ['ediya']))).toBe('bottled');
    expect(kindOf(cafe('스타벅스 클래식 밀크 티 보틀', ['starbucks']))).toBe('bottled');
    expect(kindOf(cafe('딸기주스', ['starbucks']))).toBe('juice');
  });

  it('tells protein drinks from big milk lattes by how much of the energy is protein', () => {
    expect(kindOf(drink('셀렉스 프로틴 오리지널', { kcal: 120, protein: 20 }))).toBe('protein-drink');
    expect(kindOf(drink('고단백 쉐이크 밀크', { kcal: 150, protein: 24 }))).toBe('protein-drink');
    expect(kindOf(drink('말차라떼', { kcal: 420, protein: 16 }))).toBe('tea-latte');
  });

  it('splits coffee into black, milk, and sweet', () => {
    const black = { kcal: 10, sugar: 0, protein: 1 };
    expect(kindOf(drink('아메리카노', black))).toBe('americano');
    expect(kindOf(drink('디카페인 콜드브루', black))).toBe('americano');
    expect(kindOf(drink('(ICE)헛개리카노', { kcal: 41, sugar: 2.4, protein: 1.2 }))).toBe('americano');
    expect(kindOf(drink('카페라떼'))).toBe('latte');
    expect(kindOf(drink('아이스 카푸치노'))).toBe('latte');
    expect(kindOf(drink('바닐라 라떼'))).toBe('sweet-coffee');
    expect(kindOf(drink('카라멜 마끼아또'))).toBe('sweet-coffee');
    expect(kindOf(drink('아이스크림 카페라떼'))).toBe('sweet-coffee');
  });

  it('does not call a cold brew with milk or syrup in it black coffee', () => {
    expect(kindOf(drink('콜드브루 딜라이트', { kcal: 198, sugar: 23, protein: 7 }))).toBe('sweet-coffee');
    expect(kindOf(drink('블랙&화이트 콜드 브루', { kcal: 175, sugar: 12, protein: 1 }))).toBe('latte');
    expect(kindOf(drink('민트 콜드 브루', { kcal: 100, sugar: 23, protein: 0 }))).toBe('sweet-coffee');
  });

  it('sorts canned coffee without telling words by what is in it', () => {
    const can = (name: string, kcal: number, sugar: number) =>
      makeProduct({ name, category: '음료', stores: ['cu'], foodType: '액상커피', nutrition: { kcal, sugar, protein: 1 } });
    expect(kindOf(can('TOP배럴에이지드향마일드38', 10, 0))).toBe('americano');
    expect(kindOf(can('레쓰비마일드', 120, 18))).toBe('sweet-coffee');
    expect(kindOf(can('TOP마스터라떼', 150, 12))).toBe('latte');
  });

  it('keeps lattes and chocolate without coffee apart from coffee and tea', () => {
    expect(kindOf(drink('고구마 라떼'))).toBe('tea-latte');
    expect(kindOf(drink('호지 글레이즈드 티 라떼'))).toBe('tea-latte');
    expect(kindOf(drink('쌍화라떼'))).toBe('tea-latte');
    expect(kindOf(drink('민트 초콜릿'))).toBe('tea-latte');
    expect(kindOf(drink('로얄 밀크티'))).toBe('tea-latte');
    expect(kindOf(drink('레몬 캐모마일 블렌드 티'))).toBe('tea');
    expect(kindOf(drink('아이스티샷추가(아샷추)'))).toBe('tea');
  });

  it('splits blended drinks, juice, ade, soda, and health drinks', () => {
    expect(kindOf(drink('딸기 요거트 스무디'))).toBe('smoothie');
    expect(kindOf(drink('플레인 요거트 할리치노'))).toBe('smoothie');
    expect(kindOf(drink('자바칩 프라푸치노'))).toBe('frappe');
    expect(kindOf(drink('바닐라 쉐이크'))).toBe('frappe');
    expect(kindOf(drink('블루레몬에이드'))).toBe('ade');
    expect(kindOf(drink('구아바 자스민 에이드'))).toBe('ade');
    expect(kindOf(drink('한라봉 착즙 주스'))).toBe('juice');
    expect(kindOf(drink('모구모구(리치)'))).toBe('juice');
    expect(kindOf(drink('코카콜라제로'))).toBe('soda');
    expect(kindOf(drink('게토레이레몬'))).toBe('sports');
    expect(kindOf(drink('컵 망코빙'))).toBe('bingsu');
  });
});

describe('kindOf for dairy', () => {
  const goods = (name: string, category: '음료' | '간식', foodType: string) =>
    makeProduct({ name, category, stores: ['cu'], foodType, ...(category === '음료' ? { serving: { label: '1병', amount: 200, unit: 'mL' } } : {}) });

  it('splits milk, flavored milk, soy milk, yogurt to eat and to drink, and cheese', () => {
    expect(kindOf(goods('서울우유', '음료', '우유'))).toBe('milk');
    expect(kindOf(goods('990바나나우유', '음료', '가공우유'))).toBe('flavored-milk');
    expect(kindOf(goods('베지밀B', '음료', '두유'))).toBe('soy-milk');
    expect(kindOf(goods('유자그릭', '간식', '농후발효유'))).toBe('yogurt');
    expect(kindOf(goods('바이오드링킹블루', '음료', '발효유'))).toBe('drink-yogurt');
    expect(kindOf(goods('쿨피스복숭아', '음료', '유산균음료'))).toBe('drink-yogurt');
    expect(kindOf(goods('스모크스트링치즈', '간식', '치즈'))).toBe('cheese');
    expect(kindOf(drink('플레인그릭요거트'))).toBe('drink-yogurt');
  });
});

describe('kindOf for meals', () => {
  const meal = (name: string, foodType?: string, stores: Parameters<typeof makeProduct>[0] extends infer P ? P extends { stores?: infer S } ? S : never : never = ['cu']) =>
    makeProduct({ name, category: '식사', stores, ...(foodType ? { foodType } : {}) });

  it('uses the food type when the name does not say it', () => {
    expect(kindOf(meal('뚝배기불고기정식', '도시락'))).toBe('dosirak');
    expect(kindOf(meal('참치마요', '주먹밥/김밥/초밥'))).toBe('gimbap');
    expect(kindOf(meal('컵누들우동맛소컵', '국수'))).toBe('ramen');
    expect(kindOf(meal('비빔면', '볶음/비빔라면'))).toBe('ramen');
    expect(kindOf(meal('냉메밀', '메밀국수/냉면국수'))).toBe('noodle');
    expect(kindOf(meal('햇반흑미밥', '밥류'))).toBe('rice');
    expect(kindOf(meal('비비고갈비탕', '국/탕류'))).toBe('soup');
    expect(kindOf(meal('양반전복죽', '죽'))).toBe('soup');
    expect(kindOf(meal('비비고왕교자', '만두'))).toBe('dumpling');
  });

  it('puts 삼각김밥 and 김밥 in one kind', () => {
    expect(kindOf(meal('전주비빔삼각김밥'))).toBe('gimbap');
    expect(kindOf(meal('참치마요김밥'))).toBe('gimbap');
  });

  it('sorts burger-store items into burgers and chicken', () => {
    expect(kindOf(meal('치킨킹BLT', undefined, ['burgerking']))).toBe('burger');
    expect(kindOf(meal('오리지널스 페퍼잭 더블', undefined, ['burgerking']))).toBe('burger');
    expect(kindOf(meal('징거통다리', undefined, ['kfc']))).toBe('chicken');
    expect(kindOf(snack('토네이도초코쿠키', ['lotteria']))).toBe('ice-cream');
    expect(kindOf(snack('양념감자', ['lotteria']))).toBe('fries');
    expect(kindOf(snack('팥빙수', ['lotteria']))).toBe('bingsu');
  });

  it('makes a chicken chain\'s unnamed snacks sides, not desserts', () => {
    expect(kindOf(snack('오감볼', ['bbq']))).toBe('fries');
    expect(kindOf(snack('새우스틱(2개)', ['bbq']))).toBe('fries');
    expect(kindOf(snack('BBQ 감자튀김', ['bbq']))).toBe('fries');
    expect(kindOf(snack('BBQ 떡볶이', ['bbq']))).toBe('bunsik');
    expect(kindOf(snack('에그타르트(2pcs)', ['goobne']))).toBe('pastry');
    // A cafe's unnamed snack is still a dessert.
    expect(kindOf(snack('오감볼', ['starbucks']))).toBe('dessert');
  });

  it('sorts meat packs into chicken, 안주, and side dishes', () => {
    const pack = (name: string, foodType: string) => makeProduct({ name, category: '간식', stores: ['cu'], foodType });
    expect(kindOf(pack('맥시칸양념치킨순살', '양념육'))).toBe('chicken');
    expect(kindOf(pack('화끈불닭발', '양념육'))).toBe('anju');
    expect(kindOf(pack('매콤직화곱창', '양념육'))).toBe('anju');
    expect(kindOf(pack('한돈삼겹살', '양념육'))).toBe('meat');
    expect(kindOf(pack('비비고순살고등어구이', '고등어'))).toBe('meat');
    expect(kindOf(pack('저당 오리지널 떡볶이', '떡볶이'))).toBe('bunsik');
    expect(kindOf(pack('매콤치즈 소떡소떡', '떡강정'))).toBe('bunsik');
    expect(kindOf(pack('폭립', '돼지갈비구이'))).toBe('meat');
  });
});

describe('kindOf for snacks and desserts', () => {
  const item = (name: string, foodType: string, category: '식사' | '간식' = '간식') => makeProduct({ name, category, stores: ['cu'], foodType });

  it('splits sweets by food type: chips, cookies, chocolate, candy, jelly, nuts', () => {
    expect(kindOf(item('감자칩핫앤스파이시', '스낵과자'))).toBe('chips');
    expect(kindOf(item('카라멜치즈팝콘', '강냉이/팝콘'))).toBe('chips');
    expect(kindOf(item('계란과자', '일반과자'))).toBe('chips');
    expect(kindOf(item('치즈쿠키N', '비스킷/쿠키/크래커'))).toBe('cookie');
    expect(kindOf(item('리츠샌드치즈', '비스킷/쿠키/크래커'))).toBe('cookie');
    expect(kindOf(item('가나마일드', '초콜릿'))).toBe('chocolate');
    expect(kindOf(item('빼빼로', '초콜릿과자'))).toBe('chocolate');
    expect(kindOf(item('요거트향츄잉캔디', '사탕'))).toBe('candy');
    expect(kindOf(item('하리보골드베렌', '젤리'))).toBe('jelly');
    expect(kindOf(item('하루견과', '견과류'))).toBe('nuts');
    expect(kindOf(makeProduct({ name: '초코칩 쿠키', category: '간식', stores: ['compose'] }))).toBe('cookie');
  });

  it('puts jerky and dried squid in 안주', () => {
    expect(kindOf(item('한입우육포', '육포'))).toBe('anju');
    expect(kindOf(item('숏다리mix매운맛', '조미건어포'))).toBe('anju');
  });

  it('splits bread into the kinds a bakery shelf has', () => {
    const cafe = (name: string) => makeProduct({ name, category: '간식', stores: ['mega'] });
    const bakery = (name: string, foodType: string) => makeProduct({ name, category: '간식', stores: ['parisbaguette'], foodType });
    expect(kindOf(cafe('소금빵'))).toBe('salt-bread');
    expect(kindOf(cafe('클래식 스콘'))).toBe('scone');
    expect(kindOf(cafe('AOP 버터 크루아상'))).toBe('pastry');
    expect(kindOf(cafe('플레인 베이글'))).toBe('bagel');
    expect(kindOf(bakery('2배더진한우유식빵', '식빵'))).toBe('loaf');
    expect(kindOf(bakery('크리미단팥빵', '앙금빵'))).toBe('sweet-bread');
    expect(kindOf(bakery('추억의소시지빵', '소세지빵'))).toBe('savory-bread');
    expect(kindOf(bakery('찹쌀도넛', '도넛'))).toBe('donut');
    // Filed as donuts in the DB, whatever the name says.
    expect(kindOf(bakery('던킨 카페모카롤', '도넛'))).toBe('donut');
    expect(kindOf(bakery('베리머치 퍼프', '도넛'))).toBe('donut');
    expect(kindOf(bakery('슈크림브륄레', '도넛'))).toBe('donut');
    expect(kindOf(bakery('씨앗깜파뉴', '기타빵'))).toBe('hard-bread');
    expect(kindOf(bakery('밤이통통마들렌', '머핀'))).toBe('baked');
    expect(kindOf(bakery('팥붕어빵', '기타 빵'))).toBe('bread');
  });

  it('splits cakes from roll cakes and castella', () => {
    const cafe = (name: string) => makeProduct({ name, category: '간식', stores: ['mega'] });
    expect(kindOf(cafe('뉴욕 치즈 케이크'))).toBe('cake');
    expect(kindOf(cafe('순수 우유 롤케이크'))).toBe('roll-cake');
    expect(kindOf(cafe('부드러운 생크림 카스텔라'))).toBe('roll-cake');
    expect(kindOf(cafe('고구마 카스텔라 생크림 케이크'))).toBe('cake');
  });

  it('keeps baked sweets and 떡 apart from bread', () => {
    const cafe = (name: string) => makeProduct({ name, category: '간식', stores: ['mega'] });
    expect(kindOf(cafe('딸기요거트 마카롱'))).toBe('baked');
    expect(kindOf(cafe('버터 휘낭시에'))).toBe('baked');
    expect(kindOf(cafe('꿀인절미'))).toBe('tteok');
  });

  it('splits frozen desserts into ice cream, ice bars, and 빙수', () => {
    expect(kindOf(item('하겐다즈바닐라', '아이스크림'))).toBe('ice-cream');
    expect(kindOf(item('메로나', '빙과'))).toBe('ice-bar');
    expect(kindOf(item('제주한라봉샤베트', '샤베트'))).toBe('ice-bar');
  });
});

describe('kindOf puts the food type before names', () => {
  const item = (name: string, foodType: string, category: '식사' | '간식' = '간식') => makeProduct({ name, category, stores: ['cu'], foodType });

  it('does not take 소바 for a bar', () => {
    expect(kindOf(makeProduct({ name: '메밀소바', category: '간식', stores: ['cu'], foodType: '건면', nutrition: { kcal: 300, protein: 12 } }))).not.toBe('protein-bar');
  });

  it('lets a meal type win over a 닭가슴살 name', () => {
    expect(kindOf(item('그릴드닭가슴살샐러드랩', '샐러드', '식사'))).toBe('salad');
    expect(kindOf(item('비비고닭가슴살만두', '만두'))).toBe('dumpling');
    expect(kindOf(item('닭가슴살직화스테이크', '햄'))).toBe('chicken-breast');
    const pack = makeProduct({ name: '저당닭가슴살숯불치킨맛', category: '식사', stores: ['emart24'], foodType: '도시락', nutrition: { kcal: 156 } });
    expect(kindOf(pack)).toBe('chicken-breast');
  });

  it('finds protein snacks and keeps yogurt-flavored sweets out of yogurt', () => {
    expect(kindOf(snack('하림 닭가슴살 블랙페퍼'))).toBe('chicken-breast');
    expect(kindOf(snack('맥반석 구운란 2입'))).toBe('egg');
    expect(kindOf(snack('오리온 단백질바 저당'))).toBe('protein-bar');
    expect(kindOf(item('오늘단백바카라멜', '일반과자'))).toBe('protein-bar');
    expect(kindOf(item('더단백바초코', '아이스밀크'))).toBe('ice-cream');
    expect(kindOf(snack('요거트젤리 복숭아'))).toBe('jelly');
  });

  it('splits sausages from fish cakes and hot bars', () => {
    expect(kindOf(item('핫바오리지널', '어묵'))).toBe('fishcake');
    expect(kindOf(item('맥스봉청양후랑크바', '소시지'))).toBe('sausage');
    expect(kindOf(item('스팸클래식', '햄'))).toBe('sausage');
  });
});
