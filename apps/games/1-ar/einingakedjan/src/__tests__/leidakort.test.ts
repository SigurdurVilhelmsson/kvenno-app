/**
 * Flæðiritið's data: which stations one ratio joins, that every journey can be made in as many
 * steps as its page says, and that the masses are what a calculator gives.
 */
import { describe, expect, it } from 'vitest';

import { molarMassOf } from '@shared/utils';

import {
  COEFFICIENT_PREDICTION,
  JOURNEYS,
  PAGES,
  PETROL_PREDICTION,
  ROWS,
  amountAt,
  legBetween,
  oxideGrams,
  petrol,
  sameStation,
  startLine,
  stepLine,
  visit,
  type Journey,
  type Station,
} from '../data/leidakort';
import { problems } from '../data/problems';

const at = (side: 0 | 1, unit: (typeof ROWS)[number]): Station => ({
  side,
  row: ROWS.indexOf(unit),
});
const STATIONS = ([0, 1] as const).flatMap((side) => ROWS.map((unit) => at(side, unit)));
const journey = (id: string) => JOURNEYS.find((one) => one.id === id)!;

/** The fewest legs from one end of a journey to the other. */
function shortest({ from, to }: Journey): number {
  let front = [from];
  for (let steps = 0; steps < STATIONS.length; steps += 1) {
    if (front.some((station) => sameStation(station, to))) return steps;
    front = STATIONS.filter((next) => front.some((station) => legBetween(station, next)));
  }
  throw new Error('no route');
}

describe('the legs', () => {
  it('are one ratio down each column', () => {
    for (const side of [0, 1] as const) {
      expect(legBetween(at(side, 'mL'), at(side, 'g'))).toBe('edlismassi');
      expect(legBetween(at(side, 'g'), at(side, 'mól'))).toBe('molmassi');
      expect(legBetween(at(side, 'mól'), at(side, 'eindir'))).toBe('avogadro');
      expect(legBetween(at(side, 'mL'), at(side, 'mól'))).toBeNull();
      expect(legBetween(at(side, 'g'), at(side, 'eindir'))).toBeNull();
    }
  });

  it('cross between the substances only mole to mole and particle to particle', () => {
    const crossings = STATIONS.filter(({ side }) => side === 0).flatMap((left) =>
      STATIONS.filter(({ side }) => side === 1)
        .filter((right) => legBetween(left, right))
        .map((right) => [ROWS[left.row], ROWS[right.row], legBetween(left, right)])
    );
    expect(crossings).toEqual([
      ['mól', 'mól', 'jafna'],
      ['eindir', 'eindir', 'jafna'],
    ]);
  });

  it('are the same in both directions', () => {
    for (const a of STATIONS) {
      for (const b of STATIONS) expect(legBetween(a, b)).toBe(legBetween(b, a));
    }
  });
});

describe('the journeys', () => {
  it('stand on balanced equations', () => {
    for (const { id, equation } of JOURNEYS) {
      const [left, right] = equation.split(' → ').map((side) =>
        side.split(' + ').reduce((sum, term) => {
          const [, coefficient, formula] = /^(\d+)?(\D\S*)$/.exec(term)!;
          return sum + Number(coefficient ?? 1) * molarMassOf(formula);
        }, 0)
      );
      expect(left, id).toBeCloseTo(right, 6);
    }
  });

  it('name two substances of their own equation', () => {
    for (const { id, equation, substances } of JOURNEYS) {
      for (const { formula } of substances) {
        expect(
          equation.split(/ (?:→|\+) /).map((term) => term.replace(/^\d+/, '')),
          id
        ).toContain(formula);
      }
    }
  });

  it('say of each substance which side of the arrow it is on', () => {
    for (const { id, equation, substances } of JOURNEYS) {
      const [left, right] = equation
        .split(' → ')
        .map((side) => side.split(' + ').map((term) => term.replace(/^\d+/, '')));
      for (const { formula, role } of substances) {
        expect(role === 'hvarfefni' ? left : right, id).toContain(formula);
      }
    }
  });

  it('are as long as the page says', () => {
    const steps = { bensin: 4, al: 3, metan: 3, vatn: 4 };
    expect(Object.fromEntries(JOURNEYS.map((one) => [one.id, shortest(one)]))).toEqual(steps);
    const words: Record<number, string> = { 3: 'þrjú', 4: 'fjögur' };
    for (const one of JOURNEYS) {
      expect(one.found[0], one.id).toContain(`Stysta leiðin er ${words[shortest(one)]} hlutföll`);
      // One ratio is named for each leg.
      const named = one.found[0]
        .split(':')[1]
        .split('.')[0]
        .split(/, | og /);
      expect(named, one.id).toHaveLength(shortest(one));
    }
  });

  it('never walk between two substances that a problem asks about together', () => {
    const posed = problems.map(({ start, target }) => JSON.stringify([start, target]));
    for (const { id, substances } of JOURNEYS) {
      const named = substances.map(({ formula }) => JSON.stringify(formula));
      expect(
        posed.filter((one) => named.every((formula) => one.includes(formula))),
        id
      ).toEqual([]);
    }
  });

  it('draw their lines beforehand only on the first map', () => {
    expect(JOURNEYS.map(({ legsShown }) => legsShown)).toEqual([true, false, false, false]);
  });
});

