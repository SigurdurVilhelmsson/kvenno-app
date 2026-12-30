import { describe, expect, it } from 'vitest';

import type { ChoiceItem } from '@shared/components/Sections';
import { mirrored } from '@shared/engine/fischer';

import { ATTACKED, centresSlip, MIXED_ITEMS, RING_CENTRES } from '../data/aefing';
import {
  KINDS,
  LENGTHS,
  POLYMER_ITEMS,
  SEARCH as SHAPES,
  SHOWS_SHAPE,
  shapeInWords,
} from '../data/fjolsykrur';
import {
  buildSlip,
  RING_ITEMS,
  ringName,
  settable,
  targetOf,
  waysInWords,
  wrongWays,
} from '../data/hringur';
import { flatAngle, FREE_ANGLE, SEARCH, SHARE } from '../data/kanna';
import { CHAIN_ITEMS, classInWords, classOf, classSlip } from '../data/kedja';
import * as sugars from '../data/sugars';
import {
  bondRight,
  bondSlip,
  DOUBLE_ITEMS,
  OPEN_OPTIONS,
  openAnswer,
  openSlip,
  TASTE,
} from '../data/tvisykrur';
import { RINGS_IN_A_TURN } from '../engine/polymer';
import { bondName, carbonylCarbon, closed, pointsUp, ringSize } from '../engine/sugar';

const CHOICES: ChoiceItem[] = [...RING_ITEMS, ...DOUBLE_ITEMS, ...POLYMER_ITEMS, ...MIXED_ITEMS]
  .filter((item): item is typeof item & { choice: ChoiceItem } => 'choice' in item)
  .map(({ choice }) => choice);

describe('every choice', () => {
  it.each(CHOICES.map((choice) => [choice.id, choice] as const))(
    '%s has one right answer, and a wrong one never gives it',
    (_, { options, hint }) => {
      const right = options.filter(({ correct }) => correct);
      expect(right).toHaveLength(1);
      const said = new RegExp(`(^|[^\\p{L}\\d])${right[0].text}([^\\p{L}\\d]|$)`, 'iu');
      for (const { correct, why } of options) if (!correct) expect(why).not.toMatch(said);
      expect(hint).not.toMatch(said);
    }
  );
});

describe('Kanna', () => {
  it('finds rings of five and six nearest to the angle of a free carbon', () => {
    const strain = [2, 3, 4, 5, 6]
      .map((carbon) => ringSize(sugars.GLUCOSE.chain, carbon))
      .map((atoms) => ({ atoms, off: Math.abs(flatAngle(atoms) - FREE_ANGLE) }))
      .sort((a, b) => a.off - b.off);
    expect(strain.slice(0, 2).map(({ atoms }) => atoms)).toEqual([5, 6]);
    expect(SHARE.α + SHARE.β).toBe(100);
    expect(SEARCH.rules.filter(({ reply }) => reply === null)).toHaveLength(1);
  });
});

describe('Sykrur í keðju', () => {
  // By hand, from the drawings in the course's book.
  it.each([
    ['glyseraldehyd', 'D-sykra, aldósi og þríósi.'],
    ['ribosi', 'D-sykra, aldósi og pentósi.'],
    ['fruktosi', 'D-sykra, ketósi og hexósi.'],
    ['arabinosi', 'L-sykra, aldósi og pentósi.'],
    ['erytrosi', 'D-sykra, aldósi og tetrósi.'],
    ['ribulosi', 'D-sykra, ketósi og pentósi.'],
    ['mannosi', 'D-sykra, aldósi og hexósi.'],
    ['sorbosi', 'L-sykra, ketósi og hexósi.'],
  ])('%s is a %s', (id, words) => {
    expect(classInWords(CHAIN_ITEMS.find((item) => item.id === id)!.chain)).toBe(words);
  });

  it('poses every class, every size and both series', () => {
    const answers = CHAIN_ITEMS.map(({ chain }) => classOf(chain));
    expect(new Set(answers.map(({ kind }) => kind)).size).toBe(2);
    expect(new Set(answers.map(({ size }) => size)).size).toBe(4);
    expect(new Set(answers.map(({ series }) => series)).size).toBe(2);
  });

  it('says how much is wrong and not which, since two of the rows have only one other answer', () => {
    const item = CHAIN_ITEMS[0];
    const right = classOf(item.chain);
    const one = [
      classSlip(item, { ...right, kind: 'ketósi' }),
      classSlip(item, { ...right, series: 'L' }),
      classSlip(item, { ...right, size: 'hexósi' }),
    ];
    expect(new Set(one).size).toBe(1);
    expect(one[0]).toContain('Eitt af þessu þrennu');
    expect(classSlip(item, { ...right, kind: 'ketósi', series: 'L' })).toContain('Fleira en eitt');
  });

  it('mirrors a chain into the other series', () => {
    for (const { chain } of CHAIN_ITEMS)
      expect(classOf(mirrored(chain)).series).not.toBe(classOf(chain).series);
  });
});

