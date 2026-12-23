import { describe, expect, it } from 'vitest';

import { ELECTRODE_POTENTIALS } from '@shared/data/electrode-potentials';
import { parseFormula } from '@shared/utils';

import {
  choiceReason,
  GLASSES,
  glassesOf,
  gramsShown,
  itemsFor,
  judgeGrams,
  judgeMolarMass,
  judgeOxidationNumbers,
  atomicMassRows,
  atomicMassShown,
  LAB_ACTIONS,
  labStatus,
  molarMassShown,
  molarSum,
  PREDICTIONS,
  reacting,
  resultLine,
  ROD,
  RULE,
  SALTS,
  STEPS,
  UNREADABLE,
  UNREADABLE_WHOLE,
} from '../data/malmabekkur';
import {
  COUPLES,
  drive,
  leftOf,
  molesNeeded,
  partsOf,
  reacts,
  SERIES,
  type SaltId,
  type SeriesEntry,
} from '../engine/malmabekkur';

/**
 * Málmabekkurinn's chemistry and its questions. The numbers the tests expect
 * were worked out apart from the game, from the shared atomic masses and the
 * book's electrode potentials (2026-12-23).
 */

const SALT_IDS: SaltId[] = ['bacl2', 'cucl2'];

describe('the row of metals', () => {
  it('is the worksheet’s row, as printed', () => {
    expect(SERIES.join(', ')).toBe(
      'Li, K, Ba, Ca, Na, Mg, Al, Zn, Fe, Sn, Pb, [H], Cu, Ag, Hg, Au, Pt'
    );
  });

  it('stands in the order of the book’s electrode potentials', () => {
    const known = SERIES.filter((entry) => COUPLES[entry]);
    for (let i = 1; i < known.length; i++) {
      const before = ELECTRODE_POTENTIALS[COUPLES[known[i - 1]]!].e;
      const after = ELECTRODE_POTENTIALS[COUPLES[known[i]]!].e;
      expect(before, `${known[i - 1]} before ${known[i]}`).toBeLessThan(after);
    }
  });

  it('has a potential for every entry but mercury and platinum', () => {
    expect(SERIES.filter((entry) => !COUPLES[entry])).toEqual(['Hg', 'Pt']);
  });

  it('says the same as the worksheet’s rule for every pair it can judge', () => {
    const known = SERIES.filter((entry) => COUPLES[entry]);
    for (const metal of known) {
      for (const ion of known) {
        if (metal === ion) continue;
        expect(reacts(metal, ion), `${metal} with ${ion}`).toBe(leftOf(metal, ion));
      }
    }
  });

  it('refuses to judge an entry the book gives no potential for', () => {
    expect(() => reacts('Mg', 'Hg')).toThrow(/no electrode potential/);
  });
});

