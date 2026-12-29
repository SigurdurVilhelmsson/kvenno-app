// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { misconceptionFor, molecules } from '../components/Level1';
import { type ForceId } from '../utils/slips';
import { clockPastNextGuard } from './next-guard-clock';
import { advance, button, setTicks, startLevel1 } from './playthrough';

/**
 * Part 1's feedback carries a misconception note, the one line a student who reads nothing
 * else still sees, so it has to name the mistake the student actually made. Two common
 * mistakes fell through to a note about molar mass that answers neither:
 *
 * - choosing hydrogen bonds for chloroform, whose H is bound to C (the H-bond note says
 *   exactly that);
 * - leaving out London forces on a polar molecule (the polar note says London is always there).
 *
 * The note comes with the last verdict on a molecule. After a first wrong try it would say
 * which force to add, and the second try is the student's to find that (docs/game-ux-standard.md).
 */

const LONDON_ALWAYS = 'London-kraftar verka á milli allra sameinda.';

/** Open the practice and answer right until `formula` is on screen. */
function practiceAt(formula: string) {
  const { container } = startLevel1();
  for (let i = 0; i < molecules.length; i++) {
    if (molecules[i].formula === formula) return container;
    setTicks(container, molecules[i].correctIMFs);
    fireEvent.click(button(container, 'Athuga'));
    advance(container);
  }
  throw new Error(`${formula} never came up`);
}

/** The same wrong ticks twice: the first verdict, then the last. */
function wrongTwice(container: HTMLElement, ticks: ForceId[]) {
  setTicks(container, ticks);
  fireEvent.click(button(container, 'Athuga'));
  const first = container.textContent ?? '';
  fireEvent.click(button(container, 'Reyna aftur'));
  fireEvent.click(button(container, 'Athuga'));
  return { first, last: container.textContent ?? '' };
}

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

describe('Part 1 misconception note', () => {
  it('names the H-bond rule when a student gives chloroform hydrogen bonds', () => {
    const container = practiceAt('CHCl₃');
    const { first, last } = wrongTwice(container, ['london', 'dipole', 'hydrogen']);

    // The first verdict names the rule the wrong tick breaks, and keeps the note back.
    expect(first).toContain('Vetnistengi krefjast H sem er bundið beint við N, O eða F.');
    expect(first).not.toContain('H sem er bundið við C eða Cl myndar ekki vetnistengi.');
    expect(last).toContain('H sem er bundið við C eða Cl myndar ekki vetnistengi.');
  });

  it('says London is always present when a student leaves it out for water', () => {
    const container = practiceAt('H₂O');
    const { first, last } = wrongTwice(container, ['dipole', 'hydrogen']);

    expect(first).toContain('Það sem þú valdir er rétt, en eitthvað vantar í svarið.');
    expect(first).not.toContain(LONDON_ALWAYS);
    expect(last).toContain(LONDON_ALWAYS);
  });

  it('has a note for the commonest mistakes and none for a right answer', () => {
    const water = { isPolar: true, hasHBond: true };
    const methane = { isPolar: false, hasHBond: false };
    expect(misconceptionFor(water, new Set(['london', 'dipole', 'hydrogen']))).toBeUndefined();
    expect(misconceptionFor(methane, new Set(['london']))).toBeUndefined();
    expect(misconceptionFor(methane, new Set(['london', 'dipole']))).toMatch(
      /hafa aðeins London-krafta/
    );
    expect(misconceptionFor(methane, new Set(['london', 'hydrogen']))).toMatch(/N, O eða F/);
    // A hydrogen bond left out is another mistake than one ticked where none forms.
    expect(misconceptionFor(water, new Set(['london', 'dipole']))).toMatch(/gleymist oft/);
  });
});
