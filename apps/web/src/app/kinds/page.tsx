import type { Metadata } from 'next';
import Link from 'next/link';
import {
  GOALS,
  STORE_TYPES,
  brandsOfStoreType,
  formatNumber,
  menuGroups,
  rankProducts,
  type GoalId,
  type KindId,
  type Product,
  type StoreType,
} from '@jumeokbap/core';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog } from '@/lib/data';
import { parseSelection, type SearchParams } from '@/lib/selection';

export const metadata: Metadata = { title: '종류별 모아보기' };

export default async function KindsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const selection = parseSelection(params);
  const data = await catalog();
  const store = selection.store;
  const storeBrands = store === 'all' ? null : new Set<string>(brandsOfStoreType(store).map((b) => b.id));
  const inStore = (p: Product) => !storeBrands || p.stores.some((s) => storeBrands.has(s));

  const byKind = new Map<KindId, Product[]>();
  for (const p of data.products) {
    if (!inStore(p)) continue;
    const kind = data.kinds.get(p.id)!;
    if (!byKind.has(kind)) byKind.set(kind, []);
    byKind.get(kind)!.push(p);
  }
  /** The best product with a photo for the chosen goal stands for its kind (else its brand logo). */
  const coverOf = (products: Product[]) => rankProducts(products, selection.goal).find((r) => r.product.image)?.product ?? products[0]!;
  const query = (next: { store?: StoreType | 'all'; goal?: GoalId; kind?: KindId } = {}) => {
    const s = next.store ?? store;
    const q = new URLSearchParams({ ...(s !== 'all' ? { store: s } : {}), goal: next.goal ?? selection.goal, ...(next.kind ? { kind: next.kind } : {}) });
    return `?${q}`;
  };

  return (
    <>
      <SiteHeader current="kinds" />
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
      <div className="guide-tabs goal-rail" role="group" aria-label="목적">
        {GOALS.map((goal) => (
          <Link key={goal.id} href={`/kinds${query({ goal: goal.id })}`} aria-current={selection.goal === goal.id ? 'true' : undefined}>
            {goal.name}
          </Link>
        ))}
      </div>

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
    </>
  );
}
