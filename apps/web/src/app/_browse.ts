import { CATEGORIES, KINDS, brandsOfStoreType, getKind, kindOf, rankProducts, type Product, type StoreType } from '@jumeokbap/core';
import { catalog, ranking } from '@/lib/data';
import { kindParam, parseSelection, toQuery, type SearchParams, type Selection } from '@/lib/selection';

/** Store types whose menu is the product kinds they actually have (프로틴 음료, 요거트, 샐러드...):
 * convenience stores sell too many kinds of goods for a fixed list, restaurants vary by brand. */
const BY_KIND: ReadonlySet<StoreType> = new Set(['convenience', 'restaurant']);

/** Fixed menus for cafes and burger stores. */
const menus: Record<'cafe' | 'burger', string[]> = {
  cafe: ['음료', '음식'],
  burger: ['버거', '사이드', '디저트', '음료', '랩'],
};

export function productMenu(product: Product, store: StoreType): string {
  if (BY_KIND.has(store)) return getKind(kindOf(product)).name;
  if (product.category === '음료') return '음료';
  if (store === 'cafe') return '음식';
  if (store === 'burger') {
    if (/소프트콘|아이스크림|토네이도|빙수|선데/.test(product.name)) return '디저트';
    if (product.name.endsWith('랩')) return '랩';
    return product.category === '식사' ? '버거' : '사이드';
  }
  if (/삼각/.test(product.name)) return '삼각김밥';
  if (/핫바|어묵바/.test(product.name)) return '핫바';
  if (/주먹밥|밥바/.test(product.name)) return '주먹밥';
  if (/김밥/.test(product.name) || product.serving.label === '1줄') return '김밥';
  if (/도시락/.test(product.name) || (product.stores.includes('cu') && product.category === '식사' && product.serving.label === '1팩')) return '도시락';
  return '기타';
}

export function browse(params: SearchParams) {
  const selection = parseSelection(params);
  const { store } = selection;
  const data = catalog();

  // One kind of product across stores (?kind=protein-drink), optionally narrowed to a store or brand.
  const kind = kindParam(params);
  if (kind) {
    const brands = store === 'all' ? null : new Set<string>(selection.brand !== 'all' ? [selection.brand] : brandsOfStoreType(store).map((b) => b.id));
    const products = data.products.filter(
      (p) => data.kinds.get(p.id) === kind && (!brands || p.stores.some((s) => brands.has(s))) && (!selection.recommendedOnly || data.endorsements.has(p.id)),
    );
    const name = getKind(kind).name;
    const scoped = { ...selection, category: products[0]?.category ?? selection.category };
    return {
      selection: scoped, data, menu: name, options: [name], kind,
      ranked: rankProducts(products, selection.goal),
      query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) => toQuery(scoped, change, { kind, ...extra }),
    };
  }
  if (store === 'all') {
    return {
      selection, data, options: CATEGORIES, menu: selection.category, ranked: ranking(selection, data),
      query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) => toQuery(selection, change, extra),
    };
  }

  const brandsInStore = new Set(brandsOfStoreType(store).map((brand) => brand.id));
  const inStore = (product: Product) => product.stores.some((brand) => brandsInStore.has(brand) && (selection.brand === 'all' || brand === selection.brand));
  const menuOf = (product: Product) => (BY_KIND.has(store) ? getKind(data.kinds.get(product.id)!).name : productMenu(product, store));
  const options =
    BY_KIND.has(store)
      ? (() => {
          const present = new Set(data.products.filter(inStore).map(menuOf));
          return KINDS.map((k) => k.name).filter((name) => present.has(name));
        })()
      : menus[store as 'cafe' | 'burger'];
  const requested = Array.isArray(params.menu) ? params.menu[0] : params.menu;
  // Old shared links can specify a broad scoring category, such as convenience + 식사.
  const menu = requested && options.includes(requested) ? requested
    : selection.categoryChosen ? selection.category : options[0] ?? selection.category;
  const products = data.products.filter((product) =>
    inStore(product) &&
    (options.includes(menu) ? menuOf(product) === menu : product.category === menu) &&
    (!selection.recommendedOnly || data.endorsements.has(product.id)),
  );
  const scoringCategories = CATEGORIES.filter((category) => products.some((product) => product.category === category));
  const scoringCategory = scoringCategories[0] ?? selection.category;
  return {
    selection: { ...selection, category: scoringCategory }, data, menu, options: options.includes(menu) ? options : [menu, ...options],
    ranked: rankProducts(products, selection.goal),
    query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) =>
      toQuery({ ...selection, category: scoringCategory }, change, options.includes(menu) ? { menu, ...extra } : extra),
  };
}
