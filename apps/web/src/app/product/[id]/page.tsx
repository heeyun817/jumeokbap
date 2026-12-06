import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DAILY_VALUES, METRICS, describeProduct, formatNumber, getBrand, getKind, qualifies, scoreProduct, servingText, type BrandId } from '@jumeokbap/core';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { ProductImage } from '@/components/ProductImage';
import { SiteHeader } from '@/components/SiteHeader';
import { catalog, comparedProducts } from '@/lib/data';
import {
  COMPARE_MAX,
  criteriaName,
  criteriaOf,
  parseSelection,
  scoringQuery,
  toQuery,
  toggleCompare,
  type SearchParams,
} from '@/lib/selection';
import { NUTRIENT_ROWS, PROTEIN_SOURCE_TEXT, SOURCE_LABELS, basis, bestReason, brandName, conversionNote, worstReason } from '@/lib/view';

/** 식약처 권고: 성인 하루 카페인 최대 섭취량. */
const CAFFEINE_DAILY_MAX = 400;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = (await catalog()).byId.get((await params).id);
  return { title: product ? product.name : '상품 없음' };
}


export default async function ProductPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await catalog();
  const product = data.byId.get(id);
  if (!product) notFound();

  const selection = parseSelection(query);
  const goalName = criteriaName(selection);
  const criteria = criteriaOf(selection);
  const result = scoreProduct(product, criteria);
  // A muscle-gain score for black coffee would only mislead: say why it is not ranked instead.
  const ranked = qualifies(product, criteria);
  const { protein, kcal } = product.nutrition;
  const density = protein !== null && kcal !== null ? Math.round(METRICS.proteinDensity.value(product.nutrition) * 10) / 10 : null;
  const notes = describeProduct(product);
  const brand = getBrand(product.stores[0] as BrandId);
  const missing = NUTRIENT_ROWS.filter((r) => product.nutrition[r.key] === null).map((r) => r.label);
  const kind = data.kinds.get(product.id)!;
  const menu = getKind(kind).name;
  const backQuery = toQuery({ ...selection, store: brand.storeType, brand: brand.id as BrandId, category: product.category, categoryChosen: true }, {}, { kind });
  const here = (change: Parameters<typeof scoringQuery>[1]) => `/product/${product.id}${scoringQuery(selection, change)}`;
  const inCompare = selection.compare.includes(product.id);
  const compareFull = !inCompare && selection.compare.length >= COMPARE_MAX;

  return (
    <>
      <SiteHeader current="product" query={scoringQuery(selection)} />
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
            {compareFull ? (
              <p className="compare-full">비교함이 가득 찼어요. {COMPARE_MAX}개까지 담을 수 있어요.</p>
            ) : (
              <Link className="compare-button" href={here({ compare: toggleCompare(selection.compare, product.id) })} scroll={false}
                data-on={inCompare || undefined}>
                {inCompare ? '비교에서 빼기' : '비교에 담기'}
              </Link>
            )}
          </div>
          <div className="band-stage" data-brand={brand.id} aria-hidden="true">
            <ProductImage src={product.image} />
          </div>
        </div>

        <div>
          <section className="scorebox">
            <GoalRail selection={selection} href={here} />
            <div className="between">
              <h2>{goalName} 점수</h2>
              <div>
                {!ranked ? (
                  <strong>순위 제외</strong>
                ) : result.scored ? (
                  <>
                    <strong className="score">{result.score}</strong> / 100
                  </>
                ) : (
                  <strong>점수 산정 전</strong>
                )}
              </div>
            </div>
            {!ranked ? (
              <>
                <p>
                  {protein === null || density === null
                    ? `${protein === null ? '단백질' : '열량'} 정보가 없어서 ${goalName} 순위에 넣지 않아요.`
                    : `단백질이 ${formatNumber(protein)}g, 100kcal당 ${formatNumber(density)}g이라 ${goalName} 순위에 넣지 않아요.`}
                </p>
                <p className="meta">{PROTEIN_SOURCE_TEXT}인 메뉴만 순위에 올려요.</p>
              </>
            ) : result.scored ? (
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
            <Link className="guide-link" href={`/scoring${scoringQuery(selection, {}, { category: product.category })}`}>
              {selection.weights ? '내 기준 보기' : '목적별 점수 기준'}
            </Link>
          </section>

          <section className="nutrition-label">
            <div className="between">
              <h2>영양정보</h2>
              <small>{basis(servingText(product.serving))}</small>
            </div>
            <table aria-label={`${basis(product.serving.label)} 영양성분`}>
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


          <section>
            <h2>자료 기준</h2>
            <p>{conversionNote(product)}</p>
            <p className="meta">
              {SOURCE_LABELS[product.source.type]} ({product.source.ref})<br />갱신일 {product.source.checkedAt}
            </p>
          </section>
        </div>
      </div>
      <CompareTray products={comparedProducts(selection, data)} compareHref={`/compare${scoringQuery(selection)}`} clearHref={here({ compare: [] })} />
    </>
  );
}
