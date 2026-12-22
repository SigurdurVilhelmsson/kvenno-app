// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { check, next, result, setup, t, toNameStep, typeName, verdictText } from './play';
import { challenges } from '../components/Level2';

/**
 * Step 2 builds N₂O₄ as `dí + nitur + tetra + oxíð`, and the textbook's naming
 * section (ch02/m68698) says a student may keep the prefix's last vowel before
 * a vowel or drop it — "geta nemendur valið að fylgja hvorri aðferðinni sem
 * er". The grader once accepted only the elided `Díniturtetroxíð`, so a student
 * who followed the steps exactly and typed `Díniturtetraoxíð` was marked wrong.
 * Since 2026-11-15 the game prints the book's kept-vowel form and still accepts
 * the elided one.
 */

// N₂O₄ alone, so the count on the result screen is this answer's.
vi.mock('../data/challenges', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/challenges')>();
  return { ...actual, challenges: actual.challenges.filter((c) => c.formula === 'N₂O₄') };
});

const { Level2 } = await import('../components/Level2');
const { nameSlip } = await import('../utils/nameSlips');

setup();

/** Answer N₂O₄ with `typed`: the verdict, and whether it counted. */
function answer(typed: string) {
  render(<Level2 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
  toNameStep();
  typeName(typed);
  check();
  const text = verdictText();
  next();
  return { right: text.includes('Rétt!'), counted: result() === '1 af 1 rétt', text };
}

describe('Stig 2 on N₂O₄', () => {
  it('is in the level', () => {
    expect(challenges).toHaveLength(1);
    expect(challenges[0].correctName).toBe('Díniturtetraoxíð');
  });

  it('accepts the name the steps build, with the prefix vowel kept', () => {
    expect(answer('Díniturtetraoxíð')).toMatchObject({ right: true, counted: true });
  });

  it('still accepts the elided name', () => {
    expect(answer('Díniturtetroxíð')).toMatchObject({ right: true, counted: true });
  });

  it('still rejects a name with the wrong prefix, and says which part to look at', () => {
    const second = answer('Díniturpentaoxíð');
    expect(second).toMatchObject({ right: false, counted: false });
    expect(second.text).toContain(nameSlip(challenges[0], 'Díniturpentaoxíð'));
    expect(second.text).not.toContain('tetra');
  });

  it('rejects a name missing its first prefix', () => {
    expect(answer('Niturtetraoxíð')).toMatchObject({ right: false, counted: false });
  });

  // A dropped vowel is not a slip: the second prefix is right either way, so a
  // name wrong somewhere else is not told to look at it.
  it('does not blame the second prefix for a dropped vowel', () => {
    expect(nameSlip(challenges[0], 'Díniturtetroxíði')).toBe('Seinna frumefnið fær endinguna -íð.');
    expect(nameSlip(challenges[0], 'Díniturtetraoxíði')).toBe(
      'Seinna frumefnið fær endinguna -íð.'
    );
  });
});
