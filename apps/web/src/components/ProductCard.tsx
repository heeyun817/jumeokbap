import Link from 'next/link';
import type { GoalId, ProductEndorsement, RankedProduct } from '@jumeokbap/core';
import { EndorsementBadge } from './EndorsementBadge';
import { ProductImage } from './ProductImage';
import { GOAL_METRIC, artFor, brandName, nutrientText } from '@/lib/view';

/** A product card for the home page grid. */
export function ProductCard({
  ranked,
  goal,
  index,
  endorsements,
}: {
  ranked: RankedProduct;
  goal: GoalId;
  index: number;
  endorsements?: ProductEndorsement[];
}) {
  const { product, result } = ranked;
  return (
    <Link className="product" href={`/product/${product.id}?goal=${goal}`}>
      <div className={`picture tint-${index % 4}`}>
        <ProductImage src={product.image} fallback={artFor(product)} />
      </div>
      <small>
        {brandName(product.stores[0]!)}
        {product.variant ? ` · ${product.variant}` : ''}
      </small>
      <h3>{product.name}</h3>
      <div className="card-foot">
        <span>{nutrientText(product, GOAL_METRIC[goal])}</span>
        <b>{result.scored ? `${result.score}점` : '산정 전'}</b>
      </div>
      <EndorsementBadge endorsements={endorsements} />
    </Link>
  );
}
