import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORIES, METRICS, formatNumber, needsProteinSource, servingText, type Category } from '@jumeokbap/core';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, comparedProducts, ranking } from '@/lib/data';
import { criteriaName, criteriaOf, parseSelection, scoringQuery, type SearchParams } from '@/lib/selection';
import { brandName, proteinNote } from '@/lib/view';
import { METRIC_LABELS } from '@/lib/weights';

export const metadata: Metadata = { title: '점수 기준' };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** "350kcal 이하" style labels for the full-marks and zero-points ends of a curve. */
function curveLabels(curve: readonly (readonly [number, number])[], unit: string): { full: string; zero: string } {
  const x = curve.map(([value]) => `${formatNumber(value)}${unit}`);
  if (curve.length === 4) return { full: `${x[1]} ~ ${x[2]}`, zero: `${x[0]} 이하 또는 ${x[3]} 이상` };
  const higherIsBetter = curve[0]![1] === 0;
  return higherIsBetter ? { full: `${x[1]} 이상`, zero: `${x[0]} 이하` } : { full: `${x[0]} 이하`, zero: `${x[1]} 이상` };
}

export default async function ScoringPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const selection = parseSelection(params);
  const categoryParam = first(params.category);
  const category: Category = CATEGORIES.includes(categoryParam as Category) ? (categoryParam as Category) : '식사';
  const name = criteriaName(selection);
  const parts = criteriaOf(selection);
  const here = (change: Parameters<typeof scoringQuery>[1] = {}, next: Category = category) =>
    `/scoring${scoringQuery(selection, change, { category: next })}`;
  const data = await catalog();

  const examples = ranking({ ...selection, store: 'all', brand: 'all', category, categoryChosen: true }, data)
    .filter((r) => r.rank !== null)
    .slice(0, 3);

  const notes: string[] = [];
  if (parts.some((p) => p.metric === 'proteinDensity')) notes.push('단백질 밀도는 100kcal당 단백질(g)이에요. 100kcal 미만은 100kcal로 계산해요.');
  if (parts.some((p) => p.metric === 'kcalForGain')) notes.push('열량 충분은 가운데 구간에서 만점이고, 그보다 적거나 많으면 점수가 낮아져요.');

  return (
    <>
      <SiteHeader current="scoring" query={scoringQuery(selection, {}, { category })} />
      <h1 className="page-title">점수 기준</h1>
      <p>구매 단위에 맞춰 환산한 영양값으로 같은 카테고리의 상품을 비교합니다.</p>

      <GoalRail selection={selection} href={(change) => here(change)} label="목적 선택" />

      <div className="guide-layout">
        <section className="allocation">
          <h2>{name} 배점</h2>
          <p>
            {selection.weights
              ? '직접 올린 비율대로 100점을 나눴어요. 항목별 구간은 기본 기준과 같아요.'
              : '항목별 점수를 합하면 최대 100점이에요. 기준 직접 정하기로 배점을 바꿀 수 있어요.'}
          </p>
          {parts.map(({ metric, weight }) => (
            <div key={metric} className="weight-row">
              <div className="between">
                <strong>{METRIC_LABELS[metric].name}</strong>
                <b>{weight}점</b>
              </div>
              <meter min={0} max={100} value={weight} aria-label={`${METRIC_LABELS[metric].name} 배점`} />
            </div>
          ))}
          {needsProteinSource(parts) && (
            <p className="gate-note">
              {proteinNote(selection)} 아메리카노나 젤리처럼 단백질이 거의 없는 메뉴는 점수가 있어도 순위에 넣지 않아요.
              식약처 ‘단백질 함유’ 표시 기준을 빌렸어요.
            </p>
          )}
        </section>

        <div>
          <section>
            <h2>항목별 구간</h2>
            <nav className="guide-tabs" aria-label="카테고리 선택">
              {CATEGORIES.map((c) => (
                <Link key={c} href={here({}, c)} aria-current={c === category ? 'true' : undefined}>
                  {c}
                </Link>
              ))}
            </nav>
            <table className="ranges">
              <thead>
                <tr>
                  <th>항목</th>
                  <th>만점 기준</th>
                  <th>0점 기준</th>
                </tr>
              </thead>
              <tbody>
                {parts.map(({ metric }) => {
                  const m = METRICS[metric];
                  const { full, zero } = curveLabels(m.curve[category], m.unit);
                  return (
                    <tr key={metric}>
                      <th scope="row">{METRIC_LABELS[metric].name}</th>
                      <td>{full}</td>
                      <td>{zero}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p>두 기준 사이에서는 수치에 비례해 점수를 줘요. 각 항목을 정수로 반올림한 뒤 더해요.</p>
            {notes.length > 0 && <p className="meta">{notes.join(' ')}</p>}
          </section>

          <section>
            <h2>
              {category}의 {name} 상위 상품
            </h2>
            <table>
              <tbody>
                {examples.map(({ product, result }) => (
                  <tr key={product.id}>
                    <th scope="row">
                      <Link href={`/product/${product.id}${scoringQuery(selection)}`}>{product.name}</Link>
                      <small className="bio">
                        {[brandName(product.stores[0]!), product.variant, servingText(product.serving)]
                          .filter(Boolean)
                          .join('  ')}
                      </small>
                    </th>
                    <td>{result.scored ? `${result.score}점` : '산정 전'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <p className="meta">필수 영양성분이 빠지면 ‘점수 산정 전’으로 표시해요. 같은 점수는 공동 순위예요. 기본 배점과 구간은 2026.11.26 승인 기준이며 전문가 검증 전입니다.</p>
        </div>
      </div>
      <CompareTray products={comparedProducts(selection, data)} compareHref={`/compare${scoringQuery(selection)}`} clearHref={here({ compare: [] })} />
    </>
  );
}
