import type { RankedProduct } from '@jumeokbap/core';
import { ProductCard } from './ProductCard';
import { COMPARE_MAX, criteriaOf, scoringQuery, toggleCompare, type Selection } from '@/lib/selection';
import { listedNutrient } from '@/lib/view';

type Props = {
  visible: readonly RankedProduct[];
  ranking: readonly RankedProduct[];
  selection: Selection;
  /** This page with the comparison changed to `compare`. */
  compareHref: (compare: string[]) => string;
  /** "shelf": one row of top picks (scrolls sideways on small screens), ties marked on each card. */
  layout?: 'grid' | 'shelf';
};

type Group = { tiedRank: number | null; items: RankedProduct[] };

/**
 * A tie this big gets its own heading ("공동 1위 22개") instead of the same label on every card.
 * Smaller ties stay in the running grid, so one rank does not leave a mostly empty row.
 */
const HEADED_TIE = 5;

export function ProductGrid({ visible, ranking, selection, compareHref, layout = 'grid' }: Props) {
  const headedTie = layout === 'shelf' ? Infinity : HEADED_TIE;
  const counts = new Map<number, number>();
  for (const { rank } of ranking) {
    if (rank !== null) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  }
  const nutrient = listedNutrient(criteriaOf(selection));
  const productQuery = scoringQuery(selection);
  const full = selection.compare.length >= COMPARE_MAX;
  const compareOf = (id: string) => {
    const on = selection.compare.includes(id);
    return on || !full ? { on, href: compareHref(toggleCompare(selection.compare, id)) } : undefined;
  };

  // Keep everything else in one grid; a big tie starts and ends its own full-width section.
  const groups: Group[] = [];
  for (const item of visible) {
    const tiedRank = item.rank !== null && (counts.get(item.rank) ?? 0) >= headedTie ? item.rank : null;
    const previous = groups.at(-1);
    if (previous && previous.tiedRank === tiedRank) previous.items.push(item);
    else groups.push({ tiedRank, items: [item] });
  }

  return (
    <div className="product-list">
      {groups.map(({ tiedRank, items }) => (
        <div key={items[0]!.product.id} className="rank-group">
          {tiedRank !== null && (
            <h3 className="tie-title">
              공동 {tiedRank}위 <small>{counts.get(tiedRank)}개</small>
            </h3>
          )}
          <div className={layout === 'shelf' ? 'product-grid shelf' : 'product-grid'}>
            {items.map(item => (
              <ProductCard key={item.product.id} ranked={item} href={`/product/${item.product.id}${productQuery}`} nutrient={nutrient}
                tied={item.rank !== null && (counts.get(item.rank) ?? 0) > 1} showRank={tiedRank === null}
                compare={compareOf(item.product.id)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
