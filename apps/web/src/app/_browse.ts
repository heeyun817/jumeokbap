import {
  CATEGORIES,
  KINDS,
  brandsOfStoreType,
  menuGroups,
  needsProteinSource,
  qualifies,
  rankProducts,
  type Category,
  type KindId,
  type Product,
  type RankedProduct,
} from '@jumeokbap/core';
import { catalog } from '@/lib/data';
import { criteriaOf, isKind, kindParam, parseSelection, toQuery, type SearchParams, type Selection } from '@/lib/selection';

/** A kind of product the store has something for, and how many of those fit the goal. */
export interface KindOption {
  id: KindId;
  name: string;
  count: number;
}

/** A store type's menu group (커피, 논커피, 식사...) with the kinds in it that have products for the goal. */
export interface MenuTab {
  name: string;
  kinds: KindOption[];
}

/** Products ranked within one scoring category: scores only compare within a category. */
export interface Section {
  category: Category;
  ranked: RankedProduct[];
  /** Products of this category the goal leaves out. */
  excluded: number;
}

const kindByName = (name: string | undefined) => KINDS.find((k) => k.name === name)?.id;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * What a store (or brand) has for the chosen goal. The goal picks the candidates first (a
 * muscle-gain list takes protein sources only), then the products are ranked within each
 * scoring category: 식사, 간식, 음료, in the order the store's own menu reaches them.
 * A kind of product (?kind=, or the kind name old links put in ?menu=) narrows it further.
 */
export async function browse(params: SearchParams) {
  const selection = parseSelection(params);
  const data = await catalog();
  const criteria = criteriaOf(selection);
  const { store, brand } = selection;
  const kindOfProduct = (product: Product) => data.kinds.get(product.id)!;

  const storeBrands = store === 'all' ? null : new Set<string>(brandsOfStoreType(store).map((b) => b.id));
  const scope = data.products.filter((product) =>
    brand !== 'all' ? product.stores.includes(brand) : !storeBrands || product.stores.some((s) => storeBrands.has(s)),
  );
  const fits = scope.filter((product) => qualifies(product, criteria));

  // A kind the store has nothing of at all (after switching brand) is dropped rather than shown empty.
  const legacy = first(params.menu);
  const requested = kindParam(params) ?? (isKind(legacy) ? legacy : kindByName(legacy));
  const kind = requested && scope.some((product) => kindOfProduct(product) === requested) ? requested : null;

  const counts = new Map<KindId, number>();
  for (const product of fits) counts.set(kindOfProduct(product), (counts.get(kindOfProduct(product)) ?? 0) + 1);
  const groups: MenuTab[] = menuGroups(store)
    .map((g) => ({
      name: g.name,
      kinds: g.kinds.filter((k) => counts.has(k.id)).map((k) => ({ id: k.id, name: k.name, count: counts.get(k.id)! })),
    }))
    .filter((g) => g.kinds.length > 0);

  const inKind = (product: Product) => !kind || kindOfProduct(product) === kind;
  const considered = scope.filter(inKind);
  const shown = fits.filter(inKind);

  // A cafe opens on drinks and a burger store on meals: sections follow the store's menu order.
  const menuOrder = new Map(menuGroups(store).flatMap((g) => g.kinds).map((k, i) => [k.id, i]));
  const firstAt = new Map<Category, number>();
  for (const product of shown) {
    const at = menuOrder.get(kindOfProduct(product)) ?? Infinity;
    if (!firstAt.has(product.category) || at < firstAt.get(product.category)!) firstAt.set(product.category, at);
  }
  const sections: Section[] = [...firstAt.keys()]
    .sort((a, b) => firstAt.get(a)! - firstAt.get(b)! || CATEGORIES.indexOf(a) - CATEGORIES.indexOf(b))
    .map((category) => {
      const ranked = rankProducts(shown.filter((p) => p.category === category), criteria);
      return { category, ranked, excluded: considered.filter((p) => p.category === category).length - ranked.length };
    });

  /** This view with some of the selection changed. Pass `{ kind: '' }` in `extra` to drop the kind. */
  const query = (change: Partial<Selection> = {}, extra: Record<string, string> = {}) =>
    toQuery(selection, change, { ...(kind ? { kind } : {}), ...extra });

  return {
    selection,
    data,
    kind,
    groups,
    sections,
    /** Products in the store (and kind) that the goal leaves out. */
    excluded: considered.length - shown.length,
    /** Products in the store (and kind) at all, before the goal picks. */
    inScope: considered.length,
    proteinOnly: needsProteinSource(criteria),
    query,
  };
}
