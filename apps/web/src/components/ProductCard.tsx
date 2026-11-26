import Link from 'next/link';
import type { GoalId, ProductEndorsement, RankedProduct } from '@jumeokbap/core';
import { EndorsementBadge } from './EndorsementBadge';
import { ProductImage } from './ProductImage';
import { GOAL_METRIC, brandName, nutrientText } from '@/lib/view';

/** A product card for the home page grid. */
export function ProductCard({
  ranked,
  goal,
  endorsements,
}: {
  ranked: RankedProduct;
  goal: GoalId;
  endorsements?: ProductEndorsement[];
}) {
  const { product, result } = ranked;
  return (
    <Link className="product" href={`/product/${product.id}?goal=${goal}`}>
      <div className="picture">
        <ProductImage src={product.image} /><span className="position">{ranked.rank}위</span>
      </div>
      <small className="identity">
        {brandName(product.stores[0]!)}
        {product.variant && <span>{product.variant}</span>}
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
