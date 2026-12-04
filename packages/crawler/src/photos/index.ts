import type { BrandId } from '@jumeokbap/core';
import { fetchDominosPhotos } from './dominos';
import { fetchLotteriaPhotos } from './lotteria';
import type { PhotoEntry } from './match';
import { fetchMcdonaldsPhotos } from './mcdonalds';
import { fetchDunkinPhotos } from './dunkin';
import { fetchKyochonPhotos } from './kyochon';
import { fetchGoobnePhotos } from './goobne';
import { fetchParisPhotos } from './parisbaguette';
import { fetchPizzaschoolPhotos } from './pizzaschool';

/**
 * Photos from brand sites that show the menu but not its nutrition, matched by name to
 * products from the public DB. Brands whose site has nutrition too are in sites/ instead.
 */
export const PHOTO_SOURCES: Partial<Record<BrandId, () => Promise<PhotoEntry[]>>> = {
  lotteria: fetchLotteriaPhotos,
  mcdonalds: fetchMcdonaldsPhotos,
  dominos: fetchDominosPhotos,
  pizzaschool: fetchPizzaschoolPhotos,
  kyochon: fetchKyochonPhotos,
  goobne: fetchGoobnePhotos,
  parisbaguette: fetchParisPhotos,
  dunkin: fetchDunkinPhotos,
};
