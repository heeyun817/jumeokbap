import Link from 'next/link';
import { BRANDS, CATEGORIES, GOALS, STORE_TYPES, brandsOfStoreType, type StoreType } from '@jumeokbap/core';
import { ProductCard } from '@/components/ProductCard';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, productCount, ranking } from '@/lib/data';
import { parseSelection, storeChange, toQuery, type SearchParams } from '@/lib/selection';
import { scopeLabel } from '@/lib/view';

const STORE_TABS: (StoreType | 'all')[] = ['all', 'cafe', 'convenience', 'burger'];
const PICKS = 8;

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const selection = parseSelection(await searchParams);
  const data = catalog();
  const ranked = ranking(selection, data);
  const picks = ranked.filter((r) => r.rank !== null).slice(0, PICKS);
  const brands = selection.store === 'all' ? [] : brandsOfStoreType(selection.store);
  const goalName = GOALS.find((g) => g.id === selection.goal)!.name;

  return (
    <>
      <SiteHeader current="home" query={toQuery(selection)} />
      <h1 className="page-title">매장별 상품</h1>

      <nav className="store-tabs" aria-label="매장 종류">
        {STORE_TABS.map((store) => (
          <Link key={store} href={`/${toQuery(selection, storeChange(selection, store))}`} aria-current={selection.store === store ? 'true' : undefined}>
            {store === 'all' ? '전체' : STORE_TYPES[store]}
          </Link>
        ))}
      </nav>

      {brands.length > 0 && (
        <nav className="brand-list" aria-label="브랜드">
          <Link className="all" href={`/${toQuery(selection, { brand: 'all' })}`} aria-current={selection.brand === 'all' ? 'true' : undefined}>

            <span>전체</span>
          </Link>
          {brands.map((brand) => {
            const count = productCount(brand.id as (typeof BRANDS)[number]['id'], data);
            return (
              <Link
                key={brand.id}
                className={count === 0 ? 'empty' : undefined}
                href={`/${toQuery(selection, { brand: brand.id as (typeof BRANDS)[number]['id'] })}`}
                aria-current={selection.brand === brand.id ? 'true' : undefined}
              >
                <i aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brands/${brand.id}.png`} alt="" />
                </i>
                <span>
                  {brand.name}
                  {count === 0 && <small>준비 중</small>}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      <div className="workspace">
        <aside className="filters">
          <h2>탐색 조건</h2>
          <div className="group">
            <span className="group-title">카테고리</span>
            <div className="choices">
              {CATEGORIES.map((category) => (
                <Link key={category} href={`/${toQuery(selection, { category, categoryChosen: true })}`} aria-current={selection.category === category ? 'true' : undefined}>
                  {category}
                </Link>
              ))}
            </div>
          </div>
          <div className="group">
            <span className="group-title">목적</span>
            <div className="choices">
              {GOALS.map((goal) => (
                <Link key={goal.id} href={`/${toQuery(selection, { goal: goal.id })}`} aria-current={selection.goal === goal.id ? 'true' : undefined}>
                  {goal.name}
                </Link>
              ))}
            </div>
          </div>
          <Link className="primary" href={`/ranking${toQuery(selection)}`}>
            전체 랭킹 보기
          </Link>
        </aside>

        <section aria-labelledby="picks-title">
          <div className="between">
            <h2 id="picks-title">
              {selection.category} 상위 상품
            </h2>
            <small>{scopeLabel(selection)} / {goalName} 기준</small>
          </div>
          {picks.length > 0 ? (
            <div className="product-grid">
              {picks.map((r, i) => (
                <ProductCard
                  key={r.product.id}
                  ranked={r}
                  goal={selection.goal}
                  showRank={r.rank !== ranked[i - 1]?.rank}
                  tied={r.rank === ranked[i - 1]?.rank || r.rank === ranked[i + 1]?.rank}
                  endorsements={data.endorsements.get(r.product.id)}
                />
              ))}
            </div>
          ) : (
            <p className="empty-state">이 조건에 등록된 상품이 아직 없어요. 다른 브랜드나 카테고리를 골라 보세요.</p>
          )}
        </section>
      </div>
    </>
  );
}
