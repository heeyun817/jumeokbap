import { describe, expect, it } from 'vitest';
import {
  EndorsementSchema,
  EndorserSchema,
  checkEndorsements,
  groupEndorsements,
  type Endorsement,
  type Endorser,
} from './endorsement';

const recommender: Endorser = {
  id: 'recommender',
  name: '추천인',
  platform: 'instagram',
  url: 'https://www.instagram.com/example/',
  description: '다이어트 제품 큐레이션',
};
const pharmacist: Endorser = {
  id: 'test-pharmacist',
  name: '테스트 약사',
  platform: 'youtube',
  url: 'https://www.youtube.com/@example',
};

const rec = (overrides: Partial<Endorsement> = {}): Endorsement => ({
  productId: 'mfds-test-bigmac',
  endorserId: 'recommender',
  url: 'https://www.instagram.com/p/example1/',
  ...overrides,
});

describe('schemas', () => {
  it('accept valid entries', () => {
    expect(EndorserSchema.safeParse(recommender).success).toBe(true);
    expect(EndorsementSchema.safeParse(rec({ date: '2026-11-01', note: '편의점 간식 추천' })).success).toBe(true);
  });

  it('require a link to the original post', () => {
    expect(EndorsementSchema.safeParse({ productId: 'x', endorserId: 'recommender' }).success).toBe(false);
    expect(EndorsementSchema.safeParse(rec({ url: 'not a url' })).success).toBe(false);
  });

  it('reject unknown platforms and non-slug ids', () => {
    expect(EndorserSchema.safeParse({ ...recommender, platform: 'tiktok' }).success).toBe(false);
    expect(EndorserSchema.safeParse({ ...recommender, id: '추천인' }).success).toBe(false);
  });
});

describe('groupEndorsements', () => {
  it('groups by product, newest first, and skips unknown endorsers', () => {
    const grouped = groupEndorsements(
      [
        rec({ date: '2026-01-01' }),
        rec({ endorserId: 'test-pharmacist', url: 'https://youtu.be/abc', date: '2026-06-01' }),
        rec({ endorserId: 'nobody', url: 'https://example.com/x' }),
        rec({ productId: 'other', url: 'https://www.instagram.com/p/example2/' }),
      ],
      [recommender, pharmacist],
    );
    expect(grouped.get('mfds-test-bigmac')?.map((e) => e.endorser.name)).toEqual(['테스트 약사', '추천인']);
    expect(grouped.get('other')).toHaveLength(1);
  });
});

describe('checkEndorsements', () => {
  const products = [{ id: 'mfds-test-bigmac' }];

  it('passes clean data', () => {
    expect(checkEndorsements([rec()], [recommender], products)).toEqual([]);
  });

  it('reports unknown products and endorsers, and duplicates', () => {
    const codes = checkEndorsements(
      [rec(), rec(), rec({ productId: 'gone' }), rec({ endorserId: 'nobody', url: 'https://example.com/y' })],
      [recommender, recommender],
      products,
    ).map((i) => i.code);
    expect(codes).toEqual(
      expect.arrayContaining(['duplicate-endorser-id', 'duplicate-endorsement', 'unknown-product', 'unknown-endorser']),
    );
  });
});
