// Kinds of product, for browsing across stores ("프로틴 음료만 모아보기").
// A kind comes from the product's name, its 식사·간식·음료 category, the food type the
// source gives (발효유, 액상커피), the store type, and for protein products its nutrition.
// Rules run in order and the first match wins, so specific kinds come before broad ones.

import type { Product } from './product';
import { getBrand } from './taxonomy';

export const KIND_GROUPS = ['음료', '유제품', '식사', '단백질 간식', '간식'] as const;
export type KindGroup = (typeof KIND_GROUPS)[number];

export const KINDS = [
  { id: 'protein-drink', name: '프로틴 음료', group: '음료' },
  { id: 'coffee', name: '커피', group: '음료' },
  { id: 'tea', name: '차·논커피 라떼', group: '음료' },
  { id: 'blended', name: '스무디·프라페', group: '음료' },
  { id: 'juice', name: '주스·에이드·탄산', group: '음료' },
  { id: 'drink', name: '기타 음료', group: '음료' },
  { id: 'yogurt', name: '요거트', group: '유제품' },
  { id: 'milk', name: '우유·두유', group: '유제품' },
  { id: 'cheese', name: '치즈', group: '유제품' },
  { id: 'dosirak', name: '도시락', group: '식사' },
  { id: 'gimbap', name: '김밥·주먹밥', group: '식사' },
  { id: 'sandwich', name: '샌드위치·토스트', group: '식사' },
  { id: 'burger', name: '버거', group: '식사' },
  { id: 'salad', name: '샐러드', group: '식사' },
  { id: 'noodle', name: '면', group: '식사' },
  { id: 'meal', name: '기타 식사', group: '식사' },
  { id: 'chicken-breast', name: '닭가슴살', group: '단백질 간식' },
  { id: 'egg', name: '달걀', group: '단백질 간식' },
  { id: 'protein-bar', name: '단백질바', group: '단백질 간식' },
  { id: 'sausage', name: '핫바·소시지', group: '단백질 간식' },
  { id: 'side', name: '치킨·사이드', group: '간식' },
  { id: 'bakery', name: '빵·케이크', group: '간식' },
  { id: 'ice-cream', name: '아이스크림', group: '간식' },
  { id: 'snack', name: '과자', group: '간식' },
  { id: 'dessert', name: '기타 간식', group: '간식' },
] as const satisfies readonly { id: string; name: string; group: KindGroup }[];

export type KindId = (typeof KINDS)[number]['id'];
export const KIND_IDS = KINDS.map((k) => k.id) as [KindId, ...KindId[]];

const kindById = new Map<string, (typeof KINDS)[number]>(KINDS.map((k) => [k.id, k]));
export const getKind = (id: KindId) => kindById.get(id)!;

