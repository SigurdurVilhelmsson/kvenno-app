// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  advance,
  begin,
  bond,
  check,
  clockPastGuards,
  place,
  position,
  press,
  questionText,
  verdictText,
} from './play';
import { Level2, molecules } from '../components/Level2';
import { StructureFromNameChallenge } from '../components/StructureFromNameChallenge';

/**
 * The first verdict on a wrong answer says which part of the name to look at again, so it has
 * to name the part that is wrong, and only that part.
 *
 * - **Stig 2's drag builder** chose its note by which zones were filled, never by what was in
 *   them. With a prefix and an ending placed it always said "prefix" for a short chain and
 *   "position number" for a long one — so et- + -en for etan was told about prefixes, and
 *   próp- + -1- + -en for bút-1-en was told about the position number.
 * - **Byggja** counted the multiple bonds but never compared their type, so a double bond
 *   where the name asks for a triple (eten built for etýn) was sent to the position note.
 *
 * Since 2026-12-23 the note is the reason under the first `Rangt` and stops short of the
 * answer; the name comes with a second wrong try. The notes are matched by their opening
 * words. Queries are scoped to the rendered container: the repo runs vitest with retries and
 * no RTL auto-cleanup.
 */

clockPastGuards();
afterEach(cleanup);

const PREFIX_NOTE = /Forskeytið (ræðst|telur)/;
const SUFFIX_NOTE = /Viðskeytið ræðst/;
const POSITION_NOTE = /Talan segir á hvaða kolefni/;
const MISSING_NUMBER_NOTE = /þarf tölu sem segir hvar/;

function openNaming() {
  const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  const text = () => verdictText(container);
  // Molecules 1-5 are etan, bútan, hexan, eten, própen; each is passed with a build that
  // is wrong for all of them.
  const skipTo = (molecule: number) => {
    for (let i = 1; i < molecule; i++) {
      place(container, 'met-', 'zone-prefix');
      place(container, '-ýn', 'zone-suffix');
      check(ui);
      advance(ui);
    }
    expect(position(container)).toBe(`${molecule}/${molecules.length}`);
  };
  const build = (...parts: [label: string, zone: string][]) => {
    for (const [label, zone] of parts) place(container, label, zone);
    check(ui);
  };
  return { build, text, skipTo };
}

describe('Stig 2 drag builder: the first verdict names the wrong part', () => {
  it('a wrong ending on a short chain is about the ending, not the prefix', () => {
    const b = openNaming();
    b.build(['et-', 'zone-prefix'], ['-en', 'zone-suffix']);
    expect(b.text()).toMatch(/Rangt/);
    expect(b.text()).toMatch(SUFFIX_NOTE);
    expect(b.text()).not.toMatch(PREFIX_NOTE);
  });

  it('a wrong prefix on a short chain is about the prefix', () => {
    const b = openNaming();
    b.build(['próp-', 'zone-prefix'], ['-an', 'zone-suffix']);
    expect(b.text()).toMatch(PREFIX_NOTE);
    expect(b.text()).not.toMatch(SUFFIX_NOTE);
  });

  it('on bút-1-en, a wrong prefix is not blamed on the position number', () => {
    const b = openNaming();
    b.skipTo(6);
    b.build(['próp-', 'zone-prefix'], ['-1-', 'zone-position'], ['-en', 'zone-suffix']);
    expect(b.text()).toMatch(PREFIX_NOTE);
    expect(b.text()).not.toMatch(POSITION_NOTE);
  });

  it('on bút-1-en, the wrong ending is about the ending', () => {
    const b = openNaming();
    b.skipTo(6);
    b.build(['bút-', 'zone-prefix'], ['-1-', 'zone-position'], ['-an', 'zone-suffix']);
    expect(b.text()).toMatch(SUFFIX_NOTE);
    expect(b.text()).not.toMatch(POSITION_NOTE);
  });

  it('on bút-1-en, only the wrong number is about the position number', () => {
    const b = openNaming();
    b.skipTo(6);
    b.build(['bút-', 'zone-prefix'], ['-2-', 'zone-position'], ['-en', 'zone-suffix']);
    expect(b.text()).toMatch(POSITION_NOTE);
    expect(b.text()).not.toMatch(PREFIX_NOTE);
    expect(b.text()).not.toMatch(SUFFIX_NOTE);
  });

  it('on bút-1-en, a name with no number is told that it needs one', () => {
    const b = openNaming();
    b.skipTo(6);
    b.build(['bút-', 'zone-prefix'], ['-en', 'zone-suffix']);
    expect(b.text()).toMatch(/Rangt/);
    expect(b.text()).toMatch(MISSING_NUMBER_NOTE);
  });

  it('never prints the name with the first verdict', () => {
    const b = openNaming();
    b.build(['próp-', 'zone-prefix'], ['-en', 'zone-suffix']);
    expect(b.text()).not.toContain('Rétt svar');
    expect(b.text()).not.toContain(molecules[0].correctName);
  });
});

describe('Byggja: a bond of the wrong type is about the ending', () => {
  it('eten built for etýn gets the ending note, not the position note', () => {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    const ui = within(container);
    begin(ui);
    for (let i = 1; i < 7; i++) {
      check(ui);
      advance(ui);
    }
    expect(questionText(container)).toContain('etýn');
    press(ui, 'Fjarlægja kolefni');
    press(ui, 'Fjarlægja kolefni'); // two carbons
    fireEvent.click(bond(container, 1)); // single → double
    check(ui);
    const text = verdictText(container);
    expect(text).toContain('Tengin í keðjunni passa ekki við viðskeyti nafnsins.');
    expect(text).not.toContain('Fjöldi kolefna');
    expect(text).not.toContain('Tengið er ekki þar sem talan');
    expect(text).not.toContain('Rétt svar');
  });
});
