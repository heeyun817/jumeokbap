// Kinds of product, for browsing across stores ("프로틴 음료만 모아보기", "젤리만 모아보기").
// A kind comes first from the food type the source gives (발효유, 비스킷/쿠키/크래커), then
// from the name for products without one (cafe menus). A few names that say more than the
// type (닭가슴살, 단백질바, 프로틴 음료) come before both.

import type { Product } from './product';
import { getBrand, type StoreType } from './taxonomy';

/** Groups shown as tabs, in this order. */
export const KIND_GROUPS = ['식사', '커피', '음료', '유제품', '단백질 간식', '과자·안주', '빵', '디저트'] as const;
export type KindGroup = (typeof KIND_GROUPS)[number];

export const KINDS = [
  { id: 'dosirak', name: '도시락', group: '식사' },
  { id: 'gimbap', name: '김밥·주먹밥', group: '식사' },
  { id: 'sandwich', name: '샌드위치·토스트', group: '식사' },
  { id: 'burger', name: '버거', group: '식사' },
  { id: 'salad', name: '샐러드', group: '식사' },
  { id: 'ramen', name: '라면', group: '식사' },
  { id: 'noodle', name: '면·파스타', group: '식사' },
  { id: 'rice', name: '밥·덮밥', group: '식사' },
  { id: 'soup', name: '죽·국·찌개', group: '식사' },
  { id: 'dumpling', name: '만두', group: '식사' },
  { id: 'pizza', name: '피자', group: '식사' },
  { id: 'bunsik', name: '떡볶이·분식', group: '식사' },
  { id: 'chicken', name: '치킨', group: '식사' },
  { id: 'fries', name: '감자튀김·사이드', group: '식사' },
  { id: 'meat', name: '고기·반찬', group: '식사' },
  { id: 'meal', name: '기타 식사', group: '식사' },
  { id: 'americano', name: '아메리카노', group: '커피' },
  { id: 'latte', name: '카페라떼', group: '커피' },
  { id: 'sweet-coffee', name: '달콤한 커피', group: '커피' },
  { id: 'protein-drink', name: '프로틴 음료', group: '음료' },
  { id: 'tea-latte', name: '논커피 라떼·초코', group: '음료' },
  { id: 'tea', name: '차·아이스티', group: '음료' },
  { id: 'smoothie', name: '스무디', group: '음료' },
  { id: 'frappe', name: '프라페·쉐이크', group: '음료' },
  { id: 'juice', name: '주스', group: '음료' },
  { id: 'ade', name: '에이드', group: '음료' },
  { id: 'soda', name: '탄산음료', group: '음료' },
  { id: 'sports', name: '이온·건강음료', group: '음료' },
  { id: 'bottled', name: '병음료', group: '음료' },
  { id: 'drink', name: '기타 음료', group: '음료' },
  { id: 'milk', name: '우유', group: '유제품' },
  { id: 'flavored-milk', name: '맛우유', group: '유제품' },
  { id: 'soy-milk', name: '두유·식물성 음료', group: '유제품' },
  { id: 'yogurt', name: '떠먹는 요거트', group: '유제품' },
  { id: 'drink-yogurt', name: '마시는 요구르트', group: '유제품' },
  { id: 'cheese', name: '치즈', group: '유제품' },
  { id: 'chicken-breast', name: '닭가슴살', group: '단백질 간식' },
  { id: 'egg', name: '달걀', group: '단백질 간식' },
  { id: 'protein-bar', name: '단백질바', group: '단백질 간식' },
  { id: 'sausage', name: '소시지·햄', group: '단백질 간식' },
  { id: 'fishcake', name: '어묵·핫바', group: '단백질 간식' },
  { id: 'tofu', name: '두부', group: '단백질 간식' },
  { id: 'chips', name: '과자', group: '과자·안주' },
  { id: 'cookie', name: '쿠키·비스킷', group: '과자·안주' },
  { id: 'chocolate', name: '초콜릿', group: '과자·안주' },
  { id: 'candy', name: '사탕·껌', group: '과자·안주' },
  { id: 'jelly', name: '젤리·마시멜로', group: '과자·안주' },
  { id: 'nuts', name: '견과·시리얼', group: '과자·안주' },
  { id: 'anju', name: '안주·육포', group: '과자·안주' },
  { id: 'loaf', name: '식빵·브레드', group: '빵' },
  { id: 'sweet-bread', name: '크림·단팥·소보로빵', group: '빵' },
  { id: 'salt-bread', name: '소금빵·모닝빵', group: '빵' },
  { id: 'savory-bread', name: '소시지·고로케빵', group: '빵' },
  { id: 'donut', name: '도넛·꽈배기', group: '빵' },
  { id: 'bagel', name: '베이글', group: '빵' },
  { id: 'pastry', name: '크루아상·파이', group: '빵' },
  { id: 'hard-bread', name: '바게트·깜파뉴', group: '빵' },
  { id: 'scone', name: '스콘·머핀·와플', group: '빵' },
  { id: 'bread', name: '기타 빵', group: '빵' },
  { id: 'cake', name: '케이크', group: '디저트' },
  { id: 'roll-cake', name: '롤케이크·카스텔라', group: '디저트' },
  { id: 'baked', name: '구움과자·마카롱', group: '디저트' },
  { id: 'tteok', name: '떡', group: '디저트' },
  { id: 'ice-cream', name: '아이스크림', group: '디저트' },
  { id: 'ice-bar', name: '아이스바·샤베트', group: '디저트' },
  { id: 'bingsu', name: '빙수', group: '디저트' },
  { id: 'fruit', name: '과일·고구마', group: '디저트' },
  { id: 'pudding', name: '푸딩', group: '디저트' },
  { id: 'dessert', name: '기타 디저트', group: '디저트' },
] as const satisfies readonly { id: string; name: string; group: KindGroup }[];

