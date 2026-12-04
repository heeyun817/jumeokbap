import Link from 'next/link';
import { servingText, type NutrientKey, type RankedProduct } from '@jumeokbap/core';
import { ProductImage } from './ProductImage';
import { brandName, nutrientText } from '@/lib/view';

type Props = {
  ranked: RankedProduct;
  /** The product page, with the goal and comparison carried along. */
  href: string;
  /** The nutrient shown at the foot of the card. */
  nutrient: NutrientKey;
  tied: boolean;
  /** False inside a tie group whose heading already shows the rank. */
  showRank: boolean;
  /** The link that puts the product in the comparison or takes it out. Absent when the comparison is full. */
  compare?: { href: string; on: boolean };
};

export function ProductCard({ ranked, href, nutrient, tied, showRank, compare }: Props) {
  const { rank, product, result } = ranked;
  const position = rank === null ? '점수 산정 전' : `${tied ? '공동 ' : ''}${rank}위`;
  return (
    <div className="product-cell">
      <Link className="product" href={href}>
        <div className="picture" data-brand={product.stores[0]}><ProductImage src={product.image} fallbackBrand={product.stores[0]} /></div>
        <div className="promo-tags">
          {showRank && rank !== null ? <span className="position">{position}</span> : <span className="sr-only">{position}</span>}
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
            <span>{nutrientText(product, nutrient)}</span>
            {result.scored ? <b>{result.score}<span className="unit">점</span></b> : <span>산정 전</span>}
          </div>
        </div>
      </Link>
      {compare && (
        <Link className="compare-toggle" href={compare.href} scroll={false} data-on={compare.on || undefined}
          aria-label={`${product.name} ${compare.on ? '비교에서 빼기' : '비교에 담기'}`}>
          비교
        </Link>
      )}
    </div>
  );
}
