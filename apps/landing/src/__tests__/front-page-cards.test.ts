import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { lighter } from '@kvenno/shared/components';

import { DROG_BIRT } from '../../../islenskubraut/src/birting';
import { categories } from '../../../islenskubraut/src/data';
import { ARASAAC_CREDIT as CREDIT, myndir } from '../../../islenskubraut/src/data/myndir';
import { ARASAAC_CREDIT, ISLENSKUBRAUT_CARDS } from '../config/islenskubraut';

/**
 * The front page shows Íslenskubraut's cards, and Íslenskubraut is another app. Nothing in the
 * build ties the two together, so a card that is added, renamed or given another picture there
 * would leave the front page behind.
 */
const PICTURES = resolve(__dirname, '../../../islenskubraut/public/myndir');

describe('the Íslenskubraut cards on the front page', () => {
  it('are the cards on its own front page, in the same order', () => {
    // A draft is on that page only while the drafts are live.
    const shown = categories.filter((c) => !c.draft || DROG_BIRT);
    expect(ISLENSKUBRAUT_CARDS.map(({ id, name }) => ({ id, name }))).toEqual(
      shown.map(({ id, name }) => ({ id, name }))
    );
  });

  it.each(ISLENSKUBRAUT_CARDS)('$name has an approved picture of its own', ({ id, picture }) => {
    expect(Object.values(myndir[id]).map(String)).toContain(picture);
    expect(existsSync(resolve(PICTURES, `${picture}.png`))).toBe(true);
  });

  it.each(ISLENSKUBRAUT_CARDS)('$name stands on the colour of its card', ({ id, ground }) => {
    const { color } = categories.find((c) => c.id === id)!;
    expect(ground).toBe(lighter(color, 0.86));
  });

  it('credit ARASAAC in the words Íslenskubraut uses', () => {
    expect(ARASAAC_CREDIT).toBe(CREDIT);
  });
});