describe('a step', () => {
  const al = journey('al');
  const start = [al.from];

  it('goes on where a ratio leads, and names it', () => {
    expect(visit(al, start, at(0, 'mól'))).toEqual({
      route: [al.from, at(0, 'mól')],
      line: 'Mólmassi breytir {g af Al} í {mól af Al}.',
    });
    expect(stepLine(al, at(0, 'mól'), at(1, 'mól'))).toBe(
      'Hlutfallið úr jöfnunni breytir {mólum af Al} í {mól af Al₂O₃}.'
    );
    expect(stepLine(journey('metan'), at(0, 'eindir'), at(0, 'mól'))).toBe(
      'Tala Avogadros breytir {sameindum af CO₂} í {mól af CO₂}.'
    );
  });

  it('stays where it is when no ratio leads there, and says why', () => {
    const across = visit(al, start, at(1, 'g'));
    expect(across.route).toEqual(start);
    expect(across.line).toBe(
      'Ekkert eitt hlutfall breytir {g af Al} í {g af Al₂O₃}. Stuðlarnir í jöfnunni telja mól og eindir (atóm, sameindir eða formúlueiningar), hvorki grömm né millilítra.'
    );
    expect(visit(al, start, at(0, 'eindir')).line).toBe(
      'Ekkert eitt hlutfall breytir {g af Al} í {atóm af Al}. Það er stöð á milli.'
    );
    expect(stepLine(al, at(0, 'mól'), at(1, 'g'))).toBe(
      'Ekkert eitt hlutfall breytir {mólum af Al} í {g af Al₂O₃}. Stuðlarnir í jöfnunni telja mól og eindir (atóm, sameindir eða formúlueiningar), hvorki grömm né millilítra.'
    );
    expect(stepLine(al, at(0, 'mól'), at(1, 'eindir'))).toBe(
      'Ekkert eitt hlutfall breytir {mólum af Al} í {formúlueiningar af Al₂O₃}. Stuðlarnir bera saman mól og mól eða eindir og eindir.'
    );
  });

  it('goes back to a station already on the route', () => {
    const route = [al.from, at(0, 'mól'), at(1, 'mól')];
    expect(visit(al, route, at(0, 'mól'))).toEqual({
      route: [al.from, at(0, 'mól')],
      line: 'Mólmassi breytir {g af Al} í {mól af Al}.',
    });
    expect(visit(al, route, al.from)).toEqual({ route: start, line: startLine(al) });
    expect(startLine(al)).toBe('Leiðin byrjar á {g af Al}. Ýttu á næstu stöð.');
  });
});

describe('the numbers', () => {
  it('are what a calculator gives for a litre of petrol', () => {
    // 1000 mL × 0,692 g/mL; ÷ 114,23 g/mól; × 16/2; × 44,01 g/mól.
    expect(petrol.petrolGrams).toBeCloseTo(692, 9);
    expect(petrol.petrolMoles).toBeCloseTo(692 / 114.23, 3);
    expect(petrol.co2Moles).toBeCloseTo((692 / 114.23) * 8, 2);
    expect(petrol.co2Grams / 2132.7).toBeCloseTo(1, 3);
    expect(petrol.carbonGrams / 582).toBeCloseTo(1, 3);
  });

  it('stand on every station of the first map but the one nothing leads to', () => {
    const shown = STATIONS.map((station) => amountAt(journey('bensin'), station));
    expect(shown).toEqual([
      '1000',
      '692',
      '6,06',
      '3,65 × 10²⁴',
      null,
      '2130',
      '48,5',
      '2,92 × 10²⁵',
    ]);
    expect(STATIONS.map((station) => amountAt(journey('al'), station)).every((a) => !a)).toBe(true);
  });

  it('make each prediction true', () => {
    expect(petrol.co2Grams).toBeGreaterThan(petrol.petrolGrams);
    // 4,0 g × (2 · 101,96) / (4 · 26,98)
    expect(oxideGrams).toBeCloseTo((4 * 2 * 101.96) / (4 * 26.98), 2);
    expect(PETROL_PREDICTION.outcome).toBe('meira');
    expect(COEFFICIENT_PREDICTION.outcome).toBe('meira');
    expect(PETROL_PREDICTION.explanation[0]).toContain('{2,13 kg}, um þrefalt meira');
    expect(PETROL_PREDICTION.explanation[0]).toContain('{0,582 kg}, binst {1,55 kg} af súrefni');
    expect(COEFFICIENT_PREDICTION.explanation[0]).toContain('{7,6 g}');
  });

  it('draws a product that weighs what its label says', () => {
    for (const { picture } of [PETROL_PREDICTION, COEFFICIENT_PREDICTION]) {
      const [first, oxygen] = picture.end.parts;
      expect(oxygen.name).toBe('O');
      expect(first.grams).toBeLessThanOrEqual(picture.start.grams);
    }
  });
});

it('opens on a prediction and ends on the longest route without its lines', () => {
  expect(PAGES.map(({ id }) => id)).toEqual([
    'bensin-spa',
    'bensin',
    'al',
    'al-spa',
    'metan',
    'vatn',
  ]);
});
