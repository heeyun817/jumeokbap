import type { BrandId, Product } from '@jumeokbap/core';
import { fetchComposeProducts } from './compose';
import { fetchEdiyaProducts } from './ediya';
import { fetchHollysProducts } from './hollys';
import { fetchMegaProducts } from './mega';
import { fetchPaikProducts } from './paik';
import { fetchStarbucksProducts } from './starbucks';
import { fetchSubwayProducts } from './subway';
import { fetchBhcProducts } from './bhc';
import { fetchBbqProducts } from './bbq';

/**
 * Brands whose own site lists the current menu with nutrition and photos. These replace
 * the public nutrition DB for the brand: the DB keeps old menus and misses new ones.
 */
export const SITE_SOURCES: Partial<Record<BrandId, () => Promise<Product[]>>> = {
  starbucks: fetchStarbucksProducts,
  ediya: fetchEdiyaProducts,
  mega: fetchMegaProducts,
  hollys: fetchHollysProducts,
  paik: fetchPaikProducts,
  compose: fetchComposeProducts,
  subway: fetchSubwayProducts,
  bhc: fetchBhcProducts,
  bbq: fetchBbqProducts,
};
