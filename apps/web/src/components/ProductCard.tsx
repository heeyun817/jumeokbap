import Link from 'next/link';
import { servingText, type GoalId, type ProductEndorsement, type RankedProduct } from '@jumeokbap/core';
import { EndorsementBadge } from './EndorsementBadge';
import { ProductImage } from './ProductImage';
import { GOAL_METRIC, brandName, nutrientText } from '@/lib/view';

type Props = {
  ranked: RankedProduct;
  goal: GoalId;
  tied: boolean;
  /** False inside a tie group whose heading already shows the rank. */
  showRank: boolean;
  endorsements?: ProductEndorsement[];
};

export function ProductCard({ ranked, goal, tied, showRank, endorsements }: Props) {
  const { rank, product, result } = ranked;
  const position = rank === null ? '점수 산정 전' : `${tied ? '공동 ' : ''}${rank}위`;
  return (
    <Link className="product" href={`/product/${product.id}?goal=${goal}`}>
      <div className="picture" data-brand={product.stores[0]}><ProductImage src={product.image} fallbackBrand={product.stores[0]} /></div>
      <div className="promo-tags">
        {showRank && rank !== null ? <span className="position">{position}</span> : <span className="sr-only">{position}</span>}
        <EndorsementBadge endorsements={endorsements} />
      </div>
      <div className="product-copy">
        <div className="identity">
          <span>{brandName(product.stores[0]!)}</span>
        </div>
        <h3>{product.name}</h3>
        <small className="pack-size">
          {product.variant && <span>{product.variant} </span>}
          {servingText(product.serving)}
        </small>
        {product.category === '음료' && product.caffeine !== undefined && (
          <small className="caffeine">카페인 {product.caffeine === 0 ? '없음' : `${Math.round(product.caffeine)}mg`}</small>
        )}
        <div className="card-foot">
          <span>{nutrientText(product, GOAL_METRIC[goal])}</span>
          {result.scored ? <b>{result.score}<span className="unit">점</span></b> : <span>산정 전</span>}
        </div>
      </div>
    </Link>
  );
}
