import type { BrandId } from '@jumeokbap/core';
import { fetchComposePhotos } from './compose';
import { fetchEdiyaPhotos } from './ediya';
import { fetchHollysPhotos } from './hollys';
import { fetchLotteriaPhotos } from './lotteria';
import type { PhotoEntry } from './match';
import { fetchMcdonaldsPhotos } from './mcdonalds';
import { fetchMegaPhotos } from './mega';
import { fetchPaikPhotos } from './paik';
import { fetchStarbucksPhotos } from './starbucks';

/** Product photo sources on each brand's own site. Brands without one show "사진 준비 중". */
export const PHOTO_SOURCES: Partial<Record<BrandId, () => Promise<PhotoEntry[]>>> = {
  starbucks: fetchStarbucksPhotos,
  paik: fetchPaikPhotos,
  ediya: fetchEdiyaPhotos,
  hollys: fetchHollysPhotos,
  lotteria: fetchLotteriaPhotos,
  mega: fetchMegaPhotos,
  mcdonalds: fetchMcdonaldsPhotos,
  compose: fetchComposePhotos,
};
