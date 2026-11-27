import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DAILY_VALUES, GOALS, describeProduct, formatNumber, getBrand, scoreProduct, servingText, type BrandId, type GoalId } from '@jumeokbap/core';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { productMenu } from '../../_browse';
import { catalog } from '@/lib/data';
import type { SearchParams } from '@/lib/selection';
import { NUTRIENT_ROWS, SOURCE_LABELS, bestReason, brandName, conversionNote, worstReason } from '@/lib/view';

/** 식약처 권고: 성인 하루 카페인 최대 섭취량. */
const CAFFEINE_DAILY_MAX = 400;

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
  const menu = productMenu(product, brand.storeType);
  const backQuery = `?brand=${brand.id}&category=${product.category}&menu=${encodeURIComponent(menu)}&goal=${goal}`;

  return (
    <>
      <SiteHeader current="product" query={`?goal=${goal}`} />
      <Link className="nav" href={`/ranking${backQuery}`}>
        {brand.name} {menu} 랭킹
      </Link>

      <div className="product-layout">
        <div className="band">
          <div className="band-copy">
            <small>
              {brandName(brand.id)} / {menu}
              {product.maker ? ` / ${product.maker}` : ''}
            </small>
            <h1>{product.name}</h1>
            <p>
              {[product.variant, servingText(product.serving)].filter(Boolean).join('  ')}
              {product.price ? `  참고가 ${formatNumber(product.price)}원` : ''}
            </p>
          </div>
          <div className="band-stage" data-brand={brand.id} aria-hidden="true">
            <ProductImage src={product.image} />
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
                  <table aria-label="항목별 점수">
                    <thead><tr><th>항목</th><th>영양값</th><th>점수 / 배점</th></tr></thead>
                    <tbody>{result.components.map(c => (
                      <tr key={c.metric}><th scope="row">{c.name}</th><td>{formatNumber(c.value)}{c.unit}</td><td>{c.points} / {c.maxPoints}</td></tr>
                    ))}</tbody>
                  </table>
                </details>
              </>
            ) : (
              <p>점수에 필요한 성분({result.missing.map((k) => NUTRIENT_ROWS.find((r) => r.key === k)?.label).join(', ')})이 원자료에 없어요.</p>
            )}
            <Link className="guide-link" href={`/scoring?goal=${goal}&category=${product.category}`}>
              목적별 점수 기준
            </Link>
          </section>

          <section className="nutrition-label">
            <div className="between">
              <h2>영양정보</h2>
              <small>{servingText(product.serving)} 기준</small>
            </div>
            <table aria-label={`${product.serving.label} 기준 영양성분`}>
              <thead><tr><th scope="col">성분</th><th scope="col">함량</th><th scope="col">1일 기준치 대비</th></tr></thead>
              <tbody>
                {NUTRIENT_ROWS.map(({ key, label, unit }) => {
                  const value = product.nutrition[key];
                  const daily = key === 'transFat' || key === 'kcal' ? undefined : DAILY_VALUES[key];
                  return (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      {value === null ? <td className="missing">정보 없음</td> : <td>{`${formatNumber(value)} ${unit}`}</td>}
                      <td>{value !== null && daily ? `${Math.round(value / daily * 100)}%` : '—'}</td>
                    </tr>
                  );
                })}
                {product.caffeine !== undefined && (
                  <tr>
                    <th scope="row">카페인</th>
                    <td>{`${formatNumber(product.caffeine)} mg`}</td>
                    <td>{`${Math.round((product.caffeine / CAFFEINE_DAILY_MAX) * 100)}%`}</td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="meta">1일 영양성분 기준치는 2,000kcal 기준이며 개인에 따라 다를 수 있습니다.</p>
            {product.caffeine !== undefined && <p className="meta">카페인은 성인 하루 최대 섭취 권고량 400mg 대비 비율이에요.</p>}
            {missing.length > 0 && <p className="meta">{missing.join(', ')}은(는) 원자료에서 제공하지 않아요.</p>}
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

          {endorsements.length > 0 && (
            <section>
              <h2>추천 기록</h2>
              {endorsements.map(({ endorser, url, date, note }) => (
                <article key={`${endorser.id}-${url}`} className="record">
                  <div>
                    <a target="_blank" rel="noopener noreferrer" href={endorser.url}>
                      {endorser.name}
                    </a>{' '}
                    <small>
                      {PLATFORM_LABELS[endorser.platform]}
                      {date ? `  ${date}` : ''}
                    </small>
                    {endorser.description && <small className="bio">{endorser.description}</small>}
                    {note && <p>{note}</p>}
                    <a className="source-link" target="_blank" rel="noopener noreferrer" href={url}>
                      원본 보기 (새 탭)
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
              {SOURCE_LABELS[product.source.type]} ({product.source.ref})<br />갱신일 {product.source.checkedAt}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