describe('what is seen in the glasses', () => {
  it('is a change exactly where the potentials say a reaction happens', () => {
    for (const glass of GLASSES) {
      expect(glass.sign !== 'engin', glass.key).toBe(reacts(glass.metal, glass.ion));
      expect(glass.observation === 'Engin breyting', glass.key).toBe(glass.sign === 'engin');
    }
  });

  it('shows dark copper and bubbles in glass 2 of part 2, and explains the bubbles in part 3', () => {
    const glass = GLASSES.find((entry) => entry.key === '2-2')!;
    expect(glass.observation).toBe(
      'Dökkt efni sest á bútinn, blái liturinn dofnar og loftbólur myndast'
    );
    expect(PREDICTIONS[0].explanation).toBe(
      'Í glasi 2 sest dökkt efni á magnesíumbútinn og blái liturinn dofnar. Þar sjást líka loftbólur, sem 3. hluti skýrir. Í glasi 1 sést engin breyting.'
    );
    // What the bubbles are is said only where hydrogen from an acid has been met: part 2's
    // result does not give away part 3's prediction.
    expect(PREDICTIONS[0].explanation).not.toMatch(/vetni|sýr/i);
    for (const salt of SALT_IDS) {
      const equation = itemsFor(salt).find((entry) => entry.id === 'jafna-3')!;
      expect(equation.answer).toBe(
        'Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g). Loftbólurnar eru vetnisgas. Loftbólurnar í glasi 2 í 2. hluta voru líka vetnisgas, því að CuCl₂(aq) er örlítið súr lausn.'
      );
    }
  });

  it('reacts in glass 2 of part 2 and in glasses 1 and 2 of part 3', () => {
    expect(reacting(2)).toEqual([2]);
    expect(reacting(3)).toEqual([1, 2]);
  });

  it('gives magnesium more bubbles than zinc, as its potential lies further from hydrogen’s', () => {
    const [mg, zn, cu] = glassesOf(3);
    expect(mg.sign).toBe('margar-bolur');
    expect(zn.sign).toBe('faar-bolur');
    expect(cu.sign).toBe('engin');
    expect(drive('Mg', '[H]')).toBeCloseTo(2.372, 4);
    expect(drive('Zn', '[H]')).toBeCloseTo(0.7618, 4);
    expect(drive('Cu', '[H]')).toBeCloseTo(-0.337, 4);
  });

  it('numbers the glasses of each part from one', () => {
    expect(glassesOf(2).map((glass) => glass.number)).toEqual([1, 2]);
    expect(glassesOf(3).map((glass) => glass.number)).toEqual([1, 2, 3]);
  });
});

describe('the solution of part 1', () => {
  it('needs 0,010 mól of salt for 100 mL of 0,1 M', () => {
    expect(molesNeeded()).toBeCloseTo(0.01, 12);
  });

  it('weighs the salts as the jars hold them, with their crystal water', () => {
    // Siggi, 2026-12-23: the salts on the shelf are the dihydrates. The
    // equations and the solutions keep the worksheet's formulas.
    expect(SALTS.map((salt) => salt.weighed)).toEqual(['BaCl₂·2H₂O', 'CuCl₂·2H₂O']);
    expect(SALTS.map((salt) => salt.formula)).toEqual(['BaCl₂', 'CuCl₂']);
    expect(SALTS.map((salt) => salt.solution)).toEqual(['BaCl₂(aq)', 'CuCl₂(aq)']);
  });

  it('prints the molar masses of the hydrates from the shared atomic masses', () => {
    expect(molarMassShown('bacl2').text).toBe('244,26');
    expect(molarMassShown('cucl2').text).toBe('170,48');
    expect(molarSum('bacl2')).toBe('137,33 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)');
    expect(molarSum('cucl2')).toBe('63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)');
  });

  it('prints atomic masses that sum to the molar mass printed, hydrogen as 1,008', () => {
    expect(atomicMassRows('bacl2')).toEqual([
      { symbol: 'Ba', text: '137,33' },
      { symbol: 'Cl', text: '35,45' },
      { symbol: 'H', text: '1,008' },
      { symbol: 'O', text: '16,00' },
    ]);
    expect(atomicMassRows('cucl2').map((row) => row.symbol)).toEqual(['Cu', 'Cl', 'H', 'O']);
    // The sum line of the answer, worked by hand from the printed masses:
    // 244,262 and 170,482, which round to what the bench prints.
    expect(137.33 + 2 * 35.45 + 2 * (2 * 1.008 + 16.0)).toBeCloseTo(244.262, 9);
    expect(63.55 + 2 * 35.45 + 2 * (2 * 1.008 + 16.0)).toBeCloseTo(170.482, 9);
    for (const salt of SALT_IDS) {
      const byHand = partsOf(salt).reduce(
        (sum, part) =>
          sum +
          part.times *
            part.atoms.reduce(
              (inner, atom) => inner + atom.count * atomicMassShown(atom.mass).value,
              0
            ),
        0
      );
      expect(Number(byHand.toFixed(2))).toBe(molarMassShown(salt).value);
    }
  });

  it('prints the grams to the 0,01 g the balance shows', () => {
    expect(gramsShown('bacl2').text).toBe('2,44');
    expect(gramsShown('cucl2').text).toBe('1,70');
  });

  it('has three acts, and says what each did', () => {
    expect(LAB_ACTIONS).toHaveLength(3);
    for (const salt of SALT_IDS) {
      const said = [0, 1, 2, 3].map((done) => labStatus(salt, done));
      expect(new Set(said).size).toBe(4);
      expect(said[1]).toContain(`${gramsShown(salt).text} g`);
      expect(said[3]).toContain('100 mL');
    }
  });
});

