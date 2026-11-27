// Kinds of product, for browsing across stores ("프로틴 음료만 모아보기").
// A kind comes first from the food type the source gives (발효유, 비스킷/쿠키/크래커), then
// from the name for products without one (cafe menus). A few names that say more than the
// type (닭가슴살, 단백질바, 프로틴 음료) come before both.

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
  { id: 'jerky', name: '육포·건어물', group: '단백질 간식' },
  { id: 'side', name: '치킨·사이드', group: '간식' },
  { id: 'bakery', name: '빵·케이크', group: '간식' },
  { id: 'ice-cream', name: '아이스크림', group: '간식' },
  { id: 'snack', name: '과자·쿠키', group: '간식' },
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
/** Packaged snacks and cookies sold at cafes and stores. */
const SNACK_WORDS = /쿠키|비스킷|크래커|초콜릿|그래놀라|칩$|칩\s|전병|정과|캔디|젤리|견과|아몬드|넛츠|러스크|크런치|팝콘|양갱|강정/;
/** Burger-store meals that are chicken, not burgers. */
const CHICKEN = /통다리|순살|윙|텐더|너겟|휠레|치킨$|조각|팩$/;
const BAKERY = /케이크|케익|빵|베이글|스콘|머핀|크루아상|크로와상|도넛|도너츠|와플|크로플|롤$|타르트|마카롱|브레드|카스텔라|휘낭시에|피낭시에|마들렌|(?<!스)파이|브라우니|티라미[수스]|바움쿠헨|설기|떡|호떡|프레첼|보스톡|데니쉬|소보로/;

/**
 * Food types (from the nutrition DB, store prefixes, or brand menus) and the kind each one is.
 * A food type is the most reliable signal there is, so it decides before any name rule:
 * every 비스킷/쿠키/크래커 is a snack whether or not "쿠키" is in its name.
 */
const KIND_BY_TYPE: readonly [RegExp, KindId][] = [
  [/농후발효유|^발효유$/, 'yogurt'],
  [/^우유$|가공우유|가공유|^두유/, 'milk'],
  [/치즈/, 'cheese'],
  [/달걀|메추리알/, 'egg'],
  [/커피|원두/, 'coffee'],
  [/액상차|고형차|침출차/, 'tea'],
  [/과·채|탄산음료|농축음료|음료베이스/, 'juice'],
  [/아이스크림|아이스밀크|빙과|샤베트/, 'ice-cream'],
  [/비스킷|쿠키|크래커|과자|웨이퍼|강냉이|팝콘|사탕|캐러멜|젤리|초콜릿|껌|^김$|견과|시리얼/, 'snack'],
  [/케이크|빵|도넛|페이스트리|파이|타르트|마카롱|다쿠아즈|카스텔라|휘낭시에|피낭시에|마들렌|스콘|머핀|베이글|바게트|치아바타|생지|떡/, 'bakery'],
  [/소시지|햄$|어묵|어육/, 'sausage'],
  [/육포|건어포|건어물/, 'jerky'],
  [/양념육|식육간편조리|기타 식육가공품/, 'side'],
  [/도시락/, 'dosirak'],
  [/김밥|주먹밥/, 'gimbap'],
  [/햄버거/, 'burger'],
  [/샌드위치|핫도그/, 'sandwich'],
  [/샐러드/, 'salad'],
  [/면$|라면|국수|우동|파스타/, 'noodle'],
  [/피자|만두|밥류|죽$/, 'meal'],
];

const MEAL_KINDS: ReadonlySet<KindId> = new Set(['dosirak', 'gimbap', 'sandwich', 'burger', 'salad', 'noodle', 'meal']);

