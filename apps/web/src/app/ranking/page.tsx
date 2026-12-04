import type { Metadata } from 'next';
import Link from 'next/link';
import { formatNumber } from '@jumeokbap/core';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { ProductGrid } from '@/components/ProductGrid';
import { SiteHeader } from '@/components/SiteHeader';
import { browse } from '../_browse';
import { comparedProducts } from '@/lib/data';
import { criteriaName, scoringQuery, type SearchParams } from '@/lib/selection';
import { scopeLabel } from '@/lib/view';

export const metadata: Metadata = { title: '영양 랭킹' };

const PAGE = 50;

export default async function RankingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { selection, data, ranked, menu, query: browseQuery } = await browse(params);
  const limit = Math.max(PAGE, Number(params.limit) || PAGE);
  const shown = ranked.slice(0, limit);
  const query = browseQuery();
  // Picking a product to compare keeps the list as long as it was.
  const keepLength: Record<string, string> = limit > PAGE ? { limit: String(limit) } : {};

  return (
    <>
      <SiteHeader current="ranking" query={query} />
      <div className="ranking-sheet">
        <div className="heading-line">
          <h1>{scopeLabel(selection)} {menu} 랭킹</h1>
          <Link className="text-link" href={`/${query}`}>조건 바꾸기</Link>
        </div>
        <section>
          <GoalRail selection={selection} href={(change) => `/ranking${browseQuery(change)}`} />
          <div className="toolbar">
            <span className="meta">{criteriaName(selection)} 점수순 / 상품 {formatNumber(ranked.length)}개</span>
          </div>

          {shown.length === 0 && (
            <p className="empty-state">
              이 조건에 맞는 상품이 아직 없어요. 조건 바꾸기에서 브랜드나 카테고리를 바꿔 보세요.
            </p>
          )}

          <ProductGrid visible={shown} ranking={ranked} selection={selection}
            compareHref={(compare) => `/ranking${browseQuery({ compare }, keepLength)}`} />

          {ranked.length > shown.length && (
            <Link className="more" href={`/ranking${browseQuery({}, { limit: String(limit + PAGE) })}`} scroll={false}>
              더 보기 ({formatNumber(ranked.length - shown.length)}개 남음)
            </Link>
          )}

          <Link className="guide-link" href={`/scoring${scoringQuery(selection, {}, { category: selection.category })}`}>
            점수 기준 보기
          </Link>
        </section>
      </div>
      <CompareTray products={comparedProducts(selection, data)} compareHref={`/compare${scoringQuery(selection)}`}
        clearHref={`/ranking${browseQuery({ compare: [] }, keepLength)}`} />
    </>
  );
}
