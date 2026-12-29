// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CHAIN_STEMS } from '@shared/engine/organicStems';

import { hintFor, Level2, molecules } from '../components/Level2';
import {
  BUILD_CHALLENGES,
  hintFor as buildHintFor,
  StructureFromNameChallenge,
} from '../components/StructureFromNameChallenge';
import { BOND_ENDINGS } from '../utils/naming';
import {
  advance,
  begin,
  check,
  clockPastGuards,
  openHint,
  press,
  typeName,
  verdictText,
} from './play';

/**
 * A hint may not give the answer (Siggi, 2026-12-23, "One rule in every game"). Part 2's
 * hints gave the name in two parts, `2 kolefni + eintengi = et + an`, and Byggja sameindir's
 * read the name out, `próp = 3 kolefni, an = eintengi`, which is the chain to build. Both now
 * say where to look and which rule applies, and follow from the molecule or the name, so
 * none is typed per item.
 *
 * What this holds, for every item of both sections: the hint shown carries no digit (a
 * count or a bond's number), none of the stems, endings or side groups a name is built of,
 * and no name. Queries are scoped to the rendered container (vitest `retry: 2`, no RTL
 * auto-cleanup).
 */

clockPastGuards();
afterEach(cleanup);

/** Every part a name in this game is built of, as whole words. */
const NAME_PARTS = new Set([
  ...Object.values(CHAIN_STEMS),
  ...Object.values(BOND_ENDINGS),
  'metýl',
  'etýl',
]);

/** The words of a sentence, lower case, split at anything that is not a letter. */
const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter(Boolean);

function expectGivesNothingAway(hint: string, name: string) {
  expect(hint, name).not.toMatch(/\d/);
  expect(hint.toLowerCase(), name).not.toContain(name.toLowerCase());
  expect(
    words(hint).filter((word) => NAME_PARTS.has(word)),
    name
  ).toEqual([]);
  // A hint is a sentence about the rule, not a sum of parts.
  expect(hint, name).not.toMatch(/[=+]/);
}

describe('the test sees a hint that gives the name away', () => {
  it('fails on the hints the sections had', () => {
    expect(() => expectGivesNothingAway('2 kolefni + eintengi = et + an', 'etan')).toThrow();
    expect(() => expectGivesNothingAway('Tvítengi byrjar á kolefni 2', 'bút-2-en')).toThrow();
    expect(() => expectGivesNothingAway('próp = þrjú kolefni', 'própan')).toThrow();
    expect(() => expectGivesNothingAway('Þetta er hexan', 'hexan')).toThrow();
  });
});

describe('Part 2: a hint says where to look, not a part of the name', () => {
  it('holds for every molecule, and each kind of molecule has its own hint', () => {
    for (const molecule of molecules) {
      expectGivesNothingAway(hintFor(molecule), molecule.correctName);
    }
    const plain = molecules.find((m) => m.correctName === 'etan')!;
    const short = molecules.find((m) => m.correctName === 'própen')!;
    const numbered = molecules.find((m) => m.correctName === 'bút-2-en')!;
    const triple = molecules.find((m) => m.correctName === 'pent-2-ýn')!;
    const branched = molecules.find((m) => m.correctName === '2-metýlbútan')!;
    // Three carbons take no number in this game, so própen is read as etan is.
    expect(hintFor(short)).toBe(hintFor(plain));
    expect(hintFor(numbered)).toContain('staðsetningartölu');
    expect(hintFor(numbered)).toContain('tvítengið');
    expect(hintFor(triple)).toContain('þrítengið');
    expect(hintFor(triple)).not.toContain('tvíteng');
    expect(hintFor(branched)).toContain('lengstu kolefniskeðjuna');
    expect(new Set([plain, numbered, triple, branched].map(hintFor)).size).toBe(4);
  });

  it('shows that hint on screen, for the first molecule and for a branched one', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    press(ui, 'Skrifa nafnið í staðinn');
    for (const molecule of molecules) {
      if (molecule === molecules[0] || molecule.branches?.length) {
        openHint(ui);
        expect(container.textContent, molecule.correctName).toContain(hintFor(molecule));
      }
      typeName(container, molecule.correctName);
      check(ui);
      advance(ui);
    }
  });

  it('says after the verdict what the hint used to say before it', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    press(ui, 'Skrifa nafnið í staðinn');
    for (const molecule of molecules) {
      typeName(container, molecule.correctName);
      check(ui);
      const text = verdictText(container);
      // The parts and what each stands for, which the hint gave away until now.
      expect(text, molecule.correctName).toContain(
        `${CHAIN_STEMS[molecule.carbons]} (${molecule.carbons} kolefni)`
      );
      // 2-metýlprópan's hint also said it shares bútan's formula. That is kept, here.
      if (molecule.correctName === '2-metýlprópan') {
        expect(text).toContain('sömu sameindaformúlu og bútan, C₄H₁₀');
      } else {
        expect(text, molecule.correctName).not.toContain('sameindaformúlu');
      }
      advance(ui);
    }
  });
});

describe('Byggja sameindir: a hint says how a name is read, not what this name says', () => {
  it('holds for every name, with one hint for a name with a number and one without', () => {
    for (const challenge of BUILD_CHALLENGES) {
      expectGivesNothingAway(buildHintFor(challenge), challenge.name);
    }
    const hints = new Map(BUILD_CHALLENGES.map((c) => [c.name, buildHintFor(c)]));
    expect(hints.get('própan')).toBe(hints.get('etýn'));
    expect(hints.get('bút-1-en')).toBe(hints.get('pent-2-ýn'));
    expect(hints.get('própan')).not.toBe(hints.get('bút-1-en'));
    expect(hints.get('própan')).toContain('í tveimur hlutum');
    expect(hints.get('bút-1-en')).toContain('í þremur hlutum');
    // A numbered name has a bond for the number to place.
    for (const challenge of BUILD_CHALLENGES) {
      expect(/\d/.test(challenge.name), challenge.name).toBe(
        challenge.target.bonds.length > 0 && challenge.target.carbons >= 4
      );
    }
  });

  it('shows that hint on screen', () => {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    const ui = within(container);
    begin(ui);
    openHint(ui);
    expect(container.textContent).toContain(buildHintFor(BUILD_CHALLENGES[0]));
  });
});
