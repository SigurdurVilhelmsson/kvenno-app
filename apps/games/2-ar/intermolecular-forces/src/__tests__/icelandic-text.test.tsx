// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ForceStrengthAnimation } from '../components/ForceStrengthAnimation';
import { molecules } from '../components/Level1';
import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  button,
  playFasar,
  playLausnir,
  playLevel1,
  playLevel2,
  playLevel3,
  read,
  setTicks,
  startLevel1,
  startLevel2,
} from './playthrough';

/**
 * Text defects this game shipped, each fixed and held here.
 *
 * - Numbers a student reads printed with a decimal point: HCl's molar mass as 36.5 and the
 *   London energy range as 0.05 - 40. The platform prints the Icelandic decimal comma.
 * - English under the Icelandic: every force carried an English subtitle ('London Dispersion
 *   Forces', 'Dipole-Dipole Forces', 'Hydrogen Bonding').
 * - Words the glossary (packages/shared/i18n/ordabok.md) and the textbook settle otherwise:
 *   dipole is `tvískaut` (the book: 180 to 2; the game said `tvípól` throughout), a chemical
 *   bond is `tengi` not `tengsl`, hydrogen bond `vetnistengi`, polarizability
 *   `skautunarhæfni`, density `eðlismassi`, ionic compound `jónaefni`, and a solvent is the
 *   masculine `leysir`, so a polar one is `skautaður leysir`.
 * - Misspellings and broken agreement, among them `skauttaðra`, `rafneikvæmni`,
 *   `Vatnsameind`, `Ísobútan`, `Óeðlilegar eiginleikar` and `Flókin samanburður`, and later
 *   `kúlulag` for spherical and `báðar` over a neuter and a masculine noun.
 * - HCl and HF named as their acids, `Saltsýra` and `Flússýra`, beside the pure compounds'
 *   boiling points; the compounds are `vetnisklóríð` and `vetnisflúoríð` (2026-10-02, item 14).
 *   And `gufuþrýstingur`, where the glossary says `gufunarþrýstingur` (item 18).
 * - A title calling water an oil ('Hvaða olía er seigust?' over water, vegetable oil and
 *   petrol), and the undefined English acronym LDF.
 *
 * The source scan skips this folder, so the patterns below may name what they ban. Rendered
 * queries are scoped to their container because the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup.
 */

const SRC = join(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const BANNED: [RegExp, string][] = [
  [/tvípól/i, 'dipole is tvískaut'],
  [/vetnistengsl/i, 'hydrogen bond is vetnistengi'],
  [/tengisl/i, 'not a word; a bond is tengi'],
  [/[A-Z][a-z]?[-=][A-Z][a-z]?\s+tengsl/, 'a chemical bond is tengi, not tengsl'],
  [/skautuð tengsl/i, 'a chemical bond is tengi, not tengsl'],
  [/dreifistuðul/i, 'polarizability is skautunarhæfni'],
  [/þéttleik/i, 'density is eðlismassi'],
  [/Jónabindingarefni/i, 'ionic compound is jónaefni'],
  [/(?:Skautað|Óskautað|lífræn) leysi\b/i, 'a solvent is the masculine leysir'],
  [/skautt/i, 'skautaður has one t'],
  [/rafneikvæmni/i, 'electronegativity is rafneikvæðni'],
  [/Vatnsameind/i, 'vatnssameind takes the genitive s'],
  [/Ísobútan/, 'Ísóbútan'],
  [/Glyceról/, 'Glýseról, and it is a name, not a formula'],
  [/Óeðlilegar eiginleikar/, 'eiginleiki is masculine: Óeðlilegir'],
  [/Flókin samanburður/, 'samanburður is masculine: Flókinn'],
  [/Heildar stig/, 'one word: Heildarstig'],
  [/skautaðrar sameindum/, 'dative plural: skautuðum sameindum'],
  [/krefst H bundið/, 'krefjast takes the genitive: krefst þess að H sé bundið'],
  [/Sama mólmassi/, 'mólmassi is masculine: Sami'],
  [/annarar\b/, 'annarrar'],
  [/\bgekki\b/i, 'the gecko is gekkó'],
  [/þess vegna flýtur olía/, 'oil floats because it is less dense, not because it is insoluble'],
  [/óskautuð tvíatóma sameindir/, 'sameindir is feminine plural: óskautaðar'],
  [/hafa báðar sömu/, 'etanól and dímetýleter differ in gender: bæði'],
  [/O-H myndast sterk/, 'the bond forms them: O-H myndar sterk vetnistengi'],
  [/kúlulag\b/i, 'spherical is kúlulaga'],
  [/Hvaða olía er seigust/, 'water is one of the three, and it is not an oil'],
  [/\bLDF\b/, 'an English acronym the game never defines'],
  [/saltsýr/i, 'HCl here is the pure compound, vetnisklóríð; saltsýra is the solution'],
  [/flússýr/i, 'HF here is the pure compound, vetnisflúoríð; flússýra is the solution'],
  [/gufuþrýsting/i, 'vapour pressure is gufunarþrýstingur'],
  // Found 2026-11-02 in three Stig 3 titles and four hints; decision 73 retitled challenge 6
  // `Ediksýra eða asetaldehýð` partly because vs. is English.
  [/\bvs\b/, 'the English vs (eða, og or á móti)'],
  // Siggi's ruling, 2026-12-23: a hydrocarbon is vetniskolefni, since the other word also
  // means a carbohydrate in the textbook. The solubility screen named ethanol's chain with it.
  [/kolvetni/i, 'a hydrocarbon is vetniskolefni; its chain is kolefniskeðja'],
];

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

describe('source text', () => {
  const files = sourceFiles(SRC);

  it('finds the source files', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(BANNED)('contains no %s', (pattern, why) => {
    const hits = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, i) => ({ line, at: `${file.slice(SRC.length + 1)}:${i + 1}` }))
        .filter(({ line }) => pattern.test(line))
        .map(({ at, line }) => `${at}: ${line.trim()}`)
    );
    expect(hits, why).toEqual([]);
  });
});

