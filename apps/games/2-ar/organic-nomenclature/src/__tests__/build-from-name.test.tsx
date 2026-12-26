// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  advance,
  begin,
  bond,
  check,
  clockPastGuards,
  position,
  press,
  questionText,
  retry,
  verdictText,
} from './play';
import {
  BUILD_CHALLENGES,
  StructureFromNameChallenge,
  readingOf,
} from '../components/StructureFromNameChallenge';

/**
 * Byggja sameindir: the student reads a name and builds the chain.
 *
 * - **A chain built from the other end is the same molecule.** C–C–C=C, with the double bond
 *   between C3 and C4, is bút-1-en: the game's own rule is to number from the end that gives the
 *   double bond the lowest number, and Stig 1's chain names that very chain bút-1-en.
 *   The grader compared bond positions as drawn and marked it wrong.
 * - **The position in the bar moves on with every name, right or wrong.** A progress bar used
 *   to count only correct answers and fell behind the counter above it.
 * - **Every bond button had the same accessible name**, so a screen reader could not tell the
 *   bonds apart or hear what each one was.
 * - **The card shows the name and nothing else** (2026-12-23): the formula beside it gave the
 *   number of carbons, and a difficulty chip said nothing a student could use.
 *
 * Queries are scoped to the rendered container: the repo runs vitest with retries and no RTL
 * auto-cleanup.
 */

clockPastGuards();
afterEach(cleanup);

function openBuild() {
  const onComplete = vi.fn();
  const { container } = render(
    <StructureFromNameChallenge onComplete={onComplete} onBack={vi.fn()} />
  );
  const ui = within(container);
  begin(ui);
  // A name is passed by checking the chain as it opens, four carbons with single bonds, which
  // is none of the names asked.
  const skipTo = (challenge: number) => {
    for (let i = 1; i < challenge; i++) {
      check(ui);
      advance(ui);
    }
    expect(position(container)).toBe(`${challenge}/${BUILD_CHALLENGES.length}`);
  };
  return { ui, skipTo, container, onComplete };
}

describe('Byggja: a chain numbered from the other end is the same molecule', () => {
  it('accepts bút-1-en built between C3 and C4, and says where it was counted from', () => {
    const { ui, skipTo, container } = openBuild();
    skipTo(5);
    expect(questionText(container)).toContain('bút-1-en');
    fireEvent.click(bond(container, 3)); // double bond C3=C4 on the four carbons it opens with
    check(ui);
    const text = verdictText(container);
    expect(text).toMatch(/Rétt!/);
    expect(text).toContain('Bút-1-en hefur 4 kolefni og tvítengi á kolefni 1.');
    expect(text).toContain('Þú settir tengið milli C3 og C4');
  });

  it('accepts pent-2-ýn built between C3 and C4 of five', () => {
    const { ui, skipTo, container } = openBuild();
    skipTo(9);
    expect(questionText(container)).toContain('pent-2-ýn');
    press(ui, 'Bæta við kolefni');
    fireEvent.click(bond(container, 3));
    fireEvent.click(bond(container, 3)); // double → triple
    check(ui);
    expect(verdictText(container)).toMatch(/Rétt!.*Pent-2-ýn hefur 5 kolefni/);
  });

  it('still rejects a double bond in the wrong place, and says so before it says where', () => {
    const { ui, skipTo, container } = openBuild();
    skipTo(6);
    expect(questionText(container)).toContain('bút-2-en');
    fireEvent.click(bond(container, 1)); // C1=C2 is bút-1-en from either end, not bút-2-en
    check(ui);
    let text = verdictText(container);
    expect(text).toMatch(/Rangt/);
    expect(text).toContain('Tengið er ekki þar sem talan í nafninu segir.');
    expect(text).not.toContain('Rétt svar');
    retry(ui);
    check(ui);
    text = verdictText(container);
    expect(text).toContain('Rétt svar: 4 kolefni og tvítengi á kolefni 2.');
    expect(text).toContain(readingOf(BUILD_CHALLENGES[5]));
  });
});

describe('Byggja: the card and the bar', () => {
  it('moves the position on with every name, right or wrong', () => {
    const { ui, container } = openBuild();
    expect(position(container)).toBe('1/10');
    // The first name is própan; the four carbons it opens with are wrong.
    check(ui);
    expect(verdictText(container)).toMatch(/Rangt/);
    expect(position(container)).toBe('1/10');
    advance(ui);
    expect(position(container)).toBe('2/10');
  });

  it('shows the name alone: no formula and no difficulty', () => {
    const { ui, container } = openBuild();
    for (const challenge of BUILD_CHALLENGES) {
      expect(questionText(container)).toBe(`Byggðu þessa sameind:${challenge.name}`);
      expect(container.textContent).not.toContain(challenge.formula);
      expect(container.textContent).not.toMatch(/Auðvelt|Miðlungs|Erfitt/);
      check(ui);
      advance(ui);
    }
  });
});

describe('Byggja: each bond button says which bond it is and what it is', () => {
  it('names the bond by its carbons and its current type', () => {
    const { ui } = openBuild();
    const bond34 = ui.getByRole('button', { name: /^Tengið milli C3 og C4: eintengi/ });
    fireEvent.click(bond34);
    expect(ui.getByRole('button', { name: /^Tengið milli C3 og C4: tvítengi/ })).toBeTruthy();
    expect(ui.getByRole('button', { name: /^Tengið milli C1 og C2: eintengi/ })).toBeTruthy();
  });

  it('keeps the chain under the verdict, where it cannot be changed', () => {
    const { ui, container } = openBuild();
    fireEvent.click(bond(container, 2));
    check(ui);
    const kept = ui.getByRole('button', {
      name: /^Tengið milli C2 og C3: tvítengi\.$/,
    }) as HTMLButtonElement;
    expect(kept.disabled).toBe(true);
    expect(ui.queryByRole('button', { name: 'Bæta við kolefni' })).toBeNull();
    expect(ui.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });
});

describe('Byggja: how a name is read', () => {
  it('says what each part stands for, and the number only where the name has one', () => {
    const reading = Object.fromEntries(BUILD_CHALLENGES.map((c) => [c.name, readingOf(c)]));
    expect(reading['própan']).toBe('próp- stendur fyrir 3 kolefni og -an þýðir eintengi.');
    expect(reading['eten']).toBe('et- stendur fyrir 2 kolefni og -en þýðir tvítengi.');
    expect(reading['pent-2-ýn']).toBe(
      'pent- stendur fyrir 5 kolefni og -ýn þýðir þrítengi. Talan 2 segir að þrítengið byrji á kolefni 2.'
    );
  });
});
