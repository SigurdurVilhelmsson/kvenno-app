/**
 * Atómsmiðjan's arithmetic and wording, and the eight orders of Smíðað eftir pöntun.
 *
 * The screens print only what these functions work out from the three counts, so what is held here
 * is that the functions are the book's definitions, that every order has one answer and can be
 * reached with the buttons the screen offers, and that a first wrong verdict speaks of the atom
 * the student made and never of the one ordered.
 */
import { describe, expect, it } from 'vitest';

import {
  CARBON_12,
  FINDS,
  ORDERS,
  PREDICTIONS,
  answerText,
  countAgainst,
  countOf,
  missed,
  readoutsOf,
  slipText,
  workedText,
  type Ask,
} from '../data/atomsmidja';
import { nameInSentence } from '../data/elements';
import { ISOTOPE_SAMPLES } from '../data/isotopes';
import {
  FIRST_TWENTY,
  LIMITS,
  PARTICLES,
  atomSymbol,
  changed,
  chargeLabel,
  chargeOf,
  elementOf,
  massNumberOf,
  neutralAtom,
  sameAtom,
  shellsOf,
  type Atom,
} from '../utils/atom';

const atom = (protons: number, neutrons: number, electrons: number): Atom => ({
  protons,
  neutrons,
  electrons,
});

/** Every atom the plus and minus buttons can make. */
const ALL: Atom[] = [];
for (let p = LIMITS.protons.min; p <= LIMITS.protons.max; p++) {
  for (let n = LIMITS.neutrons.min; n <= LIMITS.neutrons.max; n++) {
    for (let e = LIMITS.electrons.min; e <= LIMITS.electrons.max; e++) ALL.push(atom(p, n, e));
  }
}

const plain = (text: string) => text.replace(/[{}]/g, '');

describe('an atom from its three counts', () => {
  it('has the first twenty elements, one for each number of protons', () => {
    expect(FIRST_TWENTY.map((e) => e.atomicNumber)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1)
    );
    expect(elementOf(atom(17, 18, 17)).symbol).toBe('Cl');
  });

  it('takes the mass number from the nucleus and the charge from protons and electrons', () => {
    expect(massNumberOf(atom(6, 8, 6))).toBe(14);
    expect(chargeOf(atom(11, 12, 10))).toBe(1);
    expect(chargeOf(atom(8, 8, 10))).toBe(-2);
  });

  it('is written as the book writes it', () => {
    expect(atomSymbol(atom(6, 8, 6))).toBe('¹⁴C');
    expect(atomSymbol(atom(11, 12, 10))).toBe('²³Na⁺');
    expect(atomSymbol(atom(8, 8, 10))).toBe('¹⁶O²⁻');
    expect([atom(6, 6, 6), atom(7, 6, 6), atom(8, 8, 10)].map(chargeLabel)).toEqual([
      '0',
      '1+',
      '2−',
    ]);
  });

  it('fills the shells 2, 8, 8, 2, and every electron is in one', () => {
    expect(shellsOf(0)).toEqual([]);
    expect(shellsOf(6)).toEqual([2, 4]);
    expect(shellsOf(17)).toEqual([2, 8, 7]);
    expect(shellsOf(20)).toEqual([2, 8, 8, 2]);
    for (let e = 0; e <= LIMITS.electrons.max; e++) {
      expect(shellsOf(e).reduce((a, b) => a + b, 0)).toBe(e);
    }
  });

  it('stops at the limits of the buttons', () => {
    expect(changed(atom(1, 0, 0), 'protons', -1)).toEqual(atom(1, 0, 0));
    expect(changed(atom(1, 0, 0), 'neutrons', -1)).toEqual(atom(1, 0, 0));
    expect(changed(atom(20, 28, 20), 'electrons', 1)).toEqual(atom(20, 28, 20));
  });

  it('can be the commonest isotope of every one of the twenty', () => {
    for (const { atomicNumber, symbol } of FIRST_TWENTY) {
      const mass = Math.round(FIRST_TWENTY[atomicNumber - 1].atomicMass);
      const made = neutralAtom(symbol, mass);
      expect(made.neutrons).toBeLessThanOrEqual(LIMITS.neutrons.max);
      expect(made.neutrons).toBeGreaterThanOrEqual(LIMITS.neutrons.min);
    }
  });
});

