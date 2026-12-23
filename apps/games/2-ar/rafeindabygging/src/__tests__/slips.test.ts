import { describe, expect, it } from 'vitest';

import { configPuzzles } from '../data/electron-configs';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import {
  SHORTHAND_FALLBACK,
  brokenRule,
  brokenRuleLines,
  configSlip,
  isValidCombination,
  missingLine,
  quantumSlip,
  shorthandSlip,
  unreadableConfig,
} from '../utils/slips';

/**
 * A first wrong try gets a second one, so its verdict has to say what is wrong without saying
 * what is right (docs/game-ux-standard.md). These sentences are worked out from the answer
 * given, not stored beside it. Held here: every wrong option in the data gets a sentence of
 * its own, none of them contains the key, and the rules they are built on agree with the data.
 */

describe('Stig 1: the rule a combination breaks', () => {
  it('agrees with the validity the data stores, for every option of every question', () => {
    for (const puzzle of puzzles) {
      for (const option of puzzle.options) {
        expect(
          isValidCombination(puzzle.n, option),
          `${puzzle.id}: ${JSON.stringify(option)}`
        ).toBe(option.isValid);
      }
    }
  });

  it('names the quantity that is out of range, and its range', () => {
    expect(quantumSlip(2, { l: 2, ml: 0, ms: 0.5 })).toBe(
      'l = 2 er ógilt þegar n = 2: l nær mest upp í n − 1.'
    );
    expect(quantumSlip(2, { l: 1, ml: 2, ms: 0.5 })).toBe(
      'mₗ = 2 er ógilt þegar l = 1: mₗ nær frá −1 til +1.'
    );
    expect(quantumSlip(2, { l: 1, ml: -2, ms: 0.5 })).toBe(
      'mₗ = −2 er ógilt þegar l = 1: mₗ nær frá −1 til +1.'
    );
    expect(quantumSlip(1, { l: 0, ml: 1, ms: 0.5 })).toBe(
      'mₗ = 1 er ógilt þegar l = 0: þá er mₗ aðeins 0.'
    );
    expect(quantumSlip(1, { l: 0, ml: 0, ms: 0 })).toBe(
      'mₛ = 0 er ógilt: mₛ er annaðhvort +½ eða −½.'
    );
    expect(quantumSlip(3, { l: 2, ml: -2, ms: -0.5 })).toBeNull();
  });

  it('counts the ticks that break each rule for a first try, without naming one', () => {
    const ticked = [
      { l: 2, ml: 0, ms: 0.5 },
      { l: 1, ml: 2, ms: 0.5 },
      { l: 1, ml: -2, ms: -0.5 },
      { l: 1, ml: 0, ms: 0.5 },
      { l: 0, ml: 0, ms: 0 },
    ];
    expect(brokenRuleLines(2, ticked)).toEqual([
      'Ein samsetning sem þú valdir brýtur regluna um l: l nær mest upp í n − 1.',
      'Tvær samsetningar sem þú valdir brjóta regluna um mₗ: mₗ nær frá −l til +l.',
      'Ein samsetning sem þú valdir brýtur regluna um mₛ: mₛ er annaðhvort +½ eða −½.',
    ]);
    expect(brokenRuleLines(2, [{ l: 1, ml: 0, ms: 0.5 }])).toEqual([]);
    // Each line states a rule and a count; none carries a value from an option.
    for (const line of brokenRuleLines(2, ticked)) expect(line).not.toMatch(/= ?[−\d]/);
  });

  it('every invalid option in the data breaks one of the three rules', () => {
    for (const puzzle of puzzles) {
      const invalid = puzzle.options.filter((option) => !option.isValid);
      for (const option of invalid) expect(brokenRule(puzzle.n, option)).not.toBeNull();
      // No more than four share a rule, the most the count is worded for.
      expect(brokenRuleLines(puzzle.n, invalid).join(' ')).not.toMatch(/^\d| \d+ samsetningar/);
    }
  });

  it('counts the valid combinations left out in the accusative, without naming them', () => {
    expect(missingLine(1, true)).toBe(
      'Allt sem þú valdir er gilt, en það vantar eina gilda samsetningu.'
    );
    expect(missingLine(2, false)).toBe('Það vantar líka tvær gildar samsetningar.');
    expect(missingLine(3, false)).toBe('Það vantar líka þrjár gildar samsetningar.');
  });
});

