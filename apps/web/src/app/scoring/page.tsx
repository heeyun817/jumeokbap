import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORIES, GOALS, GOAL_COMPONENTS, METRICS, formatNumber, type Category, type GoalId } from '@jumeokbap/core';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, ranking } from '@/lib/data';
import type { SearchParams } from '@/lib/selection';
import { brandName } from '@/lib/view';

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
  const goalParam = first(params.goal);
  const categoryParam = first(params.category);
  const goal: GoalId = GOALS.some((g) => g.id === goalParam) ? (goalParam as GoalId) : 'weight-loss';
  const category: Category = CATEGORIES.includes(categoryParam as Category) ? (categoryParam as Category) : '식사';
  const goalName = GOALS.find((g) => g.id === goal)!.name;
  const parts = GOAL_COMPONENTS[goal];

  const examples = ranking(
    { store: 'all', brand: 'all', category, goal, recommendedOnly: false, categoryChosen: true },
    catalog(),
  )
    .filter((r) => r.rank !== null)
    .slice(0, 3);

  const notes: string[] = [];
  if (parts.some((p) => p.metric === 'proteinDensity')) notes.push('단백질 밀도는 100kcal당 단백질(g)이에요. 100kcal 미만은 100kcal로 계산해요.');
  if (parts.some((p) => p.metric === 'kcalForGain')) notes.push('열량 충분은 가운데 구간에서 만점이고, 그보다 적거나 많으면 점수가 낮아져요.');

  return (
    <>
      <SiteHeader current="scoring" query={`?goal=${goal}&category=${category}`} />
      <h1 className="page-title">점수 기준</h1>
      <p>구매 단위에 맞춰 환산한 영양값으로 같은 카테고리의 상품을 비교합니다.</p>

      <nav className="guide-tabs" aria-label="목적 선택">
        {GOALS.map((g) => (
          <Link key={g.id} href={`/scoring?goal=${g.id}&category=${category}`} aria-current={g.id === goal ? 'true' : undefined}>
            {g.name}
          </Link>
        ))}
      </nav>

      <div className="guide-layout">
        <section className="allocation">
          <h2>{goalName} 배점</h2>
          <p>항목별 점수를 합하면 최대 100점이에요.</p>
          {parts.map(({ metric, weight }) => (
            <div key={metric} className="weight-row">
              <div className="between">
                <strong>{METRICS[metric].name}</strong>
                <b>{weight}점</b>
              </div>
              <meter min={0} max={100} value={weight} aria-label={`${METRICS[metric].name} 배점`} />
            </div>
          ))}
        </section>

        <div>
          <section>
            <h2>항목별 구간</h2>
            <nav className="guide-tabs" aria-label="카테고리 선택">
              {CATEGORIES.map((c) => (
                <Link key={c} href={`/scoring?goal=${goal}&category=${c}`} aria-current={c === category ? 'true' : undefined}>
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
                      <th scope="row">{m.name}</th>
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
              {category}의 {goalName} 상위 상품
            </h2>
            <table>
              <tbody>
                {examples.map(({ product, result }) => (
                  <tr key={product.id}>
                    <th scope="row">
                      <Link href={`/product/${product.id}?goal=${goal}`}>{product.name}</Link>
                      <small className="bio">
                        {[brandName(product.stores[0]!), product.variant, `${product.serving.label} ${formatNumber(product.serving.amount)}${product.serving.unit}`]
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

          <p className="meta">필수 영양성분이 빠지면 ‘점수 산정 전’으로 표시해요. 같은 점수는 공동 순위예요. 2026.11.26 승인 기준이며 전문가 검증 전입니다.</p>
        </div>
      </div>
    </>
  );
}