describe('the molar mass', () => {
  const judge = (salt: SaltId, M: string) => judgeMolarMass(salt, { M });

  it('takes the printed value and a sum of atomic masses rounded to one decimal', () => {
    // 244,27 and 170,49 are the sums with hydrogen as 1,01; 244,3 and 170,5 with every mass to one decimal.
    for (const entry of ['244,26', '244.26', '244,27', '244,3', '244,2', '244']) {
      expect(judge('bacl2', entry).right, entry).toBe(true);
    }
    for (const entry of ['170,48', '170,49', '170,5', '170,4', '170,476']) {
      expect(judge('cucl2', entry).right, entry).toBe(true);
    }
  });

  it('asks again, with no try used, for a value rounded too far to mark', () => {
    const verdict = judge('cucl2', '170');
    expect(verdict.right).toBe(false);
    expect(verdict.ask).toBe(true);
    expect(verdict.hint).toContain('tveimur aukastöfum');
  });

  it('says the crystal water is missing where the worksheet’s formula was weighed', () => {
    for (const [salt, entry, formula] of [
      ['bacl2', '208,23', 'BaCl₂'],
      ['cucl2', '134,45', 'CuCl₂'],
      ['cucl2', '134'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right, entry).toBe(false);
      expect(verdict.ask, entry).toBeUndefined();
      expect(verdict.hint).toContain('án kristalvatnsins');
      if (formula) expect(verdict.hint).toContain(`mólmassi ${formula} án`);
    }
  });

  it('says the water counts twice where it was counted once', () => {
    for (const [salt, entry] of [
      ['bacl2', '226,25'],
      ['cucl2', '152,47'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right).toBe(false);
      expect(verdict.hint).toContain('Talan 2 framan við H₂O');
    }
  });

  it('asks again for something that is not a number', () => {
    for (const entry of ['', 'abc', 'tvö hundruð']) {
      const verdict = judge('bacl2', entry);
      expect(verdict.ask, entry).toBe(true);
      expect(verdict.hint).toBe(UNREADABLE);
    }
  });

  it('names the slip where the small number was left out', () => {
    // One chlorine and both waters: 208,81 and 135,03. The first is 0,28 % from
    // the barium salt without its water, outside the 0,25 % that reads as that.
    for (const [salt, entry] of [
      ['bacl2', '208,81'],
      ['cucl2', '135,03'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right).toBe(false);
      expect(verdict.ask).toBeUndefined();
      expect(verdict.hint).toContain('Litla talan');
      expect(verdict.hint).toContain('Cl-atómin');
    }
  });

  it('names the slip where the small number was given to the metal', () => {
    expect(judge('bacl2', '346,14').hint).toContain('næst á undan henni, Cl');
    expect(judge('cucl2', '198,58').hint).toContain('næst á undan henni, Cl');
  });

  it('never prints the answer with a first wrong try', () => {
    for (const salt of SALT_IDS) {
      for (const entry of [
        '208,81',
        '135,03',
        '346,14',
        '198,58',
        '208,23',
        '134,45',
        '226,25',
        '152,47',
        '100',
        '0',
        '488,52',
      ]) {
        const { hint, right } = judge(salt, entry);
        if (right) continue;
        expect(hint, `${salt} ${entry}`).not.toContain(molarMassShown(salt).text);
      }
    }
  });

  it('rejects 0, double, half and the other salt’s value', () => {
    for (const salt of SALT_IDS) {
      const M = molarMassShown(salt).value;
      const other = molarMassShown(salt === 'bacl2' ? 'cucl2' : 'bacl2').text;
      for (const entry of ['0', String(M * 2).replace('.', ','), String(M / 2).replace('.', ',')]) {
        expect(judge(salt, entry).right, `${salt} ${entry}`).toBe(false);
      }
      expect(judge(salt, other).right).toBe(false);
    }
  });
});

describe('the mass to weigh out', () => {
  const judge = (salt: SaltId, m: string) => judgeGrams(salt, { m });

  it('takes the printed mass and what a rounded molar mass gives', () => {
    // 2,4400 from M = 244, 2,4430 from atomic masses to one decimal; 1,7000 and 1,7050 likewise.
    for (const entry of ['2,44', '2,443', '2,4426', '2,4400', '2.44']) {
      expect(judge('bacl2', entry).right, entry).toBe(true);
    }
    for (const entry of ['1,70', '1,705', '1,7048', '1,71']) {
      expect(judge('cucl2', entry).right, entry).toBe(true);
    }
  });

  it('asks again, with no try used, for a mass with one decimal', () => {
    // 1,7 g of the copper salt is the same number as 1,70 g, so it is right.
    expect(judge('cucl2', '1,7').right).toBe(true);
    for (const [salt, entry] of [
      ['bacl2', '2,4'],
      ['bacl2', '2'],
      ['cucl2', '2'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right, entry).toBe(false);
      expect(verdict.ask, entry).toBe(true);
      expect(verdict.hint).toContain('0,01 g');
    }
  });

  it('says the comma is out of place for a mass ten times off', () => {
    for (const [salt, entry] of [
      ['bacl2', '24,4'],
      ['bacl2', '0,244'],
      ['cucl2', '17,0'],
      ['cucl2', '0,170'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right, entry).toBe(false);
      expect(verdict.ask).toBeUndefined();
      expect(verdict.hint, entry).toContain('komman er ekki á réttum stað');
    }
  });

  it('says so where the mass of a whole mól was entered', () => {
    expect(judge('bacl2', '244,26').hint).toContain('massi eins móls');
    expect(judge('cucl2', '170,48').hint).toContain('massi eins móls');
  });

  it('says the crystal water is missing where the mass is that of the salt without it', () => {
    // 0,010 mól of the worksheet's formula: 2,08 g and 1,34 g.
    for (const [salt, entry, formula, weighed] of [
      ['bacl2', '2,08', 'BaCl₂', 'BaCl₂·2H₂O'],
      ['cucl2', '1,34', 'CuCl₂', 'CuCl₂·2H₂O'],
    ] as const) {
      const verdict = judge(salt, entry);
      expect(verdict.right).toBe(false);
      expect(verdict.ask).toBeUndefined();
      expect(verdict.hint).toBe(
        `Þetta er massi ${formula} án kristalvatnsins. Saltið er vigtað sem ${weighed}: notaðu mólmassa þess af mæliblaðinu.`
      );
    }
  });

  it('never prints the answer with a first wrong try, and rejects 0, double and half', () => {
    for (const salt of SALT_IDS) {
      const grams = gramsShown(salt);
      const double = String(grams.value * 2).replace('.', ',');
      const half = String(grams.value / 2).replace('.', ',');
      for (const entry of ['0', '0,00', double, half, '5,00']) {
        const verdict = judge(salt, entry);
        expect(verdict.right, `${salt} ${entry}`).toBe(false);
        expect(verdict.hint).not.toContain(grams.text);
      }
    }
  });
});

describe('the oxidation numbers', () => {
  const judge = (mg0: string, cu2: string, mg2: string, cu0: string) =>
    judgeOxidationNumbers({
      'mg-fyrir': mg0,
      'cu-fyrir': cu2,
      'mg-eftir': mg2,
      'cu-eftir': cu0,
    });

  it('are 0 and +2 before, +2 and 0 after, with or without the plus sign', () => {
    expect(judge('0', '+2', '+2', '0').right).toBe(true);
    expect(judge('0', '2', '2', '0').right).toBe(true);
  });

  it('asks again, with no try used, for a charge written as 2+', () => {
    const verdict = judge('0', '2+', '2+', '0');
    expect(verdict.ask).toBe(true);
    expect(verdict.hint).toBe(UNREADABLE_WHOLE);
  });

  it('says before and after are swapped where they are', () => {
    expect(judge('2', '0', '0', '2').hint).toContain('fyrir og eftir hafa víxlast');
  });

  it('points at the metals standing alone where an element is not 0', () => {
    expect(judge('2', '2', '2', '0').hint).toContain('Mg(s) og Cu(s)');
    expect(judge('0', '2', '2', '1').hint).toContain('Mg(s) og Cu(s)');
  });

  it('points at the salts where an ion’s number is wrong', () => {
    expect(judge('0', '1', '2', '0').hint).toContain('Skoðaðu söltin');
    expect(judge('0', '2', '1', '0').hint).toContain('Skoðaðu söltin');
  });

  it('rejects every number 0 and every number +2', () => {
    expect(judge('0', '0', '0', '0').right).toBe(false);
    expect(judge('2', '2', '2', '2').right).toBe(false);
  });
});

// ---------------------------------------------------------- the questions

/** "2MgCl₂(aq)" as a coefficient, a formula and a state. */
function term(text: string) {
  const match = text.trim().match(/^(\d*)(.+?)\((s|aq|g|l)\)$/);
  if (!match) throw new Error(`Cannot read the term ${text}`);
  return { count: match[1] === '' ? 1 : Number(match[1]), formula: match[2], state: match[3] };
}

function atoms(side: string): Record<string, number> {
  const total: Record<string, number> = {};
  for (const part of side.split(' + ')) {
    const { count, formula } = term(part);
    for (const atom of parseFormula(formula)) {
      total[atom.symbol] = (total[atom.symbol] ?? 0) + count * atom.count;
    }
  }
  return total;
}

function balanced(equation: string): boolean {
  const [left, right] = equation.split(' → ');
  return (
    JSON.stringify(Object.entries(atoms(left)).sort()) ===
    JSON.stringify(Object.entries(atoms(right)).sort())
  );
}

describe('the questions', () => {
  it('are eleven, with two predictions, for either salt', () => {
    for (const salt of SALT_IDS) expect(itemsFor(salt)).toHaveLength(11);
    expect(PREDICTIONS).toHaveLength(2);
    expect(STEPS).toBe(13);
  });

  it('follow the worksheet’s three parts in order', () => {
    const parts = itemsFor('bacl2').map((item) => item.part);
    expect(parts).toEqual([...parts].sort());
    expect(new Set(parts)).toEqual(new Set([1, 2, 3]));
  });

  it('differ between the salts only in part 1', () => {
    const [barium, copper] = SALT_IDS.map(itemsFor);
    barium.forEach((item, i) => {
      if (item.part === 1 && item.id !== 'markid') {
        expect(JSON.stringify(item)).not.toBe(JSON.stringify(copper[i]));
      } else {
        expect(JSON.stringify(item)).toBe(JSON.stringify(copper[i]));
      }
    });
  });

  it('have one right option in every choice, and four options', () => {
    for (const item of itemsFor('cucl2')) {
      if (!item.options) continue;
      expect(item.options, item.id).toHaveLength(4);
      expect(
        item.options.filter((option) => option.correct),
        item.id
      ).toHaveLength(1);
      expect(item.options.map((option) => option.id)).toEqual(['a', 'b', 'c', 'd']);
    }
  });

  it('do not keep the right option in one place', () => {
    const places = itemsFor('cucl2')
      .filter((item) => item.options)
      .map((item) => item.options!.findIndex((option) => option.correct));
    expect(new Set(places).size).toBe(4);
    const most = Math.max(...[0, 1, 2, 3].map((p) => places.filter((x) => x === p).length));
    expect(most).toBeLessThanOrEqual(3);
  });

  it('say what to look at after every wrong option, and never the answer', () => {
    for (const item of itemsFor('cucl2')) {
      if (!item.options) continue;
      const right = item.options.find((option) => option.correct)!;
      for (const option of item.options) {
        if (option.correct) continue;
        const first = choiceReason(item, option.id, false);
        expect(first.length, `${item.id} ${option.id}`).toBeGreaterThan(20);
        expect(first).not.toBe(item.answer);
        expect(first).not.toContain(right.text);
        expect(choiceReason(item, option.id, true)).toBe(item.answer);
      }
      expect(choiceReason(item, right.id, false)).toBe(item.answer);
    }
  });

  it('give the balanced equation, with states, as the right one of each four', () => {
    for (const id of ['jafna-2', 'jafna-3'] as const) {
      const item = itemsFor('cucl2').find((candidate) => candidate.id === id)!;
      const right = item.options!.find((option) => option.correct)!;
      expect(balanced(right.text), right.text).toBe(true);
      // Every wrong one fails for a reason a student can find: atoms, a formula or a state.
      const rightTerms = right.text.split(/ → | \+ /).map((part) => term(part));
      for (const option of item.options!) {
        if (option.correct) continue;
        const terms = option.text.split(/ → | \+ /).map((part) => term(part));
        const sameFormulas = terms.every((t, i) => t.formula === rightTerms[i]?.formula);
        const sameStates = terms.every((t, i) => t.state === rightTerms[i]?.state);
        expect(!balanced(option.text) || !sameFormulas || !sameStates, option.text).toBe(true);
      }
      expect(item.answer.startsWith(right.text)).toBe(true);
    }
  });

  it('take the transfer question’s answer from the potentials', () => {
    const item = itemsFor('bacl2').find((candidate) => candidate.id === 'yfirfaersla')!;
    expect(reacts('Fe', 'Cu')).toBe(true);
    expect(reacts('Cu', 'Zn')).toBe(false);
    expect(item.options!.find((option) => option.correct)!.text).toContain('járnið');
  });

  it('name what is oxidised and reduced as the potentials have it', () => {
    const items = itemsFor('bacl2');
    const right = (id: string) =>
      items.find((item) => item.id === id)!.options!.find((option) => option.correct)!.text;
    expect(right('oxast-2')).toBe('Mg oxast og Cu²⁺ afoxast.');
    expect(right('oxast-3')).toBe('Zn oxast og H⁺ afoxast.');
  });

  it('say on which side of each other the metals stand as the row has them', () => {
    // Each sentence of the form "X er hægra/vinstra megin við Y" in a right answer or an
    // explanation is held to the row.
    const sides =
      /(\[H\]|[A-Z][a-z]?) (?:og ([A-Z][a-z]?) )?(?:er|eru) (hægra|vinstra) megin við (\[H\]|[A-Z][a-z]?)/g;
    let checked = 0;
    for (const item of itemsFor('bacl2')) {
      const texts = [
        item.answer,
        ...(item.options ?? []).filter((o) => o.correct).map((o) => o.text),
      ];
      for (const text of texts) {
        for (const match of text.matchAll(sides)) {
          const [, first, second, side, reference] = match;
          for (const entry of [first, second].filter(Boolean) as SeriesEntry[]) {
            expect(leftOf(entry, reference as SeriesEntry), `${text}: ${entry}`).toBe(
              side === 'vinstra'
            );
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(8);
  });
});

describe('the predictions', () => {
  it('come before the first question of parts 2 and 3', () => {
    const items = itemsFor('bacl2');
    expect(PREDICTIONS.map((prediction) => items[prediction.before].id)).toEqual([
      'skyring-2',
      'skyring-3',
    ]);
    for (const prediction of PREDICTIONS) {
      expect(items[prediction.before].part).toBe(prediction.part);
      expect(items[prediction.before - 1].part).toBe(prediction.part - 1);
    }
  });

  it('take what happens from the potentials', () => {
    expect(PREDICTIONS[0].outcome).toBe('glas-2');
    expect(PREDICTIONS[1].outcome).toBe('mg-zn');
    for (const prediction of PREDICTIONS) {
      const real = prediction.options.find((option) => option.id === prediction.outcome)!;
      expect(real.glasses).toEqual(reacting(prediction.part));
    }
  });
});

describe('the words', () => {
  it('take the row’s name from one place, with the worksheet’s beside it', () => {
    expect(ROD.title).toBe('Virkniröð málma');
    expect(ROD.worksheet).toBe('spennuröð málma');
    expect(RULE).toContain(`í ${ROD.dative} rafeindir`);
    const texts = itemsFor('bacl2').flatMap((item) => [
      item.prompt,
      item.answer,
      item.look ?? '',
      ...(item.options ?? []).flatMap((option) => [option.text, option.look ?? '']),
    ]);
    // No sentence carries the worksheet's word for the row: that is said once, by the picture.
    for (const text of texts) expect(text).not.toMatch(/spennur[öa]ð/i);
    expect(texts.filter((text) => text.includes(ROD.dative)).length).toBeGreaterThan(8);
  });

  it('write numbers with a comma and the unit as mól', () => {
    const texts = [
      ...SALT_IDS.flatMap((salt) => itemsFor(salt).flatMap((item) => [item.prompt, item.answer])),
      ...SALT_IDS.map(resultLine),
      ...PREDICTIONS.flatMap((prediction) => [prediction.setup, prediction.explanation]),
    ];
    for (const text of texts) {
      expect(text, text).not.toMatch(/\d\.\d/);
      expect(text, text).not.toMatch(/\bmol\b/);
    }
  });

  it('name both salts and the solution each makes', () => {
    expect(SALTS.map((salt) => salt.name)).toEqual(['baríumklóríð', 'kopar(II)klóríð']);
    expect(resultLine('bacl2')).toBe(
      'Hópurinn bjó til 100 mL af 0,1 M BaCl₂(aq) úr 2,44 g af BaCl₂·2H₂O.'
    );
    expect(resultLine('cucl2')).toBe(
      'Hópurinn bjó til 100 mL af 0,1 M CuCl₂(aq) úr 1,70 g af CuCl₂·2H₂O.'
    );
  });

  it('say that the jar holds the hydrate, and that a mole of it gives a mole of the salt', () => {
    const [molar, grams] = itemsFor('bacl2');
    expect(molar.prompt).toBe(
      'Hópurinn býr til 100 mL af 0,1 M BaCl₂(aq). Saltið í krukkunni er með kristalvatni: BaCl₂·2H₂O. Hver er mólmassi þess?'
    );
    expect(molar.answer).toBe(
      'M(BaCl₂·2H₂O) = 137,33 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00) = 244,26 g/mól. Kristalvatnið er vigtað með saltinu og telst því með.'
    );
    expect(grams.prompt).toBe(
      'Hve mörg grömm af BaCl₂·2H₂O þarf að vigta til að útbúa 100 mL af 0,1 M BaCl₂(aq)?'
    );
    expect(grams.answer).toBe(
      'n = 0,1 mól/L × 0,100 L = 0,010 mól og m = 0,010 mól × 244,26 g/mól = 2,44 g. Í hverju móli af BaCl₂·2H₂O er eitt mól af BaCl₂, svo lausnin verður 0,1 M BaCl₂(aq).'
    );
    expect(labStatus('cucl2', 1)).toBe('Vogin sýnir 1,70 g af CuCl₂·2H₂O.');
    // Parts 2 and 3 are about the solution, and name the salt as the worksheet does.
    const later = itemsFor('cucl2')
      .slice(3)
      .flatMap((item) => [item.prompt, item.answer]);
    for (const text of later) expect(text, text).not.toContain('H₂O·');
    for (const text of later) expect(text, text).not.toContain('·2H₂O');
  });
});