describe('the words', () => {
  it('count in the singular for one, and in the dative after "á móti"', () => {
    expect(countOf('protons', 1)).toBe('1 róteind');
    expect(countOf('neutrons', 7)).toBe('7 nifteindir');
    expect(countAgainst('electrons', 1)).toBe('1 rafeind');
    expect(countAgainst('electrons', 10)).toBe('10 rafeindum');
  });

  it('put 21 in the singular, which the neutrons can reach, and 11 in the plural', () => {
    expect(LIMITS.neutrons.max).toBeGreaterThan(21);
    expect(countOf('neutrons', 21)).toBe('21 nifteind');
    expect(countOf('neutrons', 11)).toBe('11 nifteindir');
    expect(countAgainst('electrons', 11)).toBe('11 rafeindum');
  });
});

describe('the three predictions', () => {
  it('each add one particle to kolefni-12, one kind each', () => {
    expect(PREDICTIONS.map(({ id }) => id)).toEqual(PARTICLES);
    for (const { id, after } of PREDICTIONS) expect(after).toEqual(changed(CARBON_12, id, 1));
  });

  it('have an outcome among the options, at a different place each time', () => {
    const places = PREDICTIONS.map(({ options, outcome }) =>
      options.findIndex(({ id }) => id === outcome)
    );
    expect([...places].sort()).toEqual([0, 1, 2]);
  });

  it('say what the readouts show', () => {
    const [proton, neutron, electron] = PREDICTIONS.map(({ after, explanation }) => ({
      now: readoutsOf(after),
      said: plain(explanation.join(' ')),
    }));
    expect(proton.now).toEqual({
      element: 'nitur',
      atomicNumber: '7',
      massNumber: '13',
      charge: '1+',
    });
    expect(proton.said).toContain('7 + 6 = 13');
    expect(proton.said).toContain('1+');
    expect(neutron.now).toEqual({
      element: 'kolefni',
      atomicNumber: '6',
      massNumber: '13',
      charge: '0',
    });
    expect(neutron.said).toContain('úr 12 í 13');
    expect(electron.now).toEqual({
      element: 'kolefni',
      atomicNumber: '6',
      massNumber: '12',
      charge: '1−',
    });
    expect(electron.said).toContain('1−');
  });
});

describe('the four finds', () => {
  it('are none of them the atom the workshop starts with', () => {
    expect(FINDS.filter((find) => find.met(CARBON_12))).toEqual([]);
  });

  it('are each one press away, or two', () => {
    const met = (made: Atom) => FINDS.filter((f) => f.met(made)).map(({ id }) => id);
    expect(met(changed(CARBON_12, 'protons', 1))).toEqual(['element', 'cation']);
    expect(met(changed(CARBON_12, 'neutrons', 1))).toEqual(['isotope']);
    expect(met(changed(CARBON_12, 'electrons', -1))).toEqual(['cation']);
    expect(met(changed(CARBON_12, 'electrons', 1))).toEqual(['anion']);
  });

  it('describe the atom the student made', () => {
    const said = (id: string, made: Atom) => plain(FINDS.find((f) => f.id === id)!.said(made));
    expect(said('element', atom(7, 6, 6))).toBe('¹³N⁺ er nitur, með sætistöluna 7.');
    expect(said('isotope', atom(6, 7, 6))).toBe(
      '¹³C er önnur samsæta kolefnis en ¹²C: með 6 róteindir, en 7 nifteindir.'
    );
    expect(said('cation', atom(6, 6, 5))).toBe('¹²C⁺ er katjón: 6 róteindir á móti 5 rafeindum.');
    expect(said('anion', atom(6, 6, 7))).toBe('¹²C⁻ er anjón: 6 róteindir á móti 7 rafeindum.');
  });
});