describe('Sykrur í hring', () => {
  const builds = RING_ITEMS.filter((item) => !('choice' in item) && !('others' in item));

  // By hand, from the rule: right is down, left is up, the new OH down in α and up in β.
  it.each([
    ['byggja-mannosi', 'α-D-mannósi', 'OH vísar upp á kolefnum 2 og 3 en niður á kolefnum 1 og 4.'],
    ['byggja-altrosi', 'β-D-altrósi', 'OH vísar upp á kolefnum 1 og 2 en niður á kolefnum 3 og 4.'],
    ['byggja-ribosi', 'α-D-ríbósi', 'OH vísar niður á kolefnum 1, 2 og 3.'],
    ['byggja-fruktosi', 'α-D-frúktósi', 'OH vísar upp á kolefni 3 en niður á kolefnum 2 og 4.'],
  ])('%s is %s', (id, name, words) => {
    const item = builds.find((each) => each.id === id)!;
    if (!('sugar' in item)) throw new Error('not a ring to build');
    const ring = targetOf(item);
    expect(ringName(ring)).toBe(name);
    expect(waysInWords(ring)).toBe(words);
  });

  it('says how many OH are wrong only as one or more than one', () => {
    for (const item of builds) {
      if (!('sugar' in item)) continue;
      const ring = targetOf(item);
      const mine = settable(ring);
      const right = Object.fromEntries(
        mine.map((n) => [
          n,
          pointsUp(
            ring.carbons.find(({ number }) => number === n)!,
            'OH'
          ),
        ])
      );
      expect(wrongWays(item, right)).toBe(0);
      const one = { ...right, [mine[0]]: !right[mine[0]] };
      expect(buildSlip(item, one)).toMatch(/^Einn OH-hópur snýr öfugt/);
      expect(buildSlip(item, { ...one, [mine[1]]: !right[mine[1]] })).toMatch(/^Fleiri en einn/);
    }
  });

  it('asks for a chain that is the only one of the three that fits the ring', () => {
    for (const item of RING_ITEMS) {
      if (!('others' in item)) continue;
      const ways = (sugar: typeof item.sugar) => waysInWords(closed(sugar, item.anomer));
      for (const other of item.others) expect(ways(other)).not.toBe(ways(item.sugar));
    }
  });
});

describe('Tvísykrur', () => {
  it('names each bond as the book does', () => {
    const names = [...DOUBLE_ITEMS, ...MIXED_ITEMS].flatMap((item) =>
      'sugar' in item && item.sugar && 'rings' in item.sugar
        ? [[item.sugar.name, bondName(item.sugar)]]
        : []
    );
    expect(Object.fromEntries(names)).toEqual({
      laktósi: 'β-1,4',
      ísómaltósi: 'α-1,6',
      sellóbíósi: 'β-1,4',
      súkrósi: 'α,β-1,2',
      gentíóbíósi: 'β-1,6',
      trehalósi: 'α,α-1,1',
    });
  });

  it('asks only for bonds its two rows can name', () => {
    for (const item of [...DOUBLE_ITEMS, ...MIXED_ITEMS]) {
      if (item.kind !== 'bond') continue;
      const [form, carbons] = bondName(item.sugar).split('-');
      expect(['1,2', '1,4', '1,6']).toContain(carbons);
      const right = { form: form as 'α' | 'β', carbons };
      expect(bondRight(item, right)).toBe(true);
      // The form has one other answer only, so a wrong one is not named as the wrong part.
      const slip = bondSlip(item, { ...right, form: form === 'α' ? 'β' : 'α' });
      expect(slip).toContain('Tölurnar passa');
      expect(slip).not.toMatch(/formið|[αβ]/);
    }
  });

  it('knows which ring can still open', () => {
    const answers = [...DOUBLE_ITEMS, ...MIXED_ITEMS].flatMap((item) =>
      item.kind === 'open' ? [[item.sugar.name, openAnswer(item)]] : []
    );
    expect(Object.fromEntries(answers)).toEqual({
      ísómaltósi: 'haegri',
      súkrósi: 'hvorugur',
      trehalósi: 'hvorugur',
    });
    for (const { id } of OPEN_OPTIONS) expect(openSlip(id)).not.toMatch(/hægri|hvorug|vinstri/);
  });

  it('is sweeter once it has been split, by the numbers in the table', () => {
    const of = (name: string) => TASTE.find((sugar) => sugar.name === name)!.sweet;
    const mixture = (of('glúkósi') + of('frúktósi')) / 2;
    expect(mixture).toBe(1.25);
    expect(mixture).toBeGreaterThan(of('súkrósi'));
  });
});

describe('Fjölsykrur', () => {
  it('says what each length shows, and asks only once a chain is long enough', () => {
    expect(LENGTHS.filter((length) => length >= SHOWS_SHAPE)).toEqual([6, 12]);
    expect(shapeInWords('α', RINGS_IN_A_TURN)).toBe('Keðjan hefur farið einn snúning.');
    expect(shapeInWords('α', 2 * RINGS_IN_A_TURN)).toBe('Keðjan hefur farið 2 snúninga.');
    expect(shapeInWords('β', 6)).toContain('bein');
    expect(SHAPES.rules.filter(({ reply }) => reply === null)).toHaveLength(1);
  });

  it('gives starch its two parts, and only cellulose β', () => {
    const share = (name: string) =>
      Number(KINDS.find((kind) => kind.name === name)!.where.match(/(\d+) %/)![1]);
    expect(share('amýlósi') + share('amýlópektín')).toBe(100);
    expect(KINDS.filter(({ bonds }) => bonds.includes('β')).map(({ name }) => name)).toEqual([
      'sellulósi',
    ]);
  });
});

describe('Lestu sykruna', () => {
  it('marks five centres in the ring, and says no number', () => {
    expect(RING_CENTRES).toEqual([1, 2, 3, 4, 5]);
    expect(centresSlip([1, 2])).toMatch(/fleiri/);
    expect(centresSlip([1, 2, 3, 4, 5, 6])).toMatch(/CH₂OH/);
    for (const slip of [centresSlip([1]), centresSlip([6])])
      expect(slip).not.toMatch(/fimm|\d+ hend/);
  });

  it('attacks the carbon with the double bond to oxygen', () => {
    expect(carbonylCarbon(ATTACKED.chain)).toBe(2);
    expect(ATTACKED.slip).not.toMatch(/C=O|kolefni 2/i);
  });
});
