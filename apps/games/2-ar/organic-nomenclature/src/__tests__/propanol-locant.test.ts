import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Year-2 audit, 2026-11-15: Stig 3 asked for the formula of "PRÓPANÓL" with CH₃CH₂CH₂OH as the
 * answer, though the name fits the alcohol with its OH on carbon 2 too. The book writes the
 * locant (kafli 20), and so does Stig 2 for double bonds and branches. Since 2026-12-23 the
 * number stands before the ending, `própan-1-ól` (Siggi's ruling: IUPAC's numbering, as the
 * class's booklet writes it).
 */
const src = readFileSync(resolve(__dirname, '../components/Level3.tsx'), 'utf8');
const hub = readFileSync(
  resolve(__dirname, '../../../../../landing/src/pages/GamesHub.tsx'),
  'utf8'
);

describe('Lífræn nafnagift names the alcohol with its locant', () => {
  it('never says própanól without a number', () => {
    expect(src).not.toMatch(/própanól/i);
    expect(src).toContain('Hvaða formúlu hefur própan-1-ól?');
  });

  it('offers the alcohol on carbon 2 as the distractor the locant rules out', () => {
    expect(src).toContain('própan-2-ól');
    expect(src).toContain("'CH₃CH(OH)CH₃'");
  });

  // The game says `virknihópur` everywhere; the hub card said `virka hópa` until 2026-12-26.
  it('has no other word for functional groups on the hub card', () => {
    expect(hub).not.toMatch(/virk(ir|a|um|ra) hóp/i);
  });
});
