// Pizza chains from the MFDS nutrition DB (음식). Each pizza is a row per size and crust with
// the whole pizza's weight ("리얼불고기 피자 오리지널 (L)", 922 g). One product per pizza: the
// brand's usual size and crust, per slice; a one-person pizza (고피자) per pizza.
// Other menu items (윙, 스파게티) are read like any brand's menu.

import { parseAmount, parseQuantity, per100ToServing, roundNutrient, type BrandId, type NutrientKey, type Nutrition, type Product } from '@jumeokbap/core';
import { fetchAllPages } from '../http';
import { productId } from '../ids';
import { ENDPOINT, NUTRIENT_FIELDS, parseMenuName, rowsToProducts, type MfdsRow } from './mfds';

export interface PizzaBrand {
  maker: string;
  brand: BrandId;
  /** Sizes in order of preference and the slices each is cut into. '' is a pizza listed without a size. */
  sizes: readonly { size: string; slices: number }[];
  /** Crust names as the DB writes them after the pizza name, the usual one first. '' is no crust named. */
  crusts: readonly string[];
  /**
   * Keep only rows from the brand's latest survey year: for brands whose own menu page cannot be
   * read, so old menu items are not shown. Brands with a photo source are filtered by their menu.
   */
  latestSurveyOnly?: boolean;
}

export const PIZZA_BRANDS: readonly PizzaBrand[] = [
  {
    maker: '도미노피자',
    brand: 'dominos',
    sizes: [{ size: 'L', slices: 8 }, { size: 'M', slices: 6 }],
    crusts: ['오리지널', '', '나폴리', '씬', '슈퍼시드 화이버 오리지널', '더블치즈 페퍼로니 엣지', '더블치즈 엣지', '슈화 더블 치즈 페퍼로니 엣지', '슈화 더블치즈 페퍼로니 엣지', '치즈버스트 나폴리', '치즈버스트 오리지널', '슈퍼시드 화이버 버스트 오리지널', '화이버 엣지 오리지널', '치즈 엣지', '트리플치즈버스트 엣지', '더블치즈 엣지 오리지널', '슈퍼시드함유도우', '화이버 버스트 오리지널', '페퍼로니 엣지'],
  },
  { maker: '피자스쿨', brand: 'pizzaschool', sizes: [{ size: '', slices: 8 }], crusts: [''] },
  {
    maker: '피자헛',
    brand: 'pizzahut',
    sizes: [{ size: 'L', slices: 8 }, { size: 'M', slices: 6 }],
    crusts: ['오리지널', '팬', '씬', '리치골드', '치치골드', '치즈크러스트 골드', '치즈크러스트','핫도그엣지', '씬 핫도그엣지', '씬 포테이토엣지', '오리지널포테이토엣지', '크래프티드 플래츠', '에어도우', '파마산엣지', ''],
    latestSurveyOnly: true,
  },
  {
    maker: '파파존스',
    brand: 'papajohns',
    sizes: [{ size: 'L', slices: 8 }, { size: 'R', slices: 6 }, { size: 'F', slices: 8 }],
    crusts: ['', '골드링 씬', '골드링', '스파이시 갈릭 치즈롤', '치즈롤', '하트씬', '씬', '크루아상'],
    latestSurveyOnly: true,
  },
  { maker: '고피자', brand: 'gopizza', sizes: [{ size: '', slices: 1 }], crusts: [''], latestSurveyOnly: true },
];

interface PizzaRow {
  row: MfdsRow;
  /** The pizza's name without crust or size, as written in its first row ("리얼불고기 피자"). */
  name: string;
  /** Same pizza, written with or without spaces and 피자 ("불새 피자" / "불새피자"). */
  key: string;
  size: string;
  crust: string;
}

/** Splits "리얼불고기 피자 오리지널" or "LA BBQ 불고기오리지널" into the pizza and its crust. */
export function splitCrust(name: string, crusts: readonly string[]): { name: string; crust: string } {
  const byLength = [...crusts].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const crust of byLength) {
    if (name.endsWith(crust) && name.length > crust.length + 1) return { name: name.slice(0, -crust.length).trim(), crust };
  }
  return { name: name.trim(), crust: '' };
}

const pizzaKey = (name: string) => name.replace(/\s+/g, '').replace(/피자$/, '');

