// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { generateProblem, type ConvType } from '../components/Level2';
import { buildProblem, DESCRIPTORS } from '../components/Level3';
import { atomWord } from '../data/atomWords';
import { COMPOUNDS } from '../data/compounds';
import { ELEMENTS } from '../data/elements';
import {
  TITLES,
  check,
  compound1,
  next,
  setup,
  startLevel1,
  verdictText,
  write,
  written,
} from './play';

/**
 * Names inside sentences, in the case the sentence needs.
 *
 * Every question template put the compound's label name straight after `af`,
 * which governs the dative, so part 2 asked `Hversu mörg mól eru í 445 g af
 * Nitur (N₂)?` — capital and nominative — and `af Þvottasódi`. Part 3
 * lower-cased it and was still nominative: `sameindir af vatn`. Part 1 praised
 * a right answer with `Mólmassi Vatn er`, where `Mólmassi` wants the genitive.
 * And the atoms were built from the element's name, `Súrefni-atóm`, where the
 * word is the compound `súrefnisatóm`.
 *
 * The forms are data (`nameDative`, `nameGenitive`, `atomWords.ts`), because a
 * case in Icelandic is not a string operation — the pattern
 * `3-ar/syrufastinn` set for its acid names.
 */

setup();

const ALL_TYPES: ConvType[] = [
  'mass_to_moles',
  'moles_to_mass',
  'moles_to_particles',
  'particles_to_moles',
  'moles_to_element_atoms',
  'moles_to_gas_volume',
  'gas_volume_to_moles',
];

const byFormula = (formula: string) => COMPOUNDS.find((c) => c.formula === formula)!;

describe('the case forms in the data', () => {
  it.each(COMPOUNDS.map((c) => [c.formula, c] as const))(
    '%s — both forms are lower case, keeping any Roman numeral',
    (_formula, compound) => {
      for (const form of [compound.nameDative, compound.nameGenitive]) {
        expect(form.charAt(0), form).toBe(form.charAt(0).toLowerCase());
        expect(form.match(/\([IVX]+\)/g), form).toEqual(compound.name.match(/\([IVX]+\)/g));
      }
    }
  );

  it.each(COMPOUNDS.map((c) => [c.formula, c] as const))(
    '%s — each form is one name, never two with a slash between',
    (_formula, compound) => {
      // Sucrose read `af súkrósa/sykri` inside every parts 2 and 3 question until
      // 2026-12-22: the label lost its slash on 2026-11-15 and the cases did not.
      for (const form of [compound.name, compound.nameDative, compound.nameGenitive]) {
        expect(form, form).not.toContain('/');
      }
    }
  );

  it('declines sucrose as the textbook does, in one word', () => {
    expect(byFormula('C₁₂H₂₂O₁₁').name).toBe('Súkrósi');
    expect(byFormula('C₁₂H₂₂O₁₁').nameDative).toBe('súkrósa');
    expect(byFormula('C₁₂H₂₂O₁₁').nameGenitive).toBe('súkrósa');
  });

  it('declines the names a student meets most, as the textbook does', () => {
    expect(byFormula('H₂O').nameDative).toBe('vatni');
    expect(byFormula('H₂O').nameGenitive).toBe('vatns');
    expect(byFormula('CO₂').nameDative).toBe('koldíoxíði');
    expect(byFormula('C₆H₁₂O₆').nameDative).toBe('glúkósa');
    expect(byFormula('Na₂CO₃·10H₂O').nameDative).toBe('þvottasóda');
    expect(byFormula('CuSO₄·5H₂O').nameDative).toBe('kopar(II)súlfat pentahýdrati');
  });
});

describe('Part 2 questions', () => {
  it.each(COMPOUNDS.map((c) => [c.formula, c] as const))(
    '%s — the compound after `af` is in the dative, in lower case',
    (formula, compound) => {
      for (const type of ALL_TYPES) {
        const q = generateProblem(compound, type).questionText;
        expect(q, `${type} on ${formula}`).not.toMatch(/ af [A-ZÁÉÍÓÚÝÞÆÖ]/);
        // `particles_to_moles` does not name the compound; everything else does.
        if (q.includes(`(${formula})`)) {
          expect(q, `${type} on ${formula}`).toContain(`af ${compound.nameDative} (${formula})`);
        }
      }
    }
  );

  it('asks for súrefnisatóm, not Súrefni-atóm', () => {
    const q = generateProblem(byFormula('H₂SO₄'), 'moles_to_element_atoms').questionText;
    expect(q).toMatch(
      /^Hversu mörg súrefnisatóm \(O\) eru í [\d,]+ mól(?:i|um) af brennisteinssýru \(H₂SO₄\)\?$/
    );
  });
});

describe('Part 3 questions', () => {
  it.each(DESCRIPTORS.map((d, i) => [i, d] as const))('problem %i', (_i, d) => {
    const compound = byFormula(d.formula);
    const q = buildProblem(d).question;
    expect(q).toContain(`af ${compound.nameDative} (${d.formula})`);
  });

  it('asks for moles of atoms of every element alike, hydrogen included', () => {
    // `mól af vetni (H)` can fairly be read as moles of H₂, which is half the key.
    for (const d of DESCRIPTORS) {
      if (d.type !== 'mass-to-moles-of-atom') continue;
      expect(buildProblem(d).question).toContain(`mól af ${atomWord(d.element)}um (${d.element})`);
    }
  });
});

describe('the atom words', () => {
  it('has one for every element in any compound', () => {
    for (const compound of COMPOUNDS) {
      for (const { symbol } of compound.elements) {
        expect(() => atomWord(symbol), symbol).not.toThrow();
      }
    }
  });
});

describe('Part 1 feedback', () => {
  it('names one atom too many with the compound word, and a right answer in the genitive', () => {
    render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={vi.fn()} />);
    startLevel1();

    // One atom of the heaviest element too many — heavy enough to be outside
    // every tolerance — and the first verdict must name it.
    const first = compound1();
    const massOf = (symbol: string) => ELEMENTS.find((e) => e.symbol === symbol)!.atomicMass;
    const symbol = first.elements.map((e) => e.symbol).sort((a, b) => massOf(b) - massOf(a))[0];
    write(written(first.molarMass + massOf(symbol)));
    check();
    expect(verdictText()).toContain(`Þú virðist hafa talið einu ${atomWord(symbol)}i of mikið.`);

    next();

    const second = compound1();
    write(written(second.molarMass));
    check();
    expect(verdictText()).toContain(`Mólmassi ${second.nameGenitive} er`);
  });
});
