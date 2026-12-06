import Link from 'next/link';
import { STORE_TYPES, brandsOfStoreType, formatNumber, getKind, type BrandId, type StoreType } from '@jumeokbap/core';
import { ProductImage } from '@/components/ProductImage';
import { ProductGrid } from '@/components/ProductGrid';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { KindChoices } from '@/components/KindChoices';
import { NoFit } from '@/components/NoFit';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, comparedProducts, productCount } from '@/lib/data';
import { criteriaName, parseSelection, scoringQuery, toQuery, type SearchParams } from '@/lib/selection';
import { proteinNote, scopeLabel } from '@/lib/view';

import { browse } from './_browse';

const STORE_TABS: StoreType[] = ['cafe', 'convenience', 'burger', 'pizza', 'chicken', 'bakery', 'restaurant'];
/** Top picks per section: one row on a wide screen. */
const SHELF = 5;
/** Top picks when one kind is chosen and there is a single list. */
const KIND_PICKS = 10;
const storeCovers = { cafe: ['mega', '헤이즐넛라떼'], convenience: ['cu', '한돈불백정식'], burger: ['mcdonalds', '더블쿼터파운더치즈 버거'], pizza: ['pizzaschool', '페퍼로니피자'], chicken: ['bhc', '뿌링클'], bakery: ['dunkin', '페이머스 글레이즈드 도넛'], restaurant: ['subway', '그린 샐러드'] } as const;

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  // The home always shows one store and one of its brands: the first of each until the user picks.
  // Everything at once is the ranking page's job.
  const params = await searchParams;
  const asked = parseSelection(params);
  const store = asked.store === 'all' ? STORE_TABS[0]! : asked.store;
  const catalogData = await catalog();
  const brands = brandsOfStoreType(store).filter((brand) => productCount(brand.id as BrandId, catalogData) > 0);
  const brand = asked.brand !== 'all' ? asked.brand : (brands[0]?.id as BrandId | undefined);
  const { selection, data, kind, groups, sections, excluded, inScope, proteinOnly, query } =
    await browse({ ...params, store, ...(brand ? { brand } : {}) });
  const goal = criteriaName(selection);
  const scope = scopeLabel(selection);
  const kindName = kind ? getKind(kind).name : null;
  const kinds = groups.flatMap((g) => g.kinds);
  const allKinds = `/${query({}, { kind: '' })}`;

  return (
    <>
      <SiteHeader current="home" query={query()} />
      <h1 className="page-title">매장 탐색</h1>

      <GoalRail selection={selection} href={(change) => `/${query(change)}`} label="목적 선택" />

      <nav className="store-tabs store-shelf" aria-label="매장 종류">
        {STORE_TABS.map((store) => {
          const cover = data.products.find(
            (product) => product.image && product.stores.includes(storeCovers[store][0]) && product.name === storeCovers[store][1],
          );
          return (
            <Link key={store} href={`/${toQuery(selection, { store, brand: 'all', categoryChosen: false })}`} aria-current={selection.store === store ? 'true' : undefined}>
              {cover && <span className="store-cover" aria-hidden="true"><ProductImage src={cover.image} /></span>}
              <span>{STORE_TYPES[store]}</span>
            </Link>
          );
        })}
      </nav>

      {brands.length > 0 && (
        <nav className="brand-list" aria-label="브랜드">
          {/* Only brands with products: a brand without data is not shown at all. */}
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/${query({ brand: brand.id as BrandId })}`}
              aria-current={selection.brand === brand.id ? 'true' : undefined}
            >
              <i aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brands/${brand.id}.png`} alt="" />
              </i>
              <span>{brand.name}</span>
            </Link>
          ))}
        </nav>
      )}

      {kinds.length > 0 && (
        <div className="menu-bar">
          <KindChoices current={kindName}
            all={{ name: '전체', href: allKinds, count: kinds.reduce((sum, k) => sum + k.count, 0) }}
            options={kinds.map((k) => ({ name: k.name, href: `/${query({}, { kind: k.id })}`, count: k.count }))}
            groups={groups.map((g) => ({ name: g.name, kinds: g.kinds.map((k) => k.name) }))} />
        </div>
      )}

      {proteinOnly && sections.length > 0 && (
        <p className="gate-note">
          {proteinNote(selection)}
          {excluded > 0 && ` 나머지 ${formatNumber(excluded)}개는 뺐어요.`}{' '}
          <Link href={`/scoring${scoringQuery(selection, {}, { category: sections[0]!.category })}`}>기준 보기</Link>
        </p>
      )}

      {sections.length === 0 ? (
        <NoFit subject={kindName ?? scope} criteria={goal} inScope={inScope} allHref={kind ? allKinds : undefined} />
      ) : (
        sections.map(({ category, ranked }) => {
          const scored = ranked.filter((r) => r.rank !== null);
          const picks = (scored.length > 0 ? scored : ranked).slice(0, kind ? KIND_PICKS : SHELF);
          const title = !kindName ? category : sections.length > 1 ? `${kindName} / ${category}` : kindName;
          const id = `picks-${category}`;
          return (
            <section key={category} className="menu-section" aria-labelledby={id}>
              <div className="results-heading">
                <div>
                  <h2 id={id}>{title}</h2>
                  <small>{scope} / {goal} 기준 상위</small>
                </div>
                <Link className="text-link" href={`/ranking${query({ category })}`}>
                  {ranked.length > picks.length ? `${formatNumber(ranked.length)}개 모두 보기` : '랭킹 보기'}
                </Link>
              </div>
              <ProductGrid visible={picks} ranking={ranked} selection={selection} layout={kind ? 'grid' : 'shelf'}
                compareHref={(compare) => `/${query({ compare })}`} />
            </section>
          );
        })
      )}
      <CompareTray products={comparedProducts(selection, data)} compareHref={`/compare${scoringQuery(selection)}`} clearHref={`/${query({ compare: [] })}`} />
    </>
  );
}
