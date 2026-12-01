import { CATEGORIES, KINDS, brandsOfStoreType, getKind, kindOf, rankProducts, type KindGroup, type Product, type StoreType } from '@jumeokbap/core';
import { catalog } from '@/lib/data';
import { kindParam, parseSelection, toQuery, type SearchParams, type Selection } from '@/lib/selection';

/** The group of kinds shown first for each store type, until the user picks a kind. */
const DEFAULT_GROUP: Record<StoreType | 'all', KindGroup> = { all: '식사', convenience: '식사', burger: '식사', restaurant: '식사', cafe: '커피' };

/** The menu a product is listed under: its kind (아메리카노, 젤리, 라면...). */
export function productMenu(product: Product): string {
  return getKind(kindOf(product)).name;
}

export async function browse(params: SearchParams) {
  const selection = parseSelection(params);
  const { store } = selection;
  const data = await catalog();

  // One kind of product across stores (?kind=protein-drink), optionally narrowed to a store or brand.
  const kind = kindParam(params);
  if (kind) {
    const brands = store === 'all' ? null : new Set<string>(selection.brand !== 'all' ? [selection.brand] : brandsOfStoreType(store).map((b) => b.id));
    const products = data.products.filter(
      (p) => data.kinds.get(p.id) === kind && (!brands || p.stores.some((s) => brands.has(s))),
    );
    const name = getKind(kind).name;
    const scoped = { ...selection, category: products[0]?.category ?? selection.category };
    return {
      selection: scoped, data, menu: name, options: [name], kind,
      ranked: rankProducts(products, selection.goal),
      query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) => toQuery(scoped, change, { kind, ...extra }),
    };
  }

  // The menu is the kinds of product the store type (or brand) actually has, in KINDS order.
  const brandsInStore = store === 'all' ? null : new Set(brandsOfStoreType(store).map((brand) => brand.id));
  const inStore = (product: Product) =>
    !brandsInStore || product.stores.some((brand) => brandsInStore.has(brand) && (selection.brand === 'all' || brand === selection.brand));
  const menuOf = (product: Product) => getKind(data.kinds.get(product.id)!).name;
  const present = new Set(data.products.filter(inStore).map(menuOf));
  const available = KINDS.filter((k) => present.has(k.name));
  const options: string[] = available.map((k) => k.name);
  const requested = Array.isArray(params.menu) ? params.menu[0] : params.menu;
  // Old shared links can name a broad scoring category (식사, 간식, 음료) instead of a kind.
  const menu = requested && options.includes(requested) ? requested
    : selection.categoryChosen ? selection.category
    : (available.find((k) => k.group === DEFAULT_GROUP[store]) ?? available[0])?.name ?? selection.category;
  const products = data.products.filter((product) =>
    inStore(product) &&
    (options.includes(menu) ? menuOf(product) === menu : product.category === menu),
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
