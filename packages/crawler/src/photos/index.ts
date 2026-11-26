import type { BrandId } from '@jumeokbap/core';
import type { PhotoEntry } from './match';
import { fetchPaikPhotos } from './paik';
import { fetchStarbucksPhotos } from './starbucks';

/** Product photo sources on each brand's own site. Brands without one show "사진 준비 중". */
export const PHOTO_SOURCES: Partial<Record<BrandId, () => Promise<PhotoEntry[]>>> = {
  starbucks: fetchStarbucksPhotos,
  paik: fetchPaikPhotos,
};