describe('the eight orders', () => {
  it('each settle one atom among all that the buttons can make', () => {
    for (const order of ORDERS) {
      const fits = ALL.filter((made) => missed(order, made) === null);
      expect(fits, order.id).toEqual([order.ordered]);
    }
  });

  it('start from another atom, which the buttons can turn into the one ordered', () => {
    for (const { id, start, ordered } of ORDERS) {
      expect(sameAtom(start, ordered), id).toBe(false);
      for (const particle of PARTICLES) {
        const { min, max } = LIMITS[particle];
        for (const count of [start[particle], ordered[particle]]) {
          expect(count, id).toBeGreaterThanOrEqual(min);
          expect(count, id).toBeLessThanOrEqual(max);
        }
      }
    }
  });

  it('name in words exactly what is checked', () => {
    const named = (ask: Ask, made: Atom, text: string): boolean => {
      const { symbol } = elementOf(made);
      const name = nameInSentence(elementOf(made));
      switch (ask) {
        case 'element':
          return (
            [atomSymbol(made), `${name}-`, `${name}s`].some((t) => text.includes(t)) && !!symbol
          );
        case 'atomicNumber':
          return text.includes(`sætistöluna ${made.protons}`);
        case 'neutrons':
          return text.includes(countOf('neutrons', made.neutrons));
        case 'electrons':
          return text.includes(countOf('electrons', made.electrons));
        case 'mass':
          return [
            `massatöluna ${massNumberOf(made)}`,
            `-${massNumberOf(made)}.`,
            atomSymbol(made),
          ].some((t) => text.includes(t));
        case 'charge':
          return chargeOf(made) === 0
            ? text.includes('hlutlaust')
            : text.includes(`hleðsluna ${chargeLabel(made)}`) || text.includes(atomSymbol(made));
      }
    };
    for (const { id, ordered, text, asks } of ORDERS) {
      for (const ask of asks) expect(named(ask, ordered, plain(text)), `${id}: ${ask}`).toBe(true);
    }
  });

  it('order atoms that occur in nature', () => {
    // The mass numbers of these elements' natural isotopes, as far as the game lists them.
    for (const { id, ordered } of ORDERS) {
      const sample = ISOTOPE_SAMPLES.find(({ symbol }) => symbol === elementOf(ordered).symbol);
      if (!sample) continue;
      expect(
        sample.isotopes.map(({ massNumber }) => massNumber),
        id
      ).toContain(massNumberOf(ordered));
    }
  });

  it('tell a first wrong try about the atom that was made, never the count ordered', () => {
    for (const order of ORDERS) {
      for (const made of ALL) {
        const ask = missed(order, made);
        if (!ask) continue;
        const said = slipText(ask, made);
        expect(said).toContain(atomSymbol(made));
        const right: Record<Ask, string> = {
          element: countOf('protons', order.ordered.protons),
          atomicNumber: `hér ${order.ordered.protons}.`,
          neutrons: countOf('neutrons', order.ordered.neutrons),
          mass: `= ${massNumberOf(order.ordered)}}`,
          electrons: countOf('electrons', order.ordered.electrons),
          charge: `{${chargeLabel(order.ordered)}}`,
        };
        if (said.includes(` ${right[ask]}`) || said.includes(`{${right[ask]}`)) {
          throw new Error(`${order.id}: "${said}" prints ${right[ask]}`);
        }
      }
    }
  });

  it('print the three counts, and what they make, once the tries are spent', () => {
    const [carbon, sodium] = ORDERS;
    expect(plain(answerText(carbon, { protons: 7, neutrons: 6, electrons: 6 }))).toBe(
      'Þú smíðaðir ¹³N⁺. Rétt svar: 6 róteindir, 8 nifteindir og 6 rafeindir.'
    );
    expect(plain(workedText(carbon))).toBe(
      '¹⁴C: sætistala 6, massatala 6 + 8 = 14, hleðsla 6 − 6 = 0.'
    );
    expect(plain(workedText(sodium))).toBe(
      '²³Na⁺: sætistala 11, massatala 11 + 12 = 23, hleðsla 11 − 10 = +1.'
    );
  });
});