describe('Stig 2: what is wrong with a typed configuration', () => {
  const key = (element: string) => configPuzzles.find((p) => p.element === element)!.correctConfig;

  it.each([
    // The count, read subshell by subshell from what was typed.
    ['H', '1s2 2s2', 'Þú ert með 3 rafeindir aukalega (heild: 4, ætti að vera 1).'],
    ['C', '1s² 2s² 2p¹', 'Þig vantar 1 rafeind (heild: 5, ætti að vera 6).'],
    ['Na', '1s22s22p63s2', 'Þú ert með 1 rafeind aukalega (heild: 12, ætti að vera 11).'],
    [
      'Fe',
      '1s2 2s2 2p6 3s2 3p6 4s2 3d8',
      'Þú ert með 2 rafeindir aukalega (heild: 28, ætti að vera 26).',
    ],
    // A subshell holding more than it can is named before the count it throws off.
    ['O', '1s2 2s2 2p7', '2p-undirhvolfið rúmar mest 6 rafeindir.'],
    ['C', '1s3 2s2 2p1', '1s-undirhvolfið rúmar mest 2 rafeindir.'],
    ['C', '1s2 2s2 2s2', 'Þú skrifaðir 2s tvisvar. Hvert undirhvolf er skrifað einu sinni.'],
    // The right subshells in shell order (decisions item 64).
    [
      'Fe',
      '1s2 2s2 2p6 3s2 3p6 3d6 4s2',
      'Réttar rafeindir, en skrifaðu í Aufbau-röð: 4s fyllist á undan 3d.',
    ],
  ])('%s written %s', (element, typed, slip) => {
    expect(configSlip(typed, key(element))).toBe(slip);
  });

  it('does not blame the order when the electrons sit in the wrong subshells', () => {
    // Right total, wrong distribution: 3d⁷ 4s¹ is not a reordering of the key.
    const slip = configSlip('1s2 2s2 2p6 3s2 3p6 3d7 4s1', key('Fe'));
    expect(slip).toMatch(/^Rafeindirnar eru rétt taldar, en ekki í réttum undirhvolfum\./);
    expect(slip).not.toMatch(/4s fyllist á undan/);
  });

  it('never prints the configuration it is checking against', () => {
    const typed = ['1s2 2s9', '1s1', '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6', '2s2 1s2', '1s2 2s1 2p3'];
    for (const puzzle of configPuzzles) {
      for (const text of typed) {
        expect(configSlip(text, puzzle.correctConfig)).not.toContain(puzzle.correctConfig);
      }
    }
  });

  it('asks for the whole configuration where a shorthand was typed, and for a readable one otherwise', () => {
    expect(unreadableConfig('[Ne] 3s1')).toMatch(/án eðalgasstyttingar/);
    expect(unreadableConfig('tveir í 1s')).toMatch(/t\.d\. 1s2 2s2 2p1 \(bór\)/);
  });
});

describe('Stig 3: what is wrong with a shorthand', () => {
  const wrongOptions = periodicPuzzles.flatMap((puzzle) =>
    puzzle.options
      .filter((option) => option !== puzzle.fullShorthand)
      .map((option) => ({ puzzle, option, slip: shorthandSlip(option, puzzle) }))
  );

  it('has a reason of its own for every wrong option in the data', () => {
    expect(wrongOptions).toHaveLength(24);
    for (const { puzzle, option, slip } of wrongOptions) {
      expect(slip, `${puzzle.element}: ${option}`).not.toBe(SHORTHAND_FALLBACK);
    }
  });

  it('never prints the answer in a reason', () => {
    for (const { puzzle, option, slip } of wrongOptions) {
      expect(slip, `${puzzle.element}: ${option}`).not.toContain(puzzle.fullShorthand);
    }
  });

  const slipFor = (element: string, option: string) =>
    wrongOptions.find((w) => w.puzzle.element === element && w.option === option)!.slip;

  it.each([
    ['Ti', '[Kr] 4s²', /\[Kr\] er eðalgasið á eftir frumefninu/],
    ['Cu', '[Ar] 3d¹¹', /^3d-undirhvolf rúmar mest 10 rafeindir\.$/],
    ['Br', '[Ar] 4s² 3d¹⁰ 4p⁶', /^Rafeindafjöldinn hér er 36, en frumefnið hefur 35 rafeindir\.$/],
    ['Ca', '[Ne] 3s² 3p⁶ 4s²', /styttingin byrjar á eðalgasinu næst á undan frumefninu/],
    ['Sr', '[Ar] 4s² 3d¹⁰ 4p⁶ 5s²', /styttingin byrjar á eðalgasinu næst á undan frumefninu/],
    ['Se', '[Ar] 4s² 3d⁸ 4p⁶', /^3d fyllist alveg áður en 4p byrjar að fyllast\.$/],
    ['Cr', '[Ar] 4s² 3d³ 4p¹', /^3d fyllist alveg áður en 4p byrjar að fyllast\.$/],
    ['Cr', '[Ar] 4s² 3d⁴', /^Þetta gefur Aufbau-röðin, en frumefnið er ein af undantekningunum\.$/],
    ['Cu', '[Ar] 4s² 3d⁹', /^Þetta gefur Aufbau-röðin, en frumefnið er ein af undantekningunum\.$/],
    ['Fe', '[Ar] 3d⁸', /^Hér er 4s tómt, en rafeindir fara í 4s á undan 3d\.$/],
    ['Sr', '[Kr] 4d²', /^Hér er 5s tómt, en rafeindir fara í 5s á undan 4d\.$/],
    ['Ti', '[Ar] 4s¹ 3d³', /^4s fyllist alveg áður en 3d byrjar að fyllast\.$/],
    ['Sr', '[Kr] 5s¹ 4d¹', /^5s fyllist alveg áður en 4d byrjar að fyllast\.$/],
  ])('%s, %s', (element, option, reason) => {
    expect(slipFor(element, option)).toMatch(reason);
  });

  it('says a regular filling is an exception only on an exception', () => {
    // Iron filled the regular way is the answer; the same shape on chromium is the slip.
    expect(shorthandSlip('[Ar] 4s² 3d⁵', { atomicNumber: 25, isException: false })).toBe(
      SHORTHAND_FALLBACK
    );
  });
});
