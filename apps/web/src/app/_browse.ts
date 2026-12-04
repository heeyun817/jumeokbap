import { CATEGORIES, brandsOfStoreType, getKind, kindOf, menuGroups, rankProducts, type Product } from '@jumeokbap/core';
import { catalog } from '@/lib/data';
import { criteriaOf, kindParam, parseSelection, toQuery, type SearchParams, type Selection } from '@/lib/selection';

/** A store type's menu group (커피, 논커피, 식사...) with the kind names it has products for. */
export interface MenuTab {
  name: string;
  kinds: string[];
}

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
      selection: scoped, data, menu: name, options: [name], groups: [] as MenuTab[], kind,
      ranked: rankProducts(products, criteriaOf(selection)),
      query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) => toQuery(scoped, change, { kind, ...extra }),
    };
  }

  // The menu is the kinds of product the store type (or brand) actually has, grouped the way
  // that store type's own menu is (a cafe: 커피, 논커피, 식사, 디저트, 병음료).
  const brandsInStore = store === 'all' ? null : new Set(brandsOfStoreType(store).map((brand) => brand.id));
  const inStore = (product: Product) =>
    !brandsInStore || product.stores.some((brand) => brandsInStore.has(brand) && (selection.brand === 'all' || brand === selection.brand));
  const menuOf = (product: Product) => getKind(data.kinds.get(product.id)!).name;
  const present = new Set(data.products.filter(inStore).map(menuOf));
  const groups: MenuTab[] = menuGroups(store)
    .map((g) => ({ name: g.name, kinds: g.kinds.map((k) => k.name).filter((name) => present.has(name)) }))
    .filter((g) => g.kinds.length > 0);
  const options = groups.flatMap((g) => g.kinds);
  const requested = Array.isArray(params.menu) ? params.menu[0] : params.menu;
  // Old shared links can name a broad scoring category (식사, 간식, 음료) instead of a kind.
  const menu = requested && options.includes(requested) ? requested
    : selection.categoryChosen ? selection.category
    : options[0] ?? selection.category;
  const products = data.products.filter((product) =>
    inStore(product) &&
    (options.includes(menu) ? menuOf(product) === menu : product.category === menu),
  );
  const scoringCategories = CATEGORIES.filter((category) => products.some((product) => product.category === category));
  const scoringCategory = scoringCategories[0] ?? selection.category;
  return {
    selection: { ...selection, category: scoringCategory }, data, menu, groups,
    options: options.includes(menu) ? options : [menu, ...options],
    ranked: rankProducts(products, criteriaOf(selection)),
    query: (change: Partial<Selection> = {}, extra: Record<string, string> = {}) =>
      toQuery({ ...selection, category: scoringCategory }, change, options.includes(menu) ? { menu, ...extra } : extra),
  };
}