const PROTEIN_WORDS = /프로틴|단백질|protein/i;
const YOGURT = /요거트|요구르트|그릭|요플레|비요뜨|액티비아|불가리스|야쿠르트|발효유/;
const NOT_YOGURT = /젤리|찹쌀떡|프레첼|볼|쿠키|케이크|마카롱|아이스크림|젤라또|파인트|콘$|스무디|프라페|블렌디드|에이드|플랫치노|할리치노|쉐이크|셰이크/;
const BLENDED = /스무디|프라페|프라푸치노|블렌디드|쉐이크|셰이크|빽스치노|할리치노|플랫치노|슬러시|쿨러/;
const COFFEE = /아메리카노|커피|콜드\s?브루|에스프레소|카푸치노|마[끼키]아또|마끼야또|모카|플랫\s?화이트|아인슈페너|돌체|코르타도|아포가토|브루드|에어로카노|룽고|리스트레또/;
/** A 라떼 without coffee in it. */
const NON_COFFEE_LATTE = /말차|녹차|그린티|고구마|곡물|미숫가루|초코|초콜릿|딸기|블루베리|망고|바나나|복숭아|흑임자|밀크티|티\s?라떼|쑥|토피넛|쌀|오곡|홍차|차이|블랙티|얼그레이|유자|밤|단호박|옥수수|생강|대추|팥/;
const TEA = /티$|티\s|티\(|차$|tea|캐모마일|페퍼민트|히비스커스|얼\s?그레이|루이보스|녹차|홍차|우롱|밀크티|뱅쇼|쌍화|수정과|식혜|민트|라임 모히또|아이스티/i;
const JUICE = /주스|쥬스|에이드|레모네이드|피지오|리프레셔|스파클링|탄산|사이다|콜라|소다|토닉/;
const MILK = /우유|두유|밀크(?!티|쉐이크)|아몬드\s?브리즈|오트|아몬드\s?음료/;

const DOSIRAK = /도시락/;
const GIMBAP = /김밥|주먹밥|삼각|초밥|유부초밥|밥바/;
const SANDWICH = /샌드위치|샌드|토스트|파니니|치아바타|퀘사디아|크로크|맥머핀|머핀|베이글|브리또|부리또|랩$|핫도그|크로와상 샌드/;
const SALAD = /샐러드|포케|샐$/;
const NOODLE = /면$|면\s|라면|우동|파스타|국수|짬뽕|짜장|쌀국수|누들|스파게티/;

const CHICKEN_BREAST = /닭가슴살|닭안심|치킨\s?브레스트/;
const EGG = /계란|달걀|구운란|반숙란|맥반석란/;
/** Fish-cake and sausage bars sold hot at stores. */
const SAUSAGE = /핫바|후랑크|프랑크|소시지|소세지|맥스봉|킬바사|어묵바|꼬치바/;
const PROTEIN_BAR = /단백질\s?바|프로틴\s?바|에너지\s?바|그래놀라\s?바|프로틴\s?쿠키|단백질\s?쿠키/;
const SIDE = /치킨|너겟|윙|텐더|포테이토|감자튀김|후라이|프라이|치즈스틱|코울슬로|어니언링|오징어링|떡볶이|순살|휠레|다리|양념감자/;
const ICE_CREAM = /아이스크림|소프트콘|소프트$|선데|빙수|두초빙|망코빙|젤라또|파인트|아이스바|빙과|하겐다즈|붕어싸만코|(?<!팝)콘$/;
/** Drinks that are really a bowl of shaved ice, not a drink with ice cream in it. */
const ICE_DESSERT = /빙수|두초빙|망코빙|젤라또$/;
/** Packaged snacks sold at cafes and stores. */
const SNACK_WORDS = /초콜릿|그래놀라|칩$|칩\s|전병|정과|캔디|젤리|견과|아몬드|넛츠|러스크|크런치|팝콘|양갱|강정/;
/** Burger-store meals that are chicken, not burgers. */
const CHICKEN = /통다리|순살|윙|텐더|너겟|휠레|치킨$|조각|팩$/;
const BAKERY = /케이크|케익|빵|베이글|스콘|머핀|크루아상|크로와상|도넛|도너츠|와플|크로플|롤$|타르트|마카롱|쿠키|브레드|카스텔라|휘낭시에|피낭시에|마들렌|(?<!스)파이|브라우니|티라미[수스]|바움쿠헨|설기|떡|호떡|프레첼|보스톡|데니쉬|소보로/;
const SNACK_TYPES = /과자|캔디|사탕|초콜릿|껌|스낵|비스킷|쿠키|크래커|젤리|견과|팝콘|강냉이|시리얼|웨이퍼/;

/** The kind a product belongs to. */
export function kindOf(product: Pick<Product, 'name' | 'category' | 'stores' | 'nutrition' | 'foodType'>): KindId {
  const name = product.name;
  const type = product.foodType ?? '';
  const both = `${name} ${type}`;
  const storeType = getBrand(product.stores[0]!).storeType;
  const protein = product.nutrition.protein ?? 0;

  if (product.category === '음료') {
    // Big milk lattes reach 15g of protein too; a protein drink gets a third of its energy from protein.
    const kcal = product.nutrition.kcal ?? 0;
    if (PROTEIN_WORDS.test(name) || (protein >= 10 && protein * 4 >= kcal * 0.33)) return 'protein-drink';
    if (ICE_DESSERT.test(name)) return 'ice-cream';
    if (BLENDED.test(name)) return 'blended';
    if (YOGURT.test(both) && !NOT_YOGURT.test(name)) return 'yogurt';
    if (COFFEE.test(both) || (/라떼/.test(name) && !NON_COFFEE_LATTE.test(name))) return 'coffee';
    if (TEA.test(both) || /라떼/.test(name)) return 'tea';
    if (JUICE.test(both) || /과채|음료베이스|탄산음료/.test(type)) return 'juice';
    if (MILK.test(both) || /우유|가공유|두유/.test(type)) return 'milk';
    return 'drink';
  }

  if (product.category === '식사') {
    if (storeType === 'burger') {
      if (/버거|와퍼|맥모닝/.test(name)) return 'burger';
      if (/랩$|랩\s/.test(name)) return 'sandwich';
      return CHICKEN.test(name) ? 'side' : 'burger';
    }
    if (DOSIRAK.test(both)) return 'dosirak';
    if (GIMBAP.test(both)) return 'gimbap';
    if (/버거|와퍼/.test(name)) return 'burger';
    if (SALAD.test(both)) return 'salad';
    if (SANDWICH.test(both)) return 'sandwich';
    if (NOODLE.test(both)) return 'noodle';
    return 'meal';
  }

  // 간식
  const snackType = SNACK_TYPES.test(type);
  if (CHICKEN_BREAST.test(name)) return 'chicken-breast';
  if (SAUSAGE.test(name) || /소시지|햄$/.test(type)) return 'sausage';
  if ((EGG.test(name) || /달걀|메추리알/.test(type)) && !BAKERY.test(name) && !snackType) return 'egg';
  // "소바", "밥바" end in 바 but are not bars.
  // A high-protein "…바" counts only when it is a bar snack, not a crab stick or squid bar.
  if (PROTEIN_BAR.test(name) || (/(?<!소|밥)바$/.test(name) && protein >= 8 && (!type || /과자|시리얼|초콜릿|당류/.test(type)))) return 'protein-bar';
  // At stores the DB food type says whether it is yogurt; "요거트향 캔디" is a candy.
  if (/발효유/.test(type) || (YOGURT.test(name) && !NOT_YOGURT.test(name) && (storeType !== 'convenience' || /유가공|치즈|우유/.test(type)))) return 'yogurt';
  if (/빙과|아이스크림|아이스밀크|샤베트/.test(type) || (storeType === 'burger' && /토네이도/.test(name))) return 'ice-cream';
  if (/^(우유|가공우유|가공유|두유)/.test(type)) return 'milk';
  if ((/치즈/.test(type) || /스트링\s?치즈|슬라이스\s?치즈|치즈\s?큐브/.test(name)) && !BAKERY.test(name)) return 'cheese';
  if (ICE_CREAM.test(name) && !snackType) return 'ice-cream';
  if (storeType === 'burger') return 'side';
  if (SANDWICH.test(name) && !BAKERY.test(name)) return 'sandwich';
  if (SIDE.test(name) && !snackType) return 'side';
  if (BAKERY.test(name)) return 'bakery';
  if (snackType || SNACK_WORDS.test(name)) return 'snack';
  return 'dessert';
}