export type KindId = (typeof KINDS)[number]['id'];
export const KIND_IDS = KINDS.map((k) => k.id) as [KindId, ...KindId[]];

const kindById = new Map<string, (typeof KINDS)[number]>(KINDS.map((k) => [k.id, k]));
export const getKind = (id: KindId) => kindById.get(id)!;

/**
 * How each store type groups its kinds, the way its own menu board does: a cafe has 커피,
 * 논커피, 식사, 디저트, 병음료, not 유제품 or 과자·안주. A kind goes to the first group that
 * names it, else the first group that takes its overall group.
 */
interface MenuGroupRule {
  name: string;
  kinds?: readonly KindId[];
  groups?: readonly KindGroup[];
}

const STORE_MENU_RULES: Record<StoreType | 'all', readonly MenuGroupRule[]> = {
  all: KIND_GROUPS.map((g) => ({ name: g, groups: [g] })),
  convenience: KIND_GROUPS.map((g) => ({ name: g, groups: [g] })),
  cafe: [
    { name: '커피', groups: ['커피'] },
    { name: '논커피', groups: ['음료'], kinds: ['milk', 'flavored-milk', 'soy-milk', 'drink-yogurt'] },
    { name: '식사', groups: ['식사'] },
    { name: '디저트', groups: ['빵', '디저트', '과자·안주', '단백질 간식', '유제품'] },
    { name: '병음료', kinds: ['bottled'] },
  ],
  burger: [
    { name: '버거', kinds: ['burger', 'sandwich'] },
    { name: '치킨·사이드', groups: ['식사', '단백질 간식'] },
    { name: '디저트', groups: ['빵', '디저트', '과자·안주'] },
    { name: '음료', groups: ['커피', '음료', '유제품'] },
  ],
  pizza: [
    { name: '피자', kinds: ['pizza'] },
    { name: '사이드', groups: ['식사', '단백질 간식', '과자·안주'] },
    { name: '디저트', groups: ['빵', '디저트'] },
    { name: '음료', groups: ['커피', '음료', '유제품'] },
  ],
  chicken: [
    { name: '치킨', kinds: ['chicken'] },
    { name: '사이드', groups: ['식사', '단백질 간식', '과자·안주'] },
    { name: '디저트', groups: ['빵', '디저트'] },
    { name: '음료', groups: ['커피', '음료', '유제품'] },
  ],
  bakery: [
    { name: '빵', groups: ['빵'] },
    { name: '케이크', kinds: ['cake', 'roll-cake'] },
    { name: '디저트', groups: ['디저트', '과자·안주'] },
    { name: '샌드위치·샐러드', groups: ['식사', '단백질 간식'] },
    { name: '음료', groups: ['커피', '음료', '유제품'] },
  ],
  restaurant: [
    { name: '식사', groups: ['식사'] },
    { name: '디저트', groups: ['빵', '디저트', '과자·안주', '단백질 간식'] },
    { name: '음료', groups: ['커피', '음료', '유제품'] },
  ],
};

export interface MenuGroup {
  name: string;
  kinds: (typeof KINDS)[number][];
}

/**
 * The store type's menu groups and the kinds in each. Every kind is in one group: the kinds a
 * group names come first in that order (a burger store opens on 버거), then the rest in KINDS order.
 */
