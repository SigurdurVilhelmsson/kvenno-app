// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { indicators } from '../data/indicators';
import { LEVEL2_PUZZLES, printedEquivalencePH } from '../data/level2-puzzles';
import { getTitrationById } from '../data/titrations';
import {
  chooseIndicator,
  indicatorCard,
  indicatorName,
  openLevel2,
  press,
  stubBrowser,
  titrate,
  verdict,
  wrongIndicator,
} from './play';

/**
 * Each indicator card used to say which titration it suits ("Hentar best við
 * títrun veikrar sýru með sterkum basa"), in the very list a student chooses
 * from — half of part 2's question answered on the card. Mobile-pass decision
 * 114 (c), 2026-10-23: the description is shown after the result, beside the
 * verdict on the chosen indicator, and not while choosing.
 *
 * Since 2026-12-22 a wrong first try may be tried again, so "after the
 * result" is once the answer is out: after a right titration or a second
 * wrong one, in the region under the bench. A first wrong verdict shows no
 * description, which would tell which litvísir to take on the second try.
 *
 * Shown beside a verdict, it must not contradict it. Two did: methyl orange
 * claimed to suit a strong acid, which no puzzle accepts it for, and
 * phenolphthalein every weak acid, which HF's puzzle (pH 8,0) does not accept
 * it for. Both now state the bound their range sets.
 */

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const shown = (text: string) => (document.body.textContent ?? '').includes(text);
const puzzle = LEVEL2_PUZZLES[0];

describe('Part 2 indicator cards', () => {
  it('say which is chosen, and name their colours, to a screen reader', () => {
    openLevel2();
    const card = indicatorCard('phenolphthalein');
    expect(card.getAttribute('aria-pressed')).toBe('false');
    expect(card.textContent).toContain('undir 8,3: litlaus');
    expect(card.textContent).toContain('yfir 10,0: bleik');
    fireEvent.click(card);
    expect(indicatorCard('phenolphthalein').getAttribute('aria-pressed')).toBe('true');
  });

  it('change the choice on a second card, and one at most is chosen', () => {
    openLevel2();
    fireEvent.click(indicatorCard('phenolphthalein'));
    fireEvent.click(indicatorCard('methyl-red'));
    const pressed = indicators.filter(
      (i) => indicatorCard(i.id).getAttribute('aria-pressed') === 'true'
    );
    expect(pressed.map((i) => i.id)).toEqual(['methyl-red']);
  });

  it('name the litvísir in the task once it is in the flask, and not before', () => {
    openLevel2();
    const id = puzzle.acceptableIndicators[0];
    fireEvent.click(indicatorCard(id));
    expect(shown(`Litvísir: ${indicatorName(id)}`)).toBe(false);
    press('Setja litvísinn í flöskuna');
    expect(shown(`Litvísir: ${indicatorName(id)}`)).toBe(true);
  });
});

describe('Part 2 indicator descriptions', () => {
  it('are hidden while choosing and titrating, and shown for the chosen one with a right answer', () => {
    openLevel2();
    const id = puzzle.acceptableIndicators[0];

    expect(indicatorCard(id)).toBeTruthy();
    for (const { id: other, description } of indicators) {
      expect(shown(description), other).toBe(false);
    }

    chooseIndicator(id);
    for (const { id: other, description } of indicators) {
      expect(shown(description), other).toBe(false);
    }
    titrate(puzzle);
    expect(verdict()).toBe(true);

    for (const { id: other, description } of indicators) {
      expect(shown(description), other).toBe(other === id);
    }
  });

  it('are not shown with a first wrong verdict, and are with the second', () => {
    openLevel2();
    const id = wrongIndicator(puzzle);
    chooseIndicator(id);
    titrate(puzzle);
    expect(verdict()).toBe(false);
    for (const { id: other, description } of indicators) {
      expect(shown(description), other).toBe(false);
    }

    press('Reyna aftur');
    chooseIndicator(id);
    titrate(puzzle);
    expect(verdict()).toBe(false);
    for (const { id: other, description } of indicators) {
      expect(shown(description), other).toBe(other === id);
    }
  });
});

const KIND: Record<string, string> = {
  'strong-strong': 'sterkrar sýru með sterkum basa',
  'weak-strong': 'veikrar sýru með sterkum basa',
  'strong-weak': 'veiks basa með sterkri sýru',
};

describe('the descriptions agree with the grader', () => {
  it('names a kind of titration in every description', () => {
    for (const { id, description } of indicators) {
      expect(
        Object.values(KIND).some((kind) => description.includes(kind)),
        id
      ).toBe(true);
    }
  });

  it.each(LEVEL2_PUZZLES.map((p) => [p.id, p] as const))(
    'puzzle %i: an indicator that claims its kind is accepted, within any bound it states',
    (_id, puzzle) => {
      const kind = KIND[getTitrationById(puzzle.titrationId)!.type];
      const pH = printedEquivalencePH(puzzle.titrationId);
      for (const { id, description } of indicators) {
        if (!description.includes(kind)) continue;
        const bound = description.match(
          /ef pH í jafngildispunktinum er (\d+,\d+) eða (hærra|lægra)/
        );
        const within = !bound
          ? true
          : bound[2] === 'hærra'
            ? pH >= parseStudentNumber(bound[1])
            : pH <= parseStudentNumber(bound[1]);
        expect(
          puzzle.acceptableIndicators.includes(id),
          `${id} at pH ${pH}: "${description}"`
        ).toBe(within);
      }
    }
  );
});
