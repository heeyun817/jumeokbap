import Link from 'next/link';
import { BRANDS, GOALS, KINDS, KIND_GROUPS, STORE_TYPES, brandsOfStoreType, type StoreType } from '@jumeokbap/core';
import { ProductImage } from '@/components/ProductImage';
import { ProductGrid } from '@/components/ProductGrid';
import { SiteHeader } from '@/components/SiteHeader';
import { productCount } from '@/lib/data';
import { toQuery, type SearchParams } from '@/lib/selection';
import { scopeLabel } from '@/lib/view';

import { browse } from './_browse';

const STORE_TABS: (StoreType | 'all')[] = ['all', 'cafe', 'convenience', 'burger', 'restaurant'];
const PICKS = 8;
const storeCovers = { cafe: ['mega', '헤이즐넛라떼'], convenience: ['cu', '한돈불백정식'], burger: ['mcdonalds', '더블쿼터파운더치즈 버거'], restaurant: ['subway', '그린 샐러드'] } as const;

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { selection, data, ranked, menu, options, query } = await browse(await searchParams);
  const picks = ranked.filter((r) => r.rank !== null).slice(0, PICKS);
  const brands = selection.store === 'all' ? [] : brandsOfStoreType(selection.store);
  const goalName = GOALS.find((g) => g.id === selection.goal)!.name;
  const groupMenus = (selection.store === 'convenience' || selection.store === 'restaurant') && options.length > 7;
  const available = KINDS.filter((kind) => (options as readonly string[]).includes(kind.name));
  const activeGroup = available.find((kind) => kind.name === menu)?.group;
  const visibleOptions = groupMenus
    ? activeGroup ? available.filter((kind) => kind.group === activeGroup).map((kind) => kind.name) : [menu]
    : options;

  return (
    <>
      <SiteHeader current="home" query={query()} />
      <h1 className="page-title">매장 탐색</h1>

      <nav className="store-tabs store-shelf" aria-label="매장 종류">
        {STORE_TABS.map((store) => {
          const cover = store === 'all' ? undefined : data.products.find(
            (product) => product.image && product.stores.includes(storeCovers[store][0]) && product.name === storeCovers[store][1],
          );
          return (
            <Link key={store} href={`/${toQuery(selection, { store, brand: 'all', categoryChosen: false })}`} aria-current={selection.store === store ? 'true' : undefined}>
              {store === 'all' && <span className="catalog-count">{data.products.length.toLocaleString('ko-KR')}<small>개 상품</small></span>}
              {cover && <span className="store-cover" aria-hidden="true"><ProductImage src={cover.image} /></span>}
              <span>{store === 'all' ? '전체' : STORE_TYPES[store]}</span>
            </Link>
          );
        })}
      </nav>

      {brands.length > 0 && (
        <nav className="brand-list" aria-label="브랜드">
          <Link className="all" href={`/${query({ brand: 'all' })}`} aria-current={selection.brand === 'all' ? 'true' : undefined}>
            <i aria-hidden="true">ALL</i><span>전체</span>
          </Link>
          {brands.map((brand) => {
            const count = productCount(brand.id as (typeof BRANDS)[number]['id'], data);
            return (
              <Link
                key={brand.id}
                className={count === 0 ? 'empty' : undefined}
                href={`/${query({ brand: brand.id as (typeof BRANDS)[number]['id'] })}`}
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
          {groupMenus && (
            <nav className="menu-groups store-tabs" aria-label="상품 종류 묶음">
              {KIND_GROUPS.map((group) => {
                const first = available.find((kind) => kind.group === group);
                if (!first) return null;
                return <Link key={group} href={`/${query({}, { menu: activeGroup === group ? menu : first.name })}`} aria-current={activeGroup === group ? 'true' : undefined}>{group}</Link>;
              })}
            </nav>
          )}
          <div className="choices" role="group" aria-label="카테고리 선택">
            {visibleOptions.map((category) => (
              <Link key={category} href={`/${selection.store === 'all' ? toQuery(selection, {}, { category }) : query({}, { menu: category })}`} aria-current={menu === category ? 'true' : undefined}>
                {category}
              </Link>
            ))}
          </div>
          <div className="choices" role="group" aria-label="목적 선택">
            {GOALS.map((goal) => (
              <Link key={goal.id} href={`/${query({ goal: goal.id })}`} aria-current={selection.goal === goal.id ? 'true' : undefined}>
                {goal.name}
              </Link>
            ))}
          </div>
        </aside>

        <section aria-labelledby="picks-title">
          <div className="results-heading">
            <div>
              <h2 id="picks-title">{menu} 상위 상품</h2>
              <small>{scopeLabel(selection)} / {goalName} 기준</small>
            </div>
            <Link className="primary" href={`/ranking${query()}`}>전체 랭킹 보기</Link>
          </div>
          {picks.length > 0 ? (
            <ProductGrid visible={picks} ranking={ranked} goal={selection.goal} />
          ) : (
            <p className="empty-state">이 조건에 등록된 상품이 아직 없어요. 다른 브랜드나 카테고리를 골라 보세요.</p>
          )}
        </section>
      </div>
    </>
  );
}