export function menuGroups(store: StoreType | 'all'): MenuGroup[] {
  const rules = STORE_MENU_RULES[store];
  const groups = rules.map((r) => ({ name: r.name, kinds: [] as MenuGroup['kinds'] }));
  const named = rules.map((r) => r.kinds ?? []);
  for (const kind of KINDS) {
    if (named.some((kinds) => kinds.includes(kind.id))) continue;
    const i = rules.findIndex((r) => r.groups?.includes(kind.group));
    groups[i < 0 ? groups.length - 1 : i]!.kinds.push(kind);
  }
  named.forEach((kinds, i) => groups[i]!.kinds.unshift(...kinds.map(getKind)));
  return groups;
}

type Item = Pick<Product, 'name' | 'category' | 'stores' | 'nutrition' | 'foodType' | 'serving'>;

// Drinks
const BOTTLED = /\d+\s?ml$|^\(병\)|보틀$/i;
const PROTEIN_WORDS = /프로틴|단백질|protein/i;
const YOGURT = /요거트|요구르트|그릭|요플레|비요뜨|액티비아|불가리스|야쿠르트|발효유/;
const NOT_YOGURT = /젤리|찹쌀떡|프레첼|볼|쿠키|케이크|마카롱|아이스크림|젤라또|파인트|콘$|스무디|프라페|블렌디드|에이드|플랫치노|할리치노|쉐이크|셰이크|캔디|마시멜로/;
const SMOOTHIE = /스무디|요거트\s?(?:할리치노|플랫치노)|쿨러/;
const BLENDED = /(?<!카푸)치노|프라페|프라푸치노|블렌디드|쉐이크|셰이크|빽스치노|할리치노|플랫치노|슬러시|퐁크러쉬|스무디|쿨러/;
const COFFEE = /아메리카노|커피|콜드\s?브루|에스프레소|에소프레소|카푸치노|마[끼키]아[또토]|모카|플랫\s?화이트|아인슈페너|돌체|코르타도|아포가토|브루드|에어로카노|룽고|리스트레또|리카노|롱\s?블[랙랫]|나이트로|브레베|사케라또|더블\s?샷|카노|리키토/;
/** A 라떼 without coffee in it. */
const NON_COFFEE_LATTE = /쌍화|호떡|율무|오르조|말차|녹차|그린티|고구마|곡물|미숫가루|초코|초콜릿|딸기|블루베리|망고|바나나|복숭아|흑임자|밀크티|티\s?라떼|쑥|토피넛|쌀|오곡|홍차|차이|블랙티|얼그레이|유자|밤|단호박|옥수수|생강|대추|팥|호지/;
/** Coffee with syrup, sauce, or cream in it. */
const SWEET_COFFEE = /바닐라|카라멜|캐러멜|모카|마[끼키]아[또토]|돌체|연유|헤이즐넛|아인슈페너|흑당|달고나|시럽|초코|초콜릿|허니|꿀|티라미[수스]|크림|스위트|슈가|토피|피스타치오|아포가토|라벤더|사케라또|쿠키/;
const MILK_COFFEE = /라떼|카푸치노|플랫\s?화이트|코르타도|브레베|밀크|우유|오트/;
const TEA = /티$|티\s|티\(|차$|tea|캐모마일|카모마일|페퍼민트|히비스커스|얼\s?그레이|루이보스|녹차|홍차|우롱|뱅쇼|쌍화|수정과|식혜|민트|블랙퍼스트|브렉퍼스트|아이스티|샷\.?추|망\.?추|콤부차|자스민|유자차|레몬차|생강차/i;
const CHOCO_DRINK = /초코|초콜릿|코코아|미숫가루|곡물|밀크티|버블티/;
const ADE = /에이드|레모네이드|리프레셔|피지오|모히또/;
const SODA = /탄산|사이다|콜라|소다|토닉|스파클링|탄산수/;
/** Juice, and fruit-flavored drinks that say only the fruit ("양반매실제로", "모구모구(리치)"). */
const JUICE = /주스|쥬스|클렌즈|착즙|과즙|화채|매실|유자|복숭아|포도|망고|사과|오렌지|레몬|자몽|딸기|모과|감귤|한라봉|리치|코코(?!아)|알로에|뽀로로/;
const SPORTS = /이온|게토레이|포카리|파워에이드|링티|비타|에너지|컨디션|홍삼|헛개(?!리카노)|숙취|아르기닌|마그네슘|글루타치온|타우린|아미노|박카스|핫식스|몬스터|레드불|리커버리|부스터|애사비|노니|푸룬|화이바|식초|꿀물|흑초|콜라겐|토레타|파워오투|갓비움|배러|비컴플|턴리드|쿨다운/;
const MILK = /우유|밀크(?!티|쉐이크)/;
const PLANT_MILK = /두유|오트(?!밀)|아몬드\s?(?:브리즈|브리|데이|음료)|오트\s?(?:음료|밀크)|귀리\s?음료/;

// Meals
const DOSIRAK = /도시락/;
const GIMBAP = /김밥|주먹밥|삼각|초밥|유부초밥|밥바|김말이/;
const SANDWICH = /샌드위치|샌드|토스트|파니니|치아바타|퀘사디아|크로크|맥머핀|머핀|베이글|브리또|부리또|랩$|핫도그|크로와상 샌드/;
const SALAD = /샐러드|포케|샐$/;
const RAMEN = /라면|라멘|사발면|컵누들|누들핏|짜파|열라면|신라면|진라면|불닭볶음면/;
const NOODLE = /면$|면\s|우동|파스타|국수|짬뽕|짜장|쌀국수|누들|스파게티|소바|냉면|쫄면|수제비/;
const RICE = /밥$|밥\s|덮밥|볶음밥|비빔밥|리조또|오므라이스|카레|컵반|국밥|햇반|즉석밥|컵밥|밥류/;
const SOUP = /죽$|죽\s|국$|(?<!그라)탕$|찌개|전골|스프|수프|짜글이|삼계탕/;
const DUMPLING = /만두|딤섬|교자|샤오롱/;
const BUNSIK = /떡강정|떡볶이|순대볶음|튀김$|분모자|소떡/;
const CHICKEN = /소바바|지파이|치킨|너겟|윙|텐더|통다리|휠레|순살|닭강정|강정$|봉$|닭다리|조각|팩$|버팔로|징거/;
/** Burger-store items that are chicken pieces, not chicken burgers (치킨킹, 징거). */
const BURGER_STORE_CHICKEN = /통다리|순살|윙|텐더|너겟|휠레|치킨$|조각|팩$/;
const FRIES = /포테이토|감자튀김|후라이|프라이|치즈\s?스틱|치즈볼|코울슬로|어니언링|오징어링|새우링|웨지|양념감자|해쉬브라운/;
const FISH = /고등어|임연수|연어|삼치|갈치|새우|참치|쉬림프/;
/** 안주: dried fish and squid, jerky, and the late-night meat packs (곱창, 닭발, 족발). */
const ANJU = /육포|오징어|쥐포|먹태|노가리|황태채|건어|진미채|곱창|막창|대창|껍데기|닭발|족발|불족|편육|오돌뼈|닭똥집|근위|골뱅이|순대(?!볶음)|숏다리|한치|아귀포|어포/;

// Protein snacks
const CHICKEN_BREAST = /닭가슴살|닭안심|치킨\s?브레스트/;
const EGG = /계란|달걀|구운란|반숙란|맥반석란|한개란/;
const SAUSAGE = /후랑크|프랑크|소시지|소세지|맥스봉|킬바사|햄$|베이컨|비엔나/;
const FISHCAKE = /핫바|어묵|오뎅|꼬치바|게맛살|크래미|맛살/;
const PROTEIN_BAR = /(?<!어)단백질?\s?바|프로틴\s?바|에너지\s?바|그래놀라\s?바|프로틴\s?쿠키|단백질\s?쿠키/;

// Snacks and desserts
const BINGSU = /빙수|두초빙|망코빙|팥절빙|빙$/;
const ICE_CREAM = /아이스크림|소프트콘|소프트$|선데|젤라또|파인트|하겐다즈|붕어싸만코|토네이도|파르페|아포가토|(?<![팝스])콘$/;
const ICE_BAR = /아이스바|빙과|샤베트|셔벗|하드$/;
const CAKE = /바움쿠헨|케이크|케익|롤$|티라미[수스]|카스텔라|카스테라|파운드|크레이프|몽블랑|무스|치즈\s?케|생크림|수플레/;
const BAKED = /마카롱|뚱카롱|휘낭시에|피낭시에|마들렌|다쿠아즈|까[눌놀]레|브라우니|버터바|크룽지|슈$|슈크림|크로캉|구움과자/;
const TTEOK = /떡|설기|인절미|찹쌀|모찌|경단|쫀득볼|약식/;
const BREAD = /빵|베이글|스콘|머핀|크루아상|크로와상|도넛|도너츠|와플|크로플|프레첼|프레즐|바게트|브레드|소보로|데니쉬|번$|번\s|포카치아|페이스트리|브리오슈|추로스|꽈배기|(?<!스)파이|타르트|베이크|부생카|보스톡|깜빠뉴|치아바타/;
const COOKIE = /쫀쿠|쿠키|비스킷|크래커|러스크|쿠크다스|사브레|웨하스|웨이퍼|오트밀 레이즌/;
const CHOCOLATE = /초콜릿|초코바|가나\s|킨더|트러플|프랄린|봉봉/;
const CANDY = /캔디|사탕|캐러멜|카라멜(?!\s?(?:마끼|라떼))|껌|양갱|츄|목캔디|마이쮸/;
const JELLY = /젤리|마시멜로|마시멜로우|구미|하리보/;
const NUTS = /견과|아몬드|넛츠|넛$|호두|캐슈|피스타치오|마카다미아|그래놀라|시리얼|땅콩|오트밀|넛&|오즈|첵스|콘푸|후레이크/;
const CHIPS = /칩$|칩\s|칩스|전병|정과|팝콘|크런치|강정|스낵|과자|김스틱|김자반|부각|뻥튀기|누룽지/;
const FRUIT = /과일|바나나|사과|고구마|감자(?!튀김)|옥수수|말랭이|알밤|밤$|딸기$|망고$|파인애플|복숭아|황도|귤|체리|블루베리|수박|후룻|아사이/;
const PUDDING = /푸딩/;

/**
 * Food types (from the nutrition DB, store prefixes, or brand menus) and the kind each one is.
 * A food type is the most reliable signal there is, so it decides before most name rules:
 * every 비스킷/쿠키/크래커 is a cookie whether or not "쿠키" is in its name.
 * Some types cover several kinds (커피, 양념육) and are sorted further by name.
 */
const KIND_BY_TYPE: readonly [RegExp, KindId | ((p: Item) => KindId)][] = [
  [/도시락/, 'dosirak'],
  [/김밥|주먹밥|초밥/, 'gimbap'],
  [/햄버거|^버거$/, 'burger'],
  [/샌드위치|핫도그/, 'sandwich'],
  [/샐러드/, 'salad'],
  [/라면/, 'ramen'],
  [/면$|국수|우동|파스타|냉면|쫄면|면요리/, (p) => (RAMEN.test(p.name) ? 'ramen' : 'noodle')],
  [/피자(?!빵)/, 'pizza'],
  [/만두/, 'dumpling'],
  [/밥류/, 'rice'],
  [/죽$|국\/탕|찌개|전골|^스프$|식육간편조리/, 'soup'],
  [/떡볶이|떡강정|떡꼬치/, 'bunsik'],
  [/유산균음료/, 'drink-yogurt'],
  [/농후발효유|^발효유$/, (p) => (p.serving?.unit === 'mL' || p.category === '음료' ? 'drink-yogurt' : 'yogurt')],
  [/^우유|유당분해|강화우유/, 'milk'],
  [/가공우유|가공유/, (p) => (PROTEIN_WORDS.test(p.name) ? 'protein-drink' : 'flavored-milk')],
  [/두유/, 'soy-milk'],
  [/^치즈$|자연치즈|가공치즈/, 'cheese'],
  [/달걀|메추리알/, 'egg'],
  [/커피|원두/, (p) => coffeeKind(p)],
  [/액상차|고형차|침출차/, 'tea'],
  [/탄산음료|탄산수/, 'soda'],
  [/과·채|농축음료|음료베이스/, 'juice'],
  [/인삼|홍삼/, 'sports'],
  [/아이스크림|아이스밀크/, 'ice-cream'],
  [/빙과|샤베트/, 'ice-bar'],
  [/젤리|마시멜로/, 'jelly'],
  [/초콜릿|코코아/, 'chocolate'],
  [/사탕|캐러멜|껌/, 'candy'],
  [/비스킷|쿠키|크래커|웨이퍼/, 'cookie'],
  [/견과|시리얼/, 'nuts'],
  [/과자|강냉이|팝콘|^김$|김자반/, 'chips'],
  [/케이크|카스텔라/, (p) => cakeKind(p)],
  [/마카롱|다쿠아즈|휘낭시에|피낭시에|마들렌/, 'baked'],
  [/떡/, 'tteok'],
  [/빵|도넛|고로케|크로와상|페이스트리|파이|타르트|스콘|머핀|베이글|바게트|치아바타|생지|프레즐|^번$/, (p) => breadKind(p)],
  [/푸딩/, 'pudding'],
  [/소시지|햄$|베이컨/, 'sausage'],
  [/어묵|어육/, 'fishcake'],
  [/육포|건어포|건어물|순대|골뱅이/, 'anju'],
  [/두부/, 'tofu'],
  // Chicken chains' chicken ("뿌링클", "레드콤보") and packs the DB files as 치킨.
  [/^치킨$|닭튀김|닭다리튀김|닭다리구이/, 'chicken'],
  [/양념육|기타 식육가공품|반찬|조림|찜|함박|미트볼|크로켓|연어|고등어|참치|수산가공품|^전$|갈비구이/, (p) => meatKind(p.name)],
  [/과일가공품|서류가공품|옥수수/, 'fruit'],
];

const MEAL_KINDS: ReadonlySet<KindId> = new Set([
  'dosirak', 'gimbap', 'sandwich', 'burger', 'salad', 'ramen', 'noodle', 'rice', 'soup', 'dumpling', 'pizza', 'bunsik',
]);

/** The kind a product belongs to: a meal type, a few names that say it best, the food type, then the name. */
export function kindOf(product: Item): KindId {
  const name = product.name;
  const protein = product.nutrition.protein ?? 0;
  const kcal = product.nutrition.kcal ?? 0;

  // Bottled drinks sold at cafes ("망고주스 190ML", "(병)프루츠 스파클링") are their own menu there.
  if (product.category === '음료' && BOTTLED.test(name) && getBrand(product.stores[0]!).storeType === 'cafe') return 'bottled';

  const rule = KIND_BY_TYPE.find(([pattern]) => pattern.test(product.foodType ?? ''))?.[1];
  const byType = typeof rule === 'function' ? rule(product) : rule;
  // The nutrition DB files a few plain chicken-breast packs as 도시락; a 156kcal pack is not a meal.
  const mislabeledPack = byType === 'dosirak' && CHICKEN_BREAST.test(name) && kcal < 250;
  // A meal type wins over any name: "닭가슴살샐러드랩" is a salad, "닭가슴살만두" a dumpling.
  if (byType && MEAL_KINDS.has(byType) && !mislabeledPack) return byType;

  // Names that say more than the food type: a protein shake is a "액상음료" in the DB.
  if (product.category === '음료') {
    // Big milk lattes reach 15g of protein too; a protein drink gets a third of its energy from protein.
    if (PROTEIN_WORDS.test(name) || (protein >= 10 && protein * 4 >= kcal * 0.33)) return 'protein-drink';
  } else {
    if (CHICKEN_BREAST.test(name)) return 'chicken-breast';
    // "더단백바초코" is an ice cream bar, not a protein bar.
    if (PROTEIN_BAR.test(name) && byType !== 'ice-cream' && byType !== 'ice-bar') return 'protein-bar';
  }
  if (byType) return byType;

  if (product.category === '음료') return drinkByName(product);
  if (product.category === '식사') return mealByName(product);
  return snackByName(product);
}

/** Black coffee, coffee with milk, or coffee with syrup or cream. */
function coffeeKind(product: Item): KindId {
  const { name } = product;
  if (SWEET_COFFEE.test(name)) return 'sweet-coffee';
  if (MILK_COFFEE.test(name)) return 'latte';
  const kcal = product.nutrition.kcal ?? 0;
  const sugar = product.nutrition.sugar ?? 0;
  // Black coffee has next to nothing in it. One named so with 15 g of sugar or 100 kcal has milk,
  // syrup, or ice cream added that the name does not say ("콜드브루 딜라이트", "콜드 브루 몰트").
  const added = sugar >= 15 || kcal >= 100;
  if (!added && /아메리카노|에스프레소|에소프레소|콜드\s?브루|리카노|롱\s?블[랙랫]|룽고|리스트레또|블랙|나이트로|드립|브루드|오늘의 커피/.test(name)) return 'americano';
  // Canned and bottled coffee names often say neither: go by what is in it.
  if (kcal < 30) return 'americano';
  return sugar >= 15 ? 'sweet-coffee' : 'latte';
}

/** Drinks by name: cafe menus have no food type. */
function drinkByName(product: Item): KindId {
  const { name } = product;
  if (BINGSU.test(name)) return 'bingsu';
  if (ICE_BAR.test(name)) return 'ice-bar';
  if (/아이스크림|소프트|젤라또/.test(name) && !COFFEE.test(name) && !/라떼/.test(name) && !BLENDED.test(name)) return 'ice-cream';
  if (BLENDED.test(name)) return SMOOTHIE.test(name) && !/프라페|쉐이크|셰이크|칩/.test(name) ? 'smoothie' : 'frappe';
  if (YOGURT.test(name) && !NOT_YOGURT.test(name)) return 'drink-yogurt';
  // Packaged oat and almond drinks ("오트몬드초코") are plant milk even when flavored.
  if (product.foodType && PLANT_MILK.test(name) && !COFFEE.test(name)) return 'soy-milk';
  if (COFFEE.test(name) || (/라떼/.test(name) && !NON_COFFEE_LATTE.test(name))) return coffeeKind(product);
  if (/라떼/.test(name) || CHOCO_DRINK.test(name)) return 'tea-latte';
  if (ADE.test(name)) return 'ade';
  if (TEA.test(name)) return 'tea';
  if (SODA.test(name)) return 'soda';
  if (SPORTS.test(name)) return 'sports';
  if (PLANT_MILK.test(name)) return 'soy-milk';
  if (MILK.test(name)) return 'milk';
  if (JUICE.test(name)) return 'juice';
  return 'drink';
}

function mealByName(product: Item): KindId {
  const { name } = product;
  if (getBrand(product.stores[0]!).storeType === 'burger') {
    if (/버거|와퍼|맥모닝/.test(name)) return 'burger';
    if (/랩$|랩\s/.test(name)) return 'sandwich';
    return BURGER_STORE_CHICKEN.test(name) ? 'chicken' : 'burger';
  }
  if (DOSIRAK.test(name)) return 'dosirak';
  if (GIMBAP.test(name)) return 'gimbap';
  if (/버거|와퍼/.test(name)) return 'burger';
  if (SALAD.test(name)) return 'salad';
  if (DUMPLING.test(name)) return 'dumpling';
  if (/피자/.test(name)) return 'pizza';
  if (SANDWICH.test(name)) return 'sandwich';
  if (RAMEN.test(name)) return 'ramen';
  if (NOODLE.test(name)) return 'noodle';
  if (BUNSIK.test(name)) return 'bunsik';
  if (SOUP.test(name)) return 'soup';
  if (RICE.test(name)) return 'rice';
  if (CHICKEN.test(name)) return 'chicken';
  return 'meal';
}

// Kinds of bread, by name first (it says the most) and then by the DB's food type.
const BREAD_BY_NAME: readonly [RegExp, KindId][] = [
  [/칩$|칩\s|칩스/, 'chips'],
  [/마들렌|마들렝|휘낭시에|피낭시에|까[눌늘놀]레/, 'baked'],
  [/도넛|도너츠|꽈배기|먼치킨|추로스|츄러스|츄이스티/, 'donut'],
  [/베이글/, 'bagel'],
  [/소금빵|모닝빵|버터롤|버터빵/, 'salt-bread'],
  [/크루아상|크로와상|크로아상|페이스트리|데니쉬|팡오|뺑오|(?<!스)파이|타르트|퍼프|부생카|보스톡/, 'pastry'],
  [/바게트|바게뜨|깜파뉴|캄파뉴|깜빠뉴|치아바타|포카치아|호밀|통밀|프레첼|프레즐|브레첼|라우겐|사워도우/, 'hard-bread'],
  [/스콘|머핀|와플|크로플|팬케이크/, 'scone'],
  [/소시지|소세지|고로케|크로켓|피자빵|햄|베이크|사라다|불고기|스테이크|콘마요|야채빵|마늘빵|갈릭/, 'savory-bread'],
  [/식빵|브레드|브리오슈/, 'loaf'],
  [/단팥|팥빵|크림빵|소보로|소보루|슈크림|앙금|찰깨|찰떡|감자빵|고구마빵|옥수수빵|밤빵|카스타드|연유|번$|번\s|팡$|롤$/, 'sweet-bread'],
];
const BREAD_BY_TYPE: readonly [RegExp, KindId][] = [
  [/도넛/, 'donut'],
  [/베이글/, 'bagel'],
  [/식빵/, 'loaf'],
  [/소금빵|모닝빵|버터빵/, 'salt-bread'],
  [/페이스트리|크로와상|파이|타르트/, 'pastry'],
  [/바게트|호밀빵|치아바타|프레즐|효모빵/, 'hard-bread'],
  [/스콘|머핀/, 'scone'],
  [/소세지빵|크로켓|고로케|피자빵|야채빵|마늘빵|즉석 빵/, 'savory-bread'],
  [/크림빵|소보로빵|앙금빵|팥빵|깨찰빵|치즈빵|^번$|감자빵/, 'sweet-bread'],
];

function breadKind(product: Item): KindId {
  // A donut is a donut whatever it is called ("던킨 카페모카롤", "베리머치 퍼프").
  if (/도넛/.test(product.foodType ?? '')) return 'donut';
  const byName = BREAD_BY_NAME.find(([pattern]) => pattern.test(product.name))?.[1];
  if (byName) return byName;
  return BREAD_BY_TYPE.find(([pattern]) => pattern.test(product.foodType ?? ''))?.[1] ?? 'bread';
}

/** A roll, castella, or pound cake apart from cakes (whole, slice, or 떠먹는). */
function cakeKind(product: Item): KindId {
  const { name } = product;
  if (/롤케이크|롤케익|롤$|롤\s|파운드|바움쿠헨/.test(name)) return 'roll-cake';
  // "고구마 카스텔라 생크림 케이크" is a cake with castella in it.
  if (/케이크$|케익$/.test(name)) return 'cake';
  return /카스텔라|카스테라/.test(name) || /카스텔라|파운드/.test(product.foodType ?? '') ? 'roll-cake' : 'cake';
}

/** Meat and fish packs and side dishes: chicken, 안주 (곱창, 닭발), or a 반찬 to go with rice. */
function meatKind(name: string): KindId {
  if (SOUP.test(name)) return 'soup';
  if (BUNSIK.test(name)) return 'bunsik';
  if (ANJU.test(name)) return 'anju';
  if (FISH.test(name)) return 'meat';
  if (CHICKEN.test(name)) return 'chicken';
  if (FISHCAKE.test(name)) return 'fishcake';
  return 'meat';
}

/** Snacks without a food type: cafe desserts, burger sides, a few store items. */
function snackByName(product: Item): KindId {
  const { name } = product;
  const storeType = getBrand(product.stores[0]!).storeType;
  const protein = product.nutrition.protein ?? 0;
  if (FISHCAKE.test(name)) return 'fishcake';
  if (SAUSAGE.test(name)) return 'sausage';
  if (EGG.test(name) && !BREAD.test(name) && !CAKE.test(name) && !CHIPS.test(name) && !COOKIE.test(name)) return 'egg';
  // A high-protein "…바" is a protein bar; "소바", "밥바" end in 바 but are not bars.
  if (/(?<!소|밥)바$/.test(name) && protein >= 8) return 'protein-bar';
  if (YOGURT.test(name) && !NOT_YOGURT.test(name) && storeType !== 'convenience') return 'yogurt';
  if (/스트링\s?치즈|슬라이스\s?치즈|치즈\s?큐브/.test(name)) return 'cheese';
  if (storeType === 'burger') {
    if (BINGSU.test(name)) return 'bingsu';
    if (ICE_CREAM.test(name)) return 'ice-cream';
    return CHICKEN.test(name) ? 'chicken' : 'fries';
  }
  if (BINGSU.test(name)) return 'bingsu';
  if (ICE_BAR.test(name)) return 'ice-bar';
  if (ICE_CREAM.test(name)) return 'ice-cream';
  if (SANDWICH.test(name) && !BREAD.test(name) && !COOKIE.test(name)) return 'sandwich';
  if (GIMBAP.test(name)) return 'gimbap';
  if (/볶음밥|덮밥|리조또/.test(name)) return 'rice';
  // "모둠감자튀김" ends in 튀김 like 분식 튀김, but it is fries.
  if (FRIES.test(name)) return 'fries';
  if (BUNSIK.test(name)) return 'bunsik';
  if (ANJU.test(name)) return 'anju';
  if (CHICKEN.test(name)) return 'chicken';
  if (PUDDING.test(name)) return 'pudding';
  if (BAKED.test(name)) return 'baked';
  if (CAKE.test(name)) return cakeKind(product);
  if (COOKIE.test(name)) return 'cookie';
  if (BREAD.test(name)) return breadKind(product);
  if (TTEOK.test(name)) return 'tteok';
  if (JELLY.test(name)) return 'jelly';
  if (CHOCOLATE.test(name)) return 'chocolate';
  if (CANDY.test(name)) return 'candy';
  if (NUTS.test(name)) return 'nuts';
  if (CHIPS.test(name)) return 'chips';
  if (FRUIT.test(name)) return 'fruit';
  if (SOUP.test(name)) return 'soup';
  // At a chicken or pizza chain, a snack that is nothing above is a side ("오감볼", "새우스틱").
  return storeType === 'chicken' || storeType === 'pizza' ? 'fries' : 'dessert';
}
