// Validates the hand-edited files in data/ so a bad edit fails the test run.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EndorsementFileSchema, EndorserFileSchema, checkEndorsements } from './endorsement';

const dataFile = (name: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../../data/${name}`, import.meta.url)), 'utf8'));

describe('data/', () => {
  const endorsers = EndorserFileSchema.parse(dataFile('endorsers.json'));
  const endorsements = EndorsementFileSchema.parse(dataFile('endorsements.json'));

  it('has valid endorsers and endorsements', () => {
    // Products are not collected yet, so only check endorser references for now.
    const issues = checkEndorsements(endorsements, endorsers, endorsements.map((e) => ({ id: e.productId })));
    expect(issues).toEqual([]);
  });
});
