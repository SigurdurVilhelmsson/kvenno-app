import { describe, expect, it } from 'vitest';

import { SOLUBILITY_RULES } from '../data/ions';
import { SCENARIOS } from '../data/problems';
import {
  EVIDENCE,
  FAMILIES,
  OFF_SHEET,
  SHEET,
  bookSaysMore,
  judge,
  missLine,
  partnerOf,
  predicts,
  ruleSentence,
  type BuiltRule,
  type Family,
} from '../data/reglublad';
import { solubility } from '../engine/precipitation';

/**
 * Reglublaðið's data. A rule the student builds is right when it accounts for
 * every salt the bench showed of its family, so what is held here is that the
 * evidence is the bench's, that each item on the sheet has exactly one rule
 * that is accepted, that it is the book's rule as far as the bench reaches,
 * and that a miss never tells which salt or ion is wrong.
 */

/** Every rule that can be built for a family: both words, every set of exceptions. */
function everyRule(family: Family): BuiltRule[] {
  const partners = family.partners.map((p) => p.formula);
  const rules: BuiltRule[] = [];
  for (let mask = 0; mask < 2 ** partners.length; mask += 1) {
    const exceptions = partners.filter((_, at) => (mask >> at) & 1);
    rules.push({ soluble: true, exceptions }, { soluble: false, exceptions });
  }
  return rules;
}

describe('the evidence', () => {
  it('is every salt of the bench, bottles and new pairs, once each', () => {
    const formulas = new Set<string>();
    for (const { reaction } of SCENARIOS) {
      for (const salt of [...reaction.reactants, ...reaction.products]) formulas.add(salt.formula);
    }
    expect(EVIDENCE.map((s) => s.salt.formula).sort()).toEqual([...formulas].sort());
  });

  it('says of each salt what the engine says', () => {
    for (const s of EVIDENCE) {
      expect(s.dissolved, s.salt.formula).toBe(solubility(s.salt).soluble);
    }
  });

  it('holds what the bench showed: every bottle dissolved, every botnfall solid', () => {
    const state = Object.fromEntries(EVIDENCE.map((s) => [s.salt.formula, s.dissolved]));
    for (const { reaction } of SCENARIOS) {
      for (const bottle of reaction.reactants) expect(state[bottle.formula]).toBe(true);
      for (const solid of reaction.precipitates) expect(state[solid.formula]).toBe(false);
    }
  });
});

describe('the sheet', () => {
  it('has the rows the bench settles, in the order of the table', () => {
    expect(SHEET.map((f) => f.rule.id)).toEqual([
      'flokkur1',
      'nitrot',
      'halid',
      'sulfot',
      'thungir-anjonir',
    ]);
  });

  it('leaves to the table the rows where both words need equally many exceptions', () => {
    expect(OFF_SHEET.map((f) => f.rule.id)).toEqual(['fluorid', 'hydroxid']);
    for (const family of OFF_SHEET) {
      expect(family.fits.soluble, family.rule.id).not.toBeNull();
      expect(family.fits.soluble!.exceptions.length, family.rule.id).toBe(
        family.fits.insoluble!.exceptions.length
      );
    }
    expect(FAMILIES).toHaveLength(SOLUBILITY_RULES.length);
  });

  it('gives each item enough to read a rule from, and a count that takes the plural', () => {
    for (const family of SHEET) {
      expect(family.partners.length, family.rule.id).toBeGreaterThanOrEqual(4);
      // `ættu 21 sölt` would be wrong: 21 takes the singular.
      expect(family.seen.length, family.rule.id).toBeLessThan(21);
      const salts = family.seen.map((s) => s.salt.formula);
      expect(new Set(salts).size, family.rule.id).toBe(salts.length);
    }
  });

  it('accepts exactly one rule of every one that can be built', () => {
    for (const family of SHEET) {
      const verdicts = everyRule(family).map((rule) => ({ rule, verdict: judge(family, rule) }));
      const right = verdicts.filter((v) => v.verdict.kind === 'right');
      const reversed = verdicts.filter((v) => v.verdict.kind === 'reversed');
      expect(right, family.rule.id).toHaveLength(1);
      expect(right[0].rule, family.rule.id).toEqual(family.answer);
      // The same rule said the other way round fits too, and is not taken.
      expect(reversed, family.rule.id).toHaveLength(1);
      expect(reversed[0].rule.soluble, family.rule.id).toBe(!family.answer.soluble);
    }
  });

  it('counts, for every other rule, the salts it gets wrong', () => {
    for (const family of SHEET) {
      for (const rule of everyRule(family)) {
        const verdict = judge(family, rule);
        const wrong = family.seen.filter((s) => predicts(family, rule, s.salt) !== s.dissolved);
        if (verdict.kind === 'breaks') {
          expect(verdict.solidCalledSoluble + verdict.dissolvedCalledInsoluble).toBe(wrong.length);
          expect(verdict.solidCalledSoluble).toBe(wrong.filter((s) => !s.dissolved).length);
          expect(wrong.length).toBeGreaterThan(0);
        } else {
          expect(wrong).toHaveLength(0);
        }
      }
    }
  });

  it('accepts the rule of the book, as far as the bench reaches', () => {
    for (const family of SHEET) {
      const { rule, answer } = family;
      expect(answer.soluble, rule.id).toBe(rule.soluble);
      const partners = family.partners.map((p) => p.formula);
      expect([...answer.exceptions].sort(), rule.id).toEqual(
        rule.exceptions.filter((e) => partners.includes(e)).sort()
      );
    }
  });

  it('agrees with the engine on every salt of every family', () => {
    for (const family of SHEET) {
      for (const s of family.seen) {
        expect(predicts(family, family.answer, s.salt), s.salt.formula).toBe(
          solubility(s.salt).soluble
        );
        // A partner is the ion the family does not share.
        expect(family.ions.map((i) => i.formula)).not.toContain(partnerOf(family, s.salt).formula);
      }
    }
  });
});

