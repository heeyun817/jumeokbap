import type { Metadata } from 'next';
import Link from 'next/link';
import { GOALS, formatNumber } from '@jumeokbap/core';
import { ProductGrid } from '@/components/ProductGrid';
import { SiteHeader } from '@/components/SiteHeader';
import { browse } from '../_browse';
import { type SearchParams } from '@/lib/selection';
import { scopeLabel } from '@/lib/view';

export const metadata: Metadata = { title: '영양 랭킹' };

const PAGE = 50;

export default async function RankingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { selection, data, ranked, menu, query: browseQuery } = await browse(params);
  const limit = Math.max(PAGE, Number(params.limit) || PAGE);
  const shown = ranked.slice(0, limit);
  const goalName = GOALS.find((g) => g.id === selection.goal)!.name;
  const query = browseQuery();

  return (
    <>
      <SiteHeader current="ranking" query={query} />
      <div className="ranking-sheet">
        <div className="heading-line">
          <h1>{scopeLabel(selection)} {menu} 랭킹</h1>
          <Link className="text-link" href={`/${query}`}>조건 바꾸기</Link>
        </div>
        <section>
          <nav className="guide-tabs goal-rail" aria-label="목적">
            {GOALS.map((goal) => (
              <Link key={goal.id} href={`/ranking${browseQuery({ goal: goal.id })}`} aria-current={goal.id === selection.goal ? 'true' : undefined}>
                {goal.name}
              </Link>
            ))}
          </nav>
          <div className="toolbar">
            <span className="meta">{goalName} 점수순 / 상품 {formatNumber(ranked.length)}개</span>
          </div>

          {shown.length === 0 && (
            <p className="empty-state">
              이 조건에 맞는 상품이 아직 없어요. 조건 바꾸기에서 브랜드나 카테고리를 바꿔 보세요.
            </p>
          )}

          <ProductGrid visible={shown} ranking={ranked} goal={selection.goal} />

          {ranked.length > shown.length && (
            <Link className="more" href={`/ranking${browseQuery({}, { limit: String(limit + PAGE) })}`} scroll={false}>
              더 보기 ({formatNumber(ranked.length - shown.length)}개 남음)
            </Link>
          )}

          <Link className="guide-link" href={`/scoring?goal=${selection.goal}&category=${selection.category}`}>
            점수 기준 보기
          </Link>
        </section>
      </div>
    </>
  );
}