const surveyYear = (row: MfdsRow) => (row.RESEARCH_YMD ?? '').slice(0, 4);
const newestFirst = (a: MfdsRow, b: MfdsRow) =>
  `${b.UPDATE_DATE ?? ''}|${b.RESEARCH_YMD ?? ''}`.localeCompare(`${a.UPDATE_DATE ?? ''}|${a.RESEARCH_YMD ?? ''}`);

function nutritionFor(row: MfdsRow, amount: number): Nutrition {
  const nutrition = {} as Nutrition;
  for (const [key, field] of Object.entries(NUTRIENT_FIELDS) as [NutrientKey, string][]) {
    nutrition[key] = roundNutrient(key, per100ToServing(parseAmount(row[field] as string | null | undefined), amount));
  }
  return nutrition;
}

/** The brand's rows (menu items only), limited to its latest survey year when asked. */
export function brandRows(rows: readonly MfdsRow[], spec: PizzaBrand): MfdsRow[] {
  const own = rows.filter((r) => r.MAKER_NM === spec.maker && r.DB_GRP_NM === '음식');
  if (!spec.latestSurveyOnly) return own;
  const latest = own.map(surveyYear).sort().at(-1);
  return own.filter((r) => surveyYear(r) === latest);
}

/** One product per pizza at the brand's usual size and crust, per slice. */
export function pizzaProducts(rows: readonly MfdsRow[], spec: PizzaBrand): Product[] {
  const byPizza = new Map<string, PizzaRow[]>();
  for (const row of rows) {
    const { type, name: full, variant } = parseMenuName(row.FOOD_NM_KR);
    if (type !== '피자' || !parseQuantity(row.Z10500)) continue;
    const { name, crust } = splitCrust(full, spec.crusts);
    const key = pizzaKey(name);
    if (!key) continue;
    const entry: PizzaRow = { row, name, key, size: variant ?? '', crust };
    byPizza.set(key, [...(byPizza.get(key) ?? []), entry]);
  }

  const products: Product[] = [];
  for (const options of byPizza.values()) {
    const rank = (o: PizzaRow) => {
      const size = spec.sizes.findIndex((s) => s.size === o.size);
      const crust = spec.crusts.indexOf(o.crust);
      return (size < 0 ? 99 : size) * 100 + (crust < 0 ? 99 : crust);
    };
    const chosen = [...options].sort((a, b) => rank(a) - rank(b) || newestFirst(a.row, b.row))[0]!;
    const size = spec.sizes.find((s) => s.size === chosen.size);
    if (!size) continue;
    const whole = parseQuantity(chosen.row.Z10500)!;
    const amount = Math.round(whole.amount / size.slices);
    const name = /피자/.test(chosen.name) ? chosen.name : `${chosen.name} 피자`;
    const variant = [chosen.size, chosen.crust].filter(Boolean).join(' ');
    products.push({
      id: productId(spec.brand, name),
      name,
      ...(variant ? { variant } : {}),
      category: '식사',
      stores: [spec.brand],
      // So "닭안심살 피자" and "더블 치즈버거 피자" are pizzas, not chicken breast or a burger.
      foodType: '피자',
      serving: { label: size.slices === 1 ? '1판' : `1조각 (${size.slices}조각 중)`, amount, unit: whole.unit },
      nutrition: nutritionFor(chosen.row, amount),
      source: { type: 'mfds-nutrition-db', ref: chosen.row.FOOD_CD, checkedAt: chosen.row.UPDATE_DATE || chosen.row.RESEARCH_YMD || '' },
    });
  }
  return products;
}

/** Pizzas plus the brand's other menu items (윙, 스파게티, 치즈볼). */
export function pizzaBrandProducts(rows: readonly MfdsRow[], spec: PizzaBrand): Product[] {
  const own = brandRows(rows, spec);
  const others = own.filter((r) => parseMenuName(r.FOOD_NM_KR).type !== '피자');
  return [...pizzaProducts(own, spec), ...rowsToProducts(others, spec.maker, spec.brand)];
}

export async function fetchPizzaBrand(key: string, spec: PizzaBrand): Promise<Product[]> {
  const rows = await fetchAllPages<MfdsRow>(ENDPOINT, key, { MAKER_NM: spec.maker });
  return pizzaBrandProducts(rows, spec);
}
