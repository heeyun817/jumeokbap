import type { Metadata } from 'next';
import Link from 'next/link';
import { GOALS, formatNumber } from '@jumeokbap/core';
import { EndorsementBadge } from '@/components/EndorsementBadge';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, ranking } from '@/lib/data';
import { parseSelection, toQuery, type SearchParams } from '@/lib/selection';
import { GOAL_METRIC, artFor, brandName, nutrientText, scopeLabel } from '@/lib/view';

export const metadata: Metadata = { title: '영양 랭킹' };

const PAGE = 50;

export default async function RankingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const selection = parseSelection(params);
  const limit = Math.max(PAGE, Number(params.limit) || PAGE);
  const data = catalog();
  const ranked = ranking(selection, data);
  const shown = ranked.slice(0, limit);
  const top = ranked[0]?.product;
  const goalName = GOALS.find((g) => g.id === selection.goal)!.name;
  const query = toQuery(selection);

  return (
    <>
      <SiteHeader current="ranking" query={query} />
      <div className="content-grid">
        <div className="band">
          <div className="band-copy">
            <small>{scopeLabel(selection)}</small>
            <h1>{selection.category} 랭킹</h1>
            <span className="pill">{goalName}</span>
          </div>
          {top && (
            <div className="band-stage" aria-hidden="true">
              <ProductImage src={top.image} fallback={artFor(top)} />
            </div>
          )}
        </div>

        <section>
          <nav className="guide-tabs" aria-label="목적">
            {GOALS.map((goal) => (
              <Link key={goal.id} href={`/ranking${toQuery(selection, { goal: goal.id })}`} aria-current={goal.id === selection.goal ? 'true' : undefined}>
                {goal.name}
              </Link>
            ))}
          </nav>
          <div className="toolbar">
            <Link className="nav" href={`/${query}`}>
              ← 조건 바꾸기
            </Link>
            <Link
              className="recommend-switch"
              role="switch"
              aria-checked={selection.recommendedOnly}
              href={`/ranking${toQuery(selection, { recommendedOnly: !selection.recommendedOnly })}`}
            >
              <span className="track" aria-hidden="true" />
              추천 상품만 보기
            </Link>
            <span className="meta">상품 {formatNumber(ranked.length)}개</span>
          </div>

          {shown.length === 0 && (
            <p className="empty-state">
              {selection.recommendedOnly
                ? '추천 기록이 있는 상품이 아직 없어요. 추천 상품만 보기를 꺼 보세요.'
                : '이 조건에 맞는 상품이 아직 없어요. 조건 바꾸기에서 브랜드나 카테고리를 바꿔 보세요.'}
            </p>
          )}

          {shown.map(({ product, result, rank }, i) => {
            const tied = rank !== null && (shown[i - 1]?.rank === rank || shown[i + 1]?.rank === rank);
            return (
              <Link key={product.id} className="row" href={`/product/${product.id}?goal=${selection.goal}`}>
                <span className="rank">
                  {rank ?? '–'}
                  <em>{rank === null ? '' : tied ? '공동 위' : '위'}</em>
                </span>
                <ProductImage className="thumb" src={product.image} fallback={artFor(product)} />
                <span>
                  <small>{brandName(product.stores[0]!)}</small>
                  <strong>{product.name}</strong>
                  <small>
                    {[product.variant, product.serving.label, nutrientText(product, GOAL_METRIC[selection.goal])].filter(Boolean).join(' · ')}
                  </small>
                  <EndorsementBadge endorsements={data.endorsements.get(product.id)} />
                </span>
                {result.scored ? (
                  <b>
                    {result.score}
                    <span className="unit">점</span>
                  </b>
                ) : (
                  <b className="unscored">산정 전</b>
                )}
              </Link>
            );
          })}

          {ranked.length > shown.length && (
            <Link className="more" href={`/ranking${toQuery(selection, {}, { limit: String(limit + PAGE) })}`} scroll={false}>
              더 보기 ({formatNumber(ranked.length - shown.length)}개 남음)
            </Link>
          )}

          <Link className="guide-link" href={`/scoring?goal=${selection.goal}&category=${selection.category}`}>
            점수 기준 보기 →
          </Link>
        </section>
      </div>
    </>
  );
}
