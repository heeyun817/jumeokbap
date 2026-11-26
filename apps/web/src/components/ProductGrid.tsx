import type { GoalId, ProductEndorsement, RankedProduct } from '@jumeokbap/core';
import { ProductCard } from './ProductCard';

type Props = {
  visible: readonly RankedProduct[];
  ranking: readonly RankedProduct[];
  goal: GoalId;
  endorsements: ReadonlyMap<string, ProductEndorsement[]>;
};

type Group = { tiedRank: number | null; items: RankedProduct[] };

/**
 * A tie this big gets its own heading ("공동 1위 22개") instead of the same label on every card.
 * Smaller ties stay in the running grid, so one rank does not leave a mostly empty row.
 */
const HEADED_TIE = 5;

export function ProductGrid({ visible, ranking, goal, endorsements }: Props) {
  const counts = new Map<number, number>();
  for (const { rank } of ranking) {
    if (rank !== null) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  }

  // Keep everything else in one grid; a big tie starts and ends its own full-width section.
  const groups: Group[] = [];
  for (const item of visible) {
    const tiedRank = item.rank !== null && (counts.get(item.rank) ?? 0) >= HEADED_TIE ? item.rank : null;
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
          <div className="product-grid">
            {items.map(item => (
              <ProductCard key={item.product.id} ranked={item} goal={goal}
                tied={item.rank !== null && (counts.get(item.rank) ?? 0) > 1} showRank={tiedRank === null}
                endorsements={endorsements.get(item.product.id)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
