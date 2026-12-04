import Link from 'next/link';
import type { Product } from '@jumeokbap/core';
import { ProductImage } from './ProductImage';
import { COMPARE_MAX } from '@/lib/selection';

/** The bar at the bottom of the screen while products are picked for comparison. */
export function CompareTray({ products, compareHref, clearHref }: {
  products: readonly Product[];
  compareHref: string;
  /** This page with the comparison emptied. */
  clearHref: string;
}) {
  if (products.length === 0) return null;
  const slots = Array.from({ length: COMPARE_MAX }, (_, i) => products[i]);
  return (
    <aside className="compare-tray" aria-label="비교함">
      <ol className="compare-slots">
        {slots.map((product, i) =>
          product ? (
            <li key={product.id} className="picture" data-brand={product.stores[0]}>
              <ProductImage src={product.image} fallbackBrand={product.stores[0]} />
              <span className="sr-only">{product.name}</span>
            </li>
          ) : (
            <li key={`empty-${i}`} aria-hidden="true" />
          ),
        )}
      </ol>
      <p className="compare-count"><strong>{products.length}개</strong> 담음</p>
      <Link className="compare-clear" href={clearHref} scroll={false}>비우기</Link>
      <Link className="primary" href={compareHref}>비교하기</Link>
    </aside>
  );
}