/** The kind a product belongs to: a meal type, a few names that say it best, the food type, then the name. */
export function kindOf(product: Pick<Product, 'name' | 'category' | 'stores' | 'nutrition' | 'foodType'>): KindId {
  const name = product.name;
  const type = product.foodType ?? '';
  const protein = product.nutrition.protein ?? 0;
  const kcal = product.nutrition.kcal ?? 0;

  const byType = KIND_BY_TYPE.find(([pattern]) => pattern.test(type))?.[1];
  // A meal type wins over any name: "닭가슴살샐러드랩" is a salad, "닭가슴살만두" a meal.
  if (byType && MEAL_KINDS.has(byType)) return byType;

  // Names that say more than the food type: a protein shake is a "액상음료" in the DB.
  if (product.category === '음료') {
    // Big milk lattes reach 15g of protein too; a protein drink gets a third of its energy from protein.
    if (PROTEIN_WORDS.test(name) || (protein >= 10 && protein * 4 >= kcal * 0.33)) return 'protein-drink';
  } else {
    if (CHICKEN_BREAST.test(name)) return 'chicken-breast';
    if (PROTEIN_BAR.test(name)) return 'protein-bar';
  }
  if (byType) return byType;

  if (product.category === '음료') return drinkByName(name);
  if (product.category === '식사') return mealByName(product);
  return snackByName(product);
}

function drinkByName(name: string): KindId {
  if (ICE_DESSERT.test(name)) return 'ice-cream';
  if (BLENDED.test(name)) return 'blended';
  if (YOGURT.test(name) && !NOT_YOGURT.test(name)) return 'yogurt';
  if (COFFEE.test(name) || (/라떼/.test(name) && !NON_COFFEE_LATTE.test(name))) return 'coffee';
  if (TEA.test(name) || /라떼/.test(name)) return 'tea';
  if (JUICE.test(name)) return 'juice';
  if (MILK.test(name)) return 'milk';
  return 'drink';
}

function mealByName(product: Pick<Product, 'name' | 'stores'>): KindId {
  const { name } = product;
  if (getBrand(product.stores[0]!).storeType === 'burger') {
    if (/버거|와퍼|맥모닝/.test(name)) return 'burger';
    if (/랩$|랩\s/.test(name)) return 'sandwich';
    return CHICKEN.test(name) ? 'side' : 'burger';
  }
  if (DOSIRAK.test(name)) return 'dosirak';
  if (GIMBAP.test(name)) return 'gimbap';
  if (/버거|와퍼/.test(name)) return 'burger';
  if (SALAD.test(name)) return 'salad';
  if (SANDWICH.test(name)) return 'sandwich';
  if (NOODLE.test(name)) return 'noodle';
  return 'meal';
}

/** Snacks without a food type: cafe desserts, burger sides, a few store items. */
function snackByName(product: Pick<Product, 'name' | 'stores' | 'nutrition'>): KindId {
  const { name } = product;
  const storeType = getBrand(product.stores[0]!).storeType;
  const protein = product.nutrition.protein ?? 0;
  if (SAUSAGE.test(name)) return 'sausage';
  if (EGG.test(name) && !BAKERY.test(name) && !SNACK_WORDS.test(name)) return 'egg';
  // A high-protein "…바" is a protein bar; "소바", "밥바" end in 바 but are not bars.
  if (/(?<!소|밥)바$/.test(name) && protein >= 8) return 'protein-bar';
  if (YOGURT.test(name) && !NOT_YOGURT.test(name) && storeType !== 'convenience') return 'yogurt';
  if (/스트링\s?치즈|슬라이스\s?치즈|치즈\s?큐브/.test(name)) return 'cheese';
  if (storeType === 'burger') return /토네이도|아이스크림|소프트콘|선데/.test(name) ? 'ice-cream' : 'side';
  if (ICE_CREAM.test(name)) return 'ice-cream';
  if (SANDWICH.test(name) && !BAKERY.test(name)) return 'sandwich';
  if (SIDE.test(name)) return 'side';
  if (BAKERY.test(name)) return 'bakery';
  if (SNACK_WORDS.test(name)) return 'snack';
  return 'dessert';
}
