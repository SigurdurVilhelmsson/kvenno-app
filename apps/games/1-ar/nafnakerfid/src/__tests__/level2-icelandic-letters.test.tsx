// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { check, next, result, setup, t, toNameStep, typeName, verdictText } from './play';
import { challenges } from '../components/Level2';

/**
 * Decision 36 (c). The grader folds the Icelandic letters away before comparing
 * (ó to o, ð to d, æ to ae), so `Kaliumbromid` is the right name typed without
 * them. It was accepted with a plain "Rétt!", which taught the flattened form:
 * a phone keyboard types every Icelandic letter, and nothing told the student
 * theirs were missing. It is still accepted, and the reply says how the name
 * is spelled.
 */

// One compound, so the count on the result screen is this answer's.
vi.mock('../data/challenges', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/challenges')>();
  return { ...actual, challenges: actual.challenges.slice(0, 1) };
});

const { Level2 } = await import('../components/Level2');

setup();

const SPELLING = 'Skrifaðu það samt með íslensku stöfunum: Kalíumbrómíð.';

/** Answer KBr with `typed`: the verdict, and whether it counted. */
function answer(typed: string) {
  render(<Level2 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
  toNameStep();
  typeName(typed);
  check();
  const text = verdictText();
  const right = text.includes('Rétt!');
  const spelled = text.includes(SPELLING);
  // A wrong first try leaves `Reyna aftur` and `Næsta`; `Næsta` ends the run.
  next();
  return { right, spelled, counted: result() === '1 af 1 rétt' };
}

describe('Stig 2 on a name typed without Icelandic letters', () => {
  it('starts on KBr', () => {
    expect(challenges[0].correctName).toBe('Kalíumbrómíð');
  });

  it('accepts it, and shows how it is spelled', () => {
    expect(answer('Kaliumbromid')).toEqual({ right: true, spelled: true, counted: true });
  });

  it('does so for a name missing only one of its letters', () => {
    expect(answer('Kalíumbrómid')).toEqual({ right: true, spelled: true, counted: true });
  });

  it('says nothing of spelling when the letters are all there', () => {
    expect(answer('Kalíumbrómíð')).toEqual({ right: true, spelled: false, counted: true });
  });

  it('nor whatever the case and spacing', () => {
    expect(answer(' kalíum brómíð ')).toEqual({ right: true, spelled: false, counted: true });
  });

  it('still marks a wrong name wrong', () => {
    expect(answer('Kaliumklorid')).toEqual({ right: false, spelled: false, counted: false });
  });
});