/** Any number a student reads with a decimal point: a digit, a dot, a digit. */
const DECIMAL_POINT = /\d\.\d/;

/**
 * The text of a screen with a space between elements, so that the slot numbers `1.` `2.` `3.`
 * of Stig 2, each in a box of its own, do not read as the decimals 1.2 and 2.3. Text inside one
 * element is left whole. The drawings' <style> blocks are left out.
 */
function spaced(node: Node): string {
  return [...node.childNodes]
    .map((child) =>
      child.nodeType === Node.TEXT_NODE
        ? (child.textContent ?? '')
        : child.nodeName.toLowerCase() === 'style'
          ? ''
          : ` ${spaced(child)} `
    )
    .join('');
}

describe('rendered text', () => {
  it('Stig 1 prints molar masses with a decimal comma and no English names', () => {
    const { container, unmount } = startLevel1();
    expect(container.textContent).not.toMatch(/Forces|Dispersion|Dipole|Bonding|Hydrogen/);

    // The third molecule is HCl, 36,5 g/mol.
    const hcl = molecules.findIndex((molecule) => molecule.formula === 'HCl');
    expect(hcl).toBe(2);
    for (let i = 0; i < hcl; i++) {
      setTicks(container, molecules[i].correctIMFs);
      fireEvent.click(button(container, 'Athuga'));
      expect(read(container), molecules[i].formula).not.toMatch(DECIMAL_POINT);
      advance(container);
    }
    expect(container.querySelector('.text-4xl')!.textContent).toBe('HCl');
    expect(container.textContent).toContain('M = 36,5 g/mól');
    expect(read(container)).not.toMatch(DECIMAL_POINT);
    expect(container.textContent).not.toMatch(/Forces|Dispersion|Dipole|Bonding|Hydrogen/);
    unmount();
  });

  it('Stig 2 prints molar masses with a decimal comma', () => {
    const { container, unmount } = startLevel2();
    // Problem 1 includes HCl.
    expect(container.textContent).toContain('M = 36,5');
    expect(container.textContent).toContain('36,5 g/mól');
    expect(spaced(container)).not.toMatch(DECIMAL_POINT);
    unmount();
  });

  it.each([
    ['Stig 1', playLevel1],
    ['Stig 2', playLevel2],
    ['Stig 3', playLevel3],
    ['Fasabreytingar og fasarit', playFasar],
    ['Samþynningareiginleikar', playLausnir],
  ] as const)(
    '%s shows no decimal point on any question, verdict or result',
    (_, play) => {
      // A wrong answer twice prints the answer and the whole explanation on every item.
      for (const pick of ['correct', 'twice'] as const) {
        const seen: string[] = [];
        const run = play(() => pick, { after: (_, container) => seen.push(spaced(container)) });
        expect(seen.length).toBeGreaterThanOrEqual(run.total);
        for (const text of seen) expect(text).not.toMatch(DECIMAL_POINT);
        expect(run.result).not.toMatch(DECIMAL_POINT);
      }
    },
    30_000
  );

  it('the force panel prints its energy ranges with a decimal comma and in Icelandic', () => {
    const { container } = render(<ForceStrengthAnimation animate={false} />);
    const view = within(container);
    for (const force of ['London', 'Tvískauts-tvískauts', 'Vetnistengi']) {
      fireEvent.click(view.getByRole('button', { name: new RegExp(`${force}$`) }));
      if (force === 'London') expect(container.textContent).toContain('0,05 - 40 kJ/mól');
      expect(read(container)).not.toMatch(DECIMAL_POINT);
      expect(container.textContent).not.toMatch(/Dispersion|Dipole|Hydrogen/);
    }
    fireEvent.click(view.getByRole('button', { name: 'Bera saman' }));
    expect(read(container)).not.toMatch(DECIMAL_POINT);
  });
});