describe('the sentences', () => {
  it('are the rules as the student ends up writing them', () => {
    expect(SHEET.map((f) => ruleSentence(f, f.answer))).toEqual([
      'Sölt með Na⁺, K⁺ eða NH₄⁺ eru auðleyst. Engar undantekningar.',
      'Nítröt eru auðleyst. Engar undantekningar.',
      'Klóríð og joðíð eru auðleyst. Undantekningar: Ag⁺ og Pb²⁺.',
      'Súlföt eru auðleyst. Undantekningar: Ba²⁺ og Sr²⁺.',
      'Karbónöt, krómöt, fosföt og súlfíð eru torleyst. Undantekningar: Na⁺ og K⁺.',
    ]);
  });

  it('have a gap until a word is chosen, and list exceptions in the order of the chips', () => {
    const halides = SHEET.find((f) => f.rule.id === 'halid')!;
    expect(ruleSentence(halides, { soluble: null, exceptions: [] })).toBe(
      'Klóríð og joðíð eru ___.'
    );
    expect(ruleSentence(halides, { soluble: null, exceptions: ['Ag⁺'] })).toBe(
      'Klóríð og joðíð eru ___. Undantekning: Ag⁺.'
    );
    expect(ruleSentence(halides, { soluble: true, exceptions: ['Pb²⁺', 'Ag⁺'] })).toBe(
      'Klóríð og joðíð eru auðleyst. Undantekningar: Ag⁺ og Pb²⁺.'
    );
  });

  it('name each family in the words of the table', () => {
    const table = SOLUBILITY_RULES.map((r) => r.text.toLowerCase()).join(' ');
    for (const family of FAMILIES.filter((f) => f.side === 'anion')) {
      for (const word of family.subject.toLowerCase().split(/, | og /)) {
        expect(table, word).toContain(word);
      }
      for (const ion of family.ions) expect(family.name).toContain(`(${ion.formula})`);
    }
    expect(FAMILIES[0].name).toBe('Sölt með Na⁺, K⁺ eða NH₄⁺');
  });
});

describe('a miss', () => {
  it('says how many salts of which list, and names no salt and no ion', () => {
    for (const family of SHEET) {
      const formulas = [
        ...family.seen.map((s) => s.salt.formula),
        ...family.partners.map((p) => p.formula),
      ];
      for (const rule of everyRule(family)) {
        const verdict = judge(family, rule);
        if (verdict.kind === 'right') continue;
        const line = missLine(verdict);
        for (const formula of formulas) expect(line, formula).not.toContain(formula);
        expect(line).not.toMatch(/undefined|NaN\b/);
      }
    }
  });

  it('follows the count with its verb and noun', () => {
    expect(missLine({ kind: 'breaks', solidCalledSoluble: 1, dissolvedCalledInsoluble: 0 })).toBe(
      'Eftir reglunni þinni ætti eitt salt sem myndaði botnfall að leysast upp. Berðu regluna saman við listana tvo.'
    );
    expect(missLine({ kind: 'breaks', solidCalledSoluble: 2, dissolvedCalledInsoluble: 1 })).toBe(
      'Eftir reglunni þinni ættu 2 sölt sem mynduðu botnfall að leysast upp. Eftir henni ætti eitt salt sem leystist upp að mynda botnfall. Berðu regluna saman við listana tvo.'
    );
    expect(missLine({ kind: 'breaks', solidCalledSoluble: 0, dissolvedCalledInsoluble: 4 })).toBe(
      'Eftir reglunni þinni ættu 4 sölt sem leystust upp að mynda botnfall. Berðu regluna saman við listana tvo.'
    );
    expect(missLine({ kind: 'reversed', exceptions: 7, other: 0 })).toBe(
      'Reglan þín passar við öll söltin í listunum, en undantekningarnar eru 7. Sé reglunni snúið við eru þær engar. Regla á að þurfa sem fæstar undantekningar.'
    );
    expect(missLine({ kind: 'reversed', exceptions: 4, other: 2 })).toContain('eru þær 2.');
  });

  it('never has to say that one exception is many', () => {
    // `undantekningarnar eru 1` would be wrong: a reversed rule always has more than one.
    for (const family of SHEET) {
      const other = family.answer.soluble ? family.fits.insoluble! : family.fits.soluble!;
      expect(other.exceptions.length, family.rule.id).toBeGreaterThan(1);
    }
  });
});

describe('beside the table', () => {
  it('knows where the row of the book says more than the bench showed', () => {
    const more = Object.fromEntries(SHEET.map((f) => [f.rule.id, bookSaysMore(f)]));
    expect(more).toEqual({
      flokkur1: true, // Li⁺, Rb⁺ and Cs⁺ were not on the bench
      nitrot: false,
      halid: true, // brómíð
      sulfot: true, // Ag⁺, Ca²⁺ and Pb²⁺
      'thungir-anjonir': true, // the rest of group 1, and NH₄⁺
    });
  });
});
