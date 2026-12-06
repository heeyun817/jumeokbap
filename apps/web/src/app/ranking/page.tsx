import type { Metadata } from 'next';
import Link from 'next/link';
import { formatNumber, getKind } from '@jumeokbap/core';
import { CompareTray } from '@/components/CompareTray';
import { GoalRail } from '@/components/GoalRail';
import { NoFit } from '@/components/NoFit';
import { ProductGrid } from '@/components/ProductGrid';
import { SiteHeader } from '@/components/SiteHeader';
import { browse } from '../_browse';
import { comparedProducts } from '@/lib/data';
import { criteriaName, scoringQuery, type SearchParams } from '@/lib/selection';
import { proteinNote, scopeLabel } from '@/lib/view';

export const metadata: Metadata = { title: '영양 랭킹' };

const PAGE = 50;

export default async function RankingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { selection: browsed, data, kind, sections, inScope, proteinOnly, query: browseQuery } = await browse(params);
  // One scoring category at a time: the one asked for, else the first the store's menu reaches.
  const section = sections.find((s) => browsed.categoryChosen && s.category === browsed.category) ?? sections[0];
  const selection = section ? { ...browsed, category: section.category } : browsed;
  const ranked = section?.ranked ?? [];
  const limit = Math.max(PAGE, Number(params.limit) || PAGE);
  const shown = ranked.slice(0, limit);
  const query = browseQuery();
  const kindName = kind ? getKind(kind).name : null;
  const scope = scopeLabel(selection);
  // Picking a product to compare keeps the list as long as it was.
  const keep: Record<string, string> = limit > PAGE ? { limit: String(limit) } : {};

  return (
    <>
      <SiteHeader current="ranking" query={query} />
      <div className="ranking-sheet">
        <div className="heading-line">
          <h1>{scope} {kindName ?? section?.category ?? ''} 랭킹</h1>
          <Link className="text-link" href={`/${query}`}>조건 바꾸기</Link>
        </div>
        <section>
          <GoalRail selection={selection} href={(change) => `/ranking${browseQuery(change)}`} />
          {sections.length > 1 && (
            <nav className="guide-tabs category-tabs" aria-label="식사, 간식, 음료">
              {sections.map((s) => (
                <Link key={s.category} href={`/ranking${browseQuery({ category: s.category })}`} scroll={false}
                  aria-current={s === section ? 'true' : undefined}>
                  {s.category} <small>{formatNumber(s.ranked.length)}</small>
                </Link>
              ))}
            </nav>
          )}
          {section && (
            <div className="toolbar">
              <span className="meta">{criteriaName(selection)} 점수순 / 상품 {formatNumber(ranked.length)}개</span>
            </div>
          )}
          {proteinOnly && section && (
            <p className="gate-note">
              {proteinNote(selection)}
              {section.excluded > 0 && ` ${section.category} 중 ${formatNumber(section.excluded)}개는 뺐어요.`}
            </p>
          )}

          {!section && (
            <NoFit subject={kindName ?? scope} criteria={criteriaName(selection)} inScope={inScope}
              allHref={kind ? `/ranking${browseQuery({}, { kind: '' })}` : undefined} />
          )}

          <ProductGrid visible={shown} ranking={ranked} selection={selection}
            compareHref={(compare) => `/ranking${browseQuery({ compare }, keep)}`} />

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
        clearHref={`/ranking${browseQuery({ compare: [] }, keep)}`} />
    </>
  );
}
