import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { GOALS, formatNumber, qualifies, scoreProduct, servingText, type Criteria, type GoalId, type Product, type ScoreResult } from '@jumeokbap/core';
import { GoalRail } from '@/components/GoalRail';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, comparedProducts } from '@/lib/data';
import { COMPARE_MAX, criteriaName, criteriaOf, parseSelection, scoringQuery, type SearchParams } from '@/lib/selection';
import { NUTRIENT_ROWS, PROTEIN_SOURCE_TEXT, brandName } from '@/lib/view';
import { METRIC_LABELS } from '@/lib/weights';

export const metadata: Metadata = { title: '상품 비교' };

/** A score, null when it cannot be worked out, or false when the product is not ranked for it. */
type Cell = number | null | false;

/** Columns holding the highest number in a row, when there is something to compare. */
function highest(values: readonly Cell[]): Set<number> {
  const present = values.filter((v): v is number => typeof v === 'number');
  if (present.length < 2) return new Set();
  const top = Math.max(...present);
  if (present.every((v) => v === top)) return new Set();
  return new Set(values.flatMap((v, i) => (v === top ? [i] : [])));
}

function ScoreCells({ values, render }: { values: readonly Cell[]; render: (value: number, i: number) => ReactNode }) {
  const best = highest(values);
  return values.map((value, i) => (
    <td key={i} className={best.has(i) ? 'best' : undefined}>
      {value === false ? <span className="missing">순위 제외</span> : value === null ? <span className="missing">산정 전</span> : render(value, i)}
      {best.has(i) && <span className="sr-only"> (가장 높음)</span>}
    </td>
  ));
}

const scoreOf = (r: ScoreResult) => (r.scored ? r.score : null);
/** The score as a ranking would show it: none for a product the goal does not rank (black coffee for 근육 증량). */
const rankedScore = (product: Product, by: GoalId | Criteria): Cell => (qualifies(product, by) ? scoreOf(scoreProduct(product, by)) : false);

export default async function ComparePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const selection = parseSelection(await searchParams);
  const data = await catalog();
  const products: Product[] = comparedProducts(selection, data);
  const criteria = criteriaOf(selection);
  const name = criteriaName(selection);
  const here = (change: Parameters<typeof scoringQuery>[1]) => `/compare${scoringQuery(selection, change)}`;
  const results = products.map((p) => scoreProduct(p, criteria));
  const categories = [...new Set(products.map((p) => p.category))];
  const hasCaffeine = products.some((p) => p.caffeine !== undefined);
  const pickMore = `/ranking${scoringQuery(selection)}`;

  return (
    <>
      <SiteHeader current="compare" query={scoringQuery(selection)} />
      <div className="heading-line">
        <h1>상품 비교</h1>
        {products.length > 0 && products.length < COMPARE_MAX && <Link className="text-link" href={pickMore}>상품 더 담기</Link>}
      </div>

      {products.length === 0 ? (
        <section className="compare-empty">
          <h2>아직 담은 상품이 없어요</h2>
          <p>상품 카드의 비교 버튼을 누르면 {COMPARE_MAX}개까지 담아 나란히 볼 수 있어요.</p>
          <Link className="primary" href={pickMore}>랭킹에서 고르기</Link>
        </section>
      ) : (
        <>
          <GoalRail selection={selection} href={here} />
          {products.length === 1 && <p className="meta">하나 더 담으면 나란히 비교할 수 있어요.</p>}
          {categories.length > 1 && (
            <p className="meta">카테고리가 다른 상품이 섞여 있어요. 점수는 상품마다 자기 카테고리({categories.join(', ')}) 기준이에요.</p>
          )}

          <div className="compare-scroll">
            <table className="compare-table" style={{ '--cols': products.length } as CSSProperties}>
              <thead>
                <tr>
                  <td />
                  {products.map((p) => (
                    <th key={p.id} scope="col">
                      <Link className="compare-product" href={`/product/${p.id}${scoringQuery(selection)}`}>
                        <span className="picture" data-brand={p.stores[0]}><ProductImage src={p.image} fallbackBrand={p.stores[0]} /></span>
                        <small>{brandName(p.stores[0]!)}</small>
                        <strong>{p.name}</strong>
                        <small>{[p.variant, servingText(p.serving)].filter(Boolean).join(' ')}</small>
                      </Link>
                      <Link className="compare-remove" href={here({ compare: selection.compare.filter((id) => id !== p.id) })} scroll={false}
                        aria-label={`${p.name} 비교에서 빼기`}>
                        빼기
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr className="total-row">
                  <th scope="row">{name} 점수</th>
                  <ScoreCells values={products.map((p) => rankedScore(p, criteria))} render={(v) => <><b>{v}</b>점</>} />
                </tr>
                {criteria.map(({ metric, weight }) => (
                  <tr key={metric}>
                    <th scope="row">{METRIC_LABELS[metric].name}</th>
                    <ScoreCells
                      values={results.map((r) => (r.scored ? r.components.find((c) => c.metric === metric)!.points : null))}
                      render={(points, i) => {
                        const part = (results[i] as Extract<ScoreResult, { scored: true }>).components.find((c) => c.metric === metric)!;
                        return <><b>{points}</b><small> / {weight}</small><small className="bio">{formatNumber(part.value)}{part.unit}</small></>;
                      }}
                    />
                  </tr>
                ))}
              </tbody>

              <tbody>
                <tr className="row-group"><th scope="colgroup" colSpan={products.length + 1}>목적별 점수</th></tr>
                {GOALS.map((goal) => (
                  <tr key={goal.id}>
                    <th scope="row">{goal.name}</th>
                    <ScoreCells values={products.map((p) => rankedScore(p, goal.id))} render={(v) => <>{v}점</>} />
                  </tr>
                ))}
              </tbody>

              <tbody>
                <tr className="row-group"><th scope="colgroup" colSpan={products.length + 1}>영양정보 (1회 제공량)</th></tr>
                {NUTRIENT_ROWS.map(({ key, label, unit }) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    {products.map((p) => {
                      const value = p.nutrition[key];
                      return <td key={p.id}>{value === null ? <span className="missing">정보 없음</span> : `${formatNumber(value)}${unit}`}</td>;
                    })}
                  </tr>
                ))}
                {hasCaffeine && (
                  <tr>
                    <th scope="row">카페인</th>
                    {products.map((p) => (
                      <td key={p.id}>{p.caffeine === undefined ? <span className="missing">정보 없음</span> : `${formatNumber(p.caffeine)}mg`}</td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="meta">점수가 가장 높은 칸을 표시했어요. 영양값은 상품마다 1회 제공량 기준이라 양이 서로 다를 수 있어요.</p>
          {products.some((p) => !qualifies(p, 'muscle-gain')) && (
            <p className="meta">순위 제외: 근육 증량, 고단백처럼 단백질을 보는 기준은 {PROTEIN_SOURCE_TEXT}인 메뉴만 순위에 올려요.</p>
          )}
        </>
      )}
    </>
  );
}
