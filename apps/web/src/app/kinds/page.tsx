import type { Metadata } from 'next';
import Link from 'next/link';
import {
  STORE_TYPES,
  brandsOfStoreType,
  formatNumber,
  menuGroups,
  needsProteinSource,
  qualifies,
  rankProducts,
  type KindId,
  type Product,
  type StoreType,
} from '@jumeokbap/core';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, comparedProducts } from '@/lib/data';
import { criteriaOf, parseSelection, scoringQuery, toQuery, type SearchParams, type Selection } from '@/lib/selection';
import { proteinNote } from '@/lib/view';

export const metadata: Metadata = { title: '종류별 모아보기' };

export default async function KindsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const selection = parseSelection(params);
  const data = await catalog();
  const store = selection.store;
  const storeBrands = store === 'all' ? null : new Set<string>(brandsOfStoreType(store).map((b) => b.id));
  const inStore = (p: Product) => !storeBrands || p.stores.some((s) => storeBrands.has(s));

  // Only what fits the goal: under 근육 증량, a kind with no protein source in it is not listed.
  const criteria = criteriaOf(selection);
  const byKind = new Map<KindId, Product[]>();
  for (const p of data.products) {
    if (!inStore(p) || !qualifies(p, criteria)) continue;
    const kind = data.kinds.get(p.id)!;
    if (!byKind.has(kind)) byKind.set(kind, []);
    byKind.get(kind)!.push(p);
  }
  /** The best product with a photo for the chosen goal stands for its kind (else its brand logo). */
  const coverOf = (products: Product[]) => rankProducts(products, criteria).find((r) => r.product.image)?.product ?? products[0]!;
  const query = (next: { store?: StoreType | 'all'; kind?: KindId } = {}, change: Partial<Selection> = {}) =>
    toQuery({ ...selection, store: next.store ?? store, brand: 'all', categoryChosen: false }, change, next.kind ? { kind: next.kind } : {});

  return (
    <>
      <SiteHeader current="kinds" query={scoringQuery(selection)} />
      <div className="page-title">
        <h1>종류별 모아보기</h1>
      </div>
      <nav className="store-tabs" aria-label="매장 종류">
        <Link href={`/kinds${query({ store: 'all' })}`} aria-current={store === 'all' ? 'true' : undefined}>
          전체 매장
        </Link>
        {(Object.entries(STORE_TYPES) as [StoreType, string][]).map(([id, name]) => (
          <Link key={id} href={`/kinds${query({ store: id })}`} aria-current={store === id ? 'true' : undefined}>
            {name}
          </Link>
        ))}
      </nav>
      <GoalRail selection={selection} href={(change) => `/kinds${query({}, change)}`} />
      {needsProteinSource(criteria) && <p className="gate-note">{proteinNote(selection)} 개수도 그런 메뉴만 센 거예요.</p>}

      {menuGroups(store).map((group) => {
        const kinds = group.kinds.filter((k) => (byKind.get(k.id)?.length ?? 0) > 0);
        if (kinds.length === 0) return null;
        return (
          <section key={group.name} className="kind-group">
            <h2>{group.name}</h2>
            <div className="kind-grid">
              {kinds.map((kind) => {
                const products = byKind.get(kind.id)!;
                const cover = coverOf(products);
                return (
                  <Link key={kind.id} className="kind-tile" href={`/ranking${query({ kind: kind.id })}`}>
                    <div className="picture" data-brand={cover.stores[0]}>
                      <ProductImage src={cover.image} fallbackBrand={cover.stores[0]} />
                    </div>
                    <strong>{kind.name}</strong>
                    <small>{formatNumber(products.length)}개</small>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      <CompareTray products={comparedProducts(selection, data)} compareHref={`/compare${scoringQuery(selection)}`} clearHref={`/kinds${query({}, { compare: [] })}`} />
    </>
  );
}
