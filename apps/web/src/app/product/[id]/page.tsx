import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GOALS, describeProduct, formatNumber, getBrand, scoreProduct, type BrandId, type GoalId } from '@jumeokbap/core';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog } from '@/lib/data';
import type { SearchParams } from '@/lib/selection';
import { NUTRIENT_ROWS, SOURCE_LABELS, artFor, bestReason, brandName, conversionNote, worstReason } from '@/lib/view';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = catalog().byId.get((await params).id);
  return { title: product ? product.name : '상품 없음' };
}

const PLATFORM_LABELS = { instagram: '인스타그램', youtube: '유튜브', blog: '블로그', other: '기타' } as const;

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = catalog();
  const product = data.byId.get(id);
  if (!product) notFound();

  const goalParam = Array.isArray(query.goal) ? query.goal[0] : query.goal;
  const goal: GoalId = GOALS.some((g) => g.id === goalParam) ? (goalParam as GoalId) : 'weight-loss';
  const goalName = GOALS.find((g) => g.id === goal)!.name;
  const result = scoreProduct(product, goal);
  const notes = describeProduct(product);
  const brand = getBrand(product.stores[0] as BrandId);
  const endorsements = data.endorsements.get(product.id) ?? [];
  const missing = NUTRIENT_ROWS.filter((r) => product.nutrition[r.key] === null).map((r) => r.label);
  const backQuery = `?brand=${brand.id}&category=${product.category}&goal=${goal}`;

  return (
    <>
      <SiteHeader current="product" query={`?goal=${goal}`} />
      <Link className="nav" href={`/ranking${backQuery}`}>
        ← {brand.name} {product.category} 랭킹
      </Link>

      <div className="content-grid">
        <div className="band">
          <div className="band-copy">
            <small>
              {brandName(brand.id)} / {product.category}
              {product.maker ? ` · ${product.maker}` : ''}
            </small>
            <h1>{product.name}</h1>
            <p>
              {[product.variant, `${product.serving.label} ${formatNumber(product.serving.amount)}${product.serving.unit}`].filter(Boolean).join(' · ')}
              {product.price ? ` · ${formatNumber(product.price)}원` : ''}
            </p>
          </div>
          <div className="band-stage" aria-hidden="true">
            <ProductImage src={product.image} fallback={artFor(product)} />
          </div>
        </div>

        <div>
          <section className="scorebox">
            <nav className="guide-tabs" aria-label="목적">
              {GOALS.map((g) => (
                <Link key={g.id} href={`/product/${product.id}?goal=${g.id}`} aria-current={g.id === goal ? 'true' : undefined} scroll={false}>
                  {g.name}
                </Link>
              ))}
            </nav>
            <div className="between">
              <h2>{goalName} 점수</h2>
              <div>
                {result.scored ? (
                  <>
                    <strong className="score">{result.score}</strong> / 100
                  </>
                ) : (
                  <strong>점수 산정 전</strong>
                )}
              </div>
            </div>
            {result.scored ? (
              <>
                <p>{bestReason(product, result.components)}</p>
                {worstReason(result.components) && <p className="meta">{worstReason(result.components)}</p>}
                <details>
                  <summary>점수 계산 보기</summary>
                  <p>
                    {result.components.map((c) => `${c.name} ${formatNumber(c.value)}${c.unit} → ${c.points}/${c.maxPoints}점`).join(' + ')} ={' '}
                    {result.score}점
                  </p>
                </details>
              </>
            ) : (
              <p>점수에 필요한 성분({result.missing.map((k) => NUTRIENT_ROWS.find((r) => r.key === k)?.label).join(', ')})이 원자료에 없어요.</p>
            )}
            <Link className="guide-link" href={`/scoring?goal=${goal}&category=${product.category}`}>
              목적별 점수 기준 →
            </Link>
          </section>

          {(notes.strengths.length > 0 || notes.cautions.length > 0) && (
            <section>
              <h2>한눈에 보기</h2>
              <ul className="notes">
                {notes.strengths.map((n) => (
                  <li key={n} className="good">
                    {n}
                  </li>
                ))}
                {notes.cautions.map((n) => (
                  <li key={n} className="warn">
                    {n}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <div className="between">
              <h2>영양성분</h2>
              <small>{product.serving.label} 기준</small>
            </div>
            <table aria-label={`${product.serving.label} 기준 영양성분`}>
              <tbody>
                {NUTRIENT_ROWS.map(({ key, label, unit }) => {
                  const value = product.nutrition[key];
                  return (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      {value === null ? <td className="missing">정보 없음</td> : <td>{`${formatNumber(value)} ${unit}`}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {missing.length > 0 && <p className="meta">{missing.join('·')}은(는) 원자료에서 제공하지 않아요.</p>}
          </section>

          {endorsements.length > 0 && (
            <section>
              <h2>추천 기록</h2>
              {endorsements.map(({ endorser, url, date, note }) => (
                <article key={`${endorser.id}-${url}`} className="record">
                  <span aria-hidden="true" className="initial">
                    {endorser.name[0]}
                  </span>
                  <div>
                    <a target="_blank" rel="noopener noreferrer" href={endorser.url}>
                      {endorser.name}
                    </a>{' '}
                    <small>
                      {PLATFORM_LABELS[endorser.platform]}
                      {date ? ` · ${date}` : ''}
                    </small>
                    {endorser.description && <small className="bio">{endorser.description}</small>}
                    {note && <p>{note}</p>}
                    <a className="source-link" target="_blank" rel="noopener noreferrer" href={url}>
                      원본 보기 ↗
                    </a>
                  </div>
                </article>
              ))}
            </section>
          )}

          <section>
            <h2>자료 기준</h2>
            <p>{conversionNote(product)}</p>
            <p className="meta">
              출처 · {SOURCE_LABELS[product.source.type]} ({product.source.ref}) · 갱신 {product.source.checkedAt}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
