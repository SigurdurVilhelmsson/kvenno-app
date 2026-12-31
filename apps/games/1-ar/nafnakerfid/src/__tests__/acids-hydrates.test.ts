import { describe, expect, it } from 'vitest';

import { ruleFor } from '../components/Level3';
import { COMPOUNDS } from '../data/compounds';
import { PREFIXES, segmentName } from '../data/naming';
import { builderSlip } from '../utils/builderSlips';
import { buildablePool, generateParts } from '../utils/nameParts';

/**
 * Acids and hydrates in part 3, year-1 plan item 13 (2026-11-15), from the book's
 * `ch02/m68698`. The names are the book's own, lower-cased as it prints them, and the
 * water count in a hydrate's name follows from its formula.
 */

const ACID_NAMES: Record<string, string> = {
  'HCl(aq)': 'vetnisklóríðsýra',
  'HBr(aq)': 'vetnisbrómíðsýra',
  // Siggi's ruling, 2026-12-31; the book writes it with the ending.
  'H₂S(aq)': 'vetnissúlfíð',
  'H₂CO₃': 'kolsýra',
  'HNO₃': 'saltpéturssýra',
  'HNO₂': 'saltpéturssýrlingur',
  'H₂SO₄': 'brennisteinssýra',
  'H₂SO₃': 'brennisteinssýrlingur',
  'H₃PO₄': 'fosfórsýra',
};

const acids = COMPOUNDS.filter((c) => c.category === 'sýra');
const hydrates = COMPOUNDS.filter((c) => c.category === 'hýdrat');

describe('acids', () => {
  it("are the book's, spelled as it spells them, H₂S(aq) as ruled", () => {
    expect(Object.fromEntries(acids.map((c) => [c.formula, c.name.toLowerCase()]))).toEqual(
      ACID_NAMES
    );
  });

  it('end in -sýrlingur exactly where the anion ends in -ít', () => {
    for (const c of acids.filter((a) => !a.name.startsWith('Vetnis'))) {
      const ite = / er \S+ít;/.test(c.why ?? '');
      expect(c.name.endsWith('sýrlingur'), c.formula).toBe(ite);
    }
  });

  it('are all in the name builder, and the rule shown fits the kind of acid', () => {
    const pool = buildablePool();
    for (const c of acids) {
      expect(pool, c.formula).toContain(c);
      expect(ruleFor(c)).toMatch(c.name.startsWith('Vetnis') ? /Tvígild sýra/ : /Oxósýra/);
    }
  });

  it('say that H₂S(aq) takes no acid ending, and offer none among its parts', () => {
    const c = acids.find((a) => a.formula === 'H₂S(aq)')!;
    expect(ruleFor(c)).toMatch(/undantekning/);
    for (let i = 0; i < 50; i++)
      expect(generateParts(c).some((p) => p.kind === 'acid')).toBe(false);
    const [vetnis, anion] = segmentName(c.name)!;
    expect(builderSlip(c, [vetnis])).toMatch(/enga sýruendingu/);
    expect(builderSlip(c, [anion, vetnis])).toMatch(/Vetnið kemur fyrst/);
    // Every other acid still gets the rule with its ending.
    const hcl = acids.find((a) => a.formula === 'HCl(aq)')!;
    expect(builderSlip(hcl, [vetnis])).toMatch(/\+ sýra/);
  });
});

describe('hydrates', () => {
  it('name the number of water molecules the formula carries', () => {
    expect(hydrates.length).toBeGreaterThanOrEqual(4);
    for (const c of hydrates) {
      const water = Number(c.formula.match(/·(\d+)H₂O/)![1]);
      expect(c.name.endsWith(` ${PREFIXES[water]}hýdrat`), c.name).toBe(true);
    }
  });

  it('build from parts, the hydrate word whole', () => {
    for (const c of hydrates) {
      const parts = segmentName(c.name)!;
      expect(
        parts
          .map((m) => m.text)
          .join('')
          .toLowerCase(),
        c.name
      ).toBe(c.name.toLowerCase());
      expect(parts.at(-1)!.kind).toBe('water');
      expect(ruleFor(c)).toMatch(/Hýdrat/);
    }
  });
});
