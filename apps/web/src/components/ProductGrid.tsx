import type { GoalId, ProductEndorsement, RankedProduct } from '@jumeokbap/core';
import { ProductCard } from './ProductCard';

type Props = {
  visible: readonly RankedProduct[];
  ranking: readonly RankedProduct[];
  goal: GoalId;
  endorsements: ReadonlyMap<string, ProductEndorsement[]>;
};

type Group = { tiedRank: number | null; items: RankedProduct[] };

export function ProductGrid({ visible, ranking, goal, endorsements }: Props) {
  const counts = new Map<number, number>();
  for (const { rank } of ranking) {
    if (rank !== null) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  }

  // Keep untied neighbours in one grid; a tie starts and ends its own full-width section.
  const groups: Group[] = [];
  for (const item of visible) {
    const tiedRank = item.rank !== null && (counts.get(item.rank) ?? 0) > 1 ? item.rank : null;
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
              <ProductCard key={item.product.id} ranked={item} goal={goal} tied={tiedRank !== null}
                endorsements={endorsements.get(item.product.id)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
