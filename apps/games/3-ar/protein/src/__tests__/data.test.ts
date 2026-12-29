import { describe, expect, it } from 'vitest';

import type { ChoiceItem } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';
import { judgeTarget } from '@shared/utils/labRun';

import { PARTS } from '../data/amino';
import {
  ALA,
  AMINOS,
  ARG,
  ASP,
  CLASS_IDS,
  CLASSES,
  CYS,
  HIS,
  LYS,
  pIOf,
  THR,
} from '../data/aminos';
import { FORMS, formId, formSlip, rightForm, SEARCHED, seenBoth, signed } from '../data/hledsla';
import { BEADS, FOLD, GOAL, ONE_WAY } from '../data/kanna';
import { keyNames, markSlip, marksRight, peptideBonds, readingSlip } from '../data/peptid';
import { HOLD_IDS, HOLDS, LEVEL_IDS, LEVELS, type HoldId } from '../data/umbrot';
import { chargeAt, chargeAtSeven, type Amino } from '../engine/amino';
import { bend, facingWater, straight, type Chain } from '../engine/fold';
import { ITEMS } from './play';

const EVERY = Object.values(ITEMS).flatMap((items) => [...items]);
const CHOICES: ChoiceItem[] = EVERY.flatMap((item) =>
  item.kind === 'choice' ? [item.choice] : []
);
const named = (id: string) => EVERY.find((item) => item.id === id)!;
const rightText = (id: string) => {
  const item = named(id);
  if (item.kind !== 'choice') throw new Error('not a choice');
  return item.choice.options.find(({ correct }) => correct)!.text;
};

describe('every item', () => {
  it('has a name of its own', () => {
    expect(new Set(EVERY.map(({ id }) => id)).size).toBe(EVERY.length);
    expect(EVERY).toHaveLength(42);
  });

  it.each(CHOICES.map((choice) => [choice.id, choice] as const))(
    '%s has one right answer, and a wrong one never gives it',
    (_, { options, hint }) => {
      const right = options.filter(({ correct }) => correct);
      expect(right).toHaveLength(1);
      expect(new Set(options.map(({ text }) => text)).size).toBe(options.length);
      const plain = right[0].text.replace(/[+]/g, '\\+');
      const said = new RegExp(`(^|[^\\p{L}\\d])${plain}([^\\p{L}\\d]|$)`, 'iu');
      for (const { correct, why } of options) if (!correct) expect(why).not.toMatch(said);
      expect(hint).not.toMatch(said);
    }
  );
});

describe('Kanna', () => {
  it('shows a way from the straight chain that reaches the goal and no sooner', () => {
    let chain = straight(BEADS.length);
    const facing = ONE_WAY.map((bead) => {
      chain = bend(chain, bead);
      return facingWater(chain, BEADS);
    });
    expect(facing.at(-1)).toBeLessThanOrEqual(GOAL);
    for (const count of facing.slice(0, -1)) expect(count).toBeGreaterThan(GOAL);
  });

  it('can reach the goal in more ways than one, and never by fewer than four turns', () => {
    const start = straight(BEADS.length);
    const seen = new Map<string, Chain>([[JSON.stringify(start), start]]);
    const queue: Chain[] = [start];
    const steps = new Map([[JSON.stringify(start), 0]]);
    while (queue.length > 0) {
      const chain = queue.shift()!;
      const at = steps.get(JSON.stringify(chain))!;
      if (at === 5) continue;
      for (let bead = 1; bead < BEADS.length - 1; bead += 1) {
        const next = bend(chain, bead);
        const key = JSON.stringify(next);
        if (seen.has(key)) continue;
        seen.set(key, next);
        steps.set(key, at + 1);
        queue.push(next);
      }
    }
    const there = [...seen].filter(([, chain]) => facingWater(chain, BEADS) <= GOAL);
    expect(there.length).toBeGreaterThan(1);
    for (const [key] of there) expect(steps.get(key)).toBeGreaterThan(3);
  });

  it('has one right rule', () => {
    expect(FOLD.rules.filter(({ reply }) => reply === null)).toHaveLength(1);
  });
});

describe('Amínósýrur', () => {
  it('asks for each class once', () => {
    const shown = ITEMS.aminosyrur.flatMap((item) =>
      item.kind === 'class' ? [item.amino.class] : []
    );
    expect([...shown].sort()).toEqual([...CLASS_IDS].sort());
  });
  it('has one answer to a drawing that is picked', () => {
    for (const item of EVERY)
      if (item.kind === 'pick') {
        expect(item.options.filter((each) => each === item.answer)).toHaveLength(1);
        expect(item.slip.toLowerCase()).not.toContain(item.answer.name);
      }
  });
  it('has a word for each wrong part, and none of them names the right one', () => {
    for (const item of EVERY)
      if (item.kind === 'part')
        for (const part of PARTS.filter((each) => each !== item.answer))
          expect(item.slips[part]).toMatch(/\?$/);
  });
  it('puts only one of the three Fischer drawings in proteins', () => {
    const item = named('l-form');
    if (item.kind !== 'fischer') throw new Error('not Fischer');
    expect(item.options.filter(({ amine }) => amine === 'left')).toHaveLength(1);
    expect(item.options.find(({ slip }) => slip === undefined)!.amine).toBe('left');
  });
  it('gives a charged side chain its class', () => {
    const charge = (amino: Amino) =>
      amino.class === 'sur' ? -1 : amino.class === 'basisk' ? 1 : 0;
    // Histidine holds its proton only below pH 6, and the game never asks about it at pH 7.
    for (const amino of AMINOS.filter((each) => each !== HIS))
      expect(chargeAt(amino, 7), amino.id).toBeCloseTo(charge(amino), 0);
    expect(CLASSES.sur.name).toContain('−');
  });
});

describe('Hleðsla og pH', () => {
  it('writes a charge with its sign', () => {
    expect([1, 0, -1, -2].map((charge) => signed(charge))).toEqual(['+1', '0', '−1', '−2']);
    expect(signed(-0.02, 1)).toBe('0,0');
    expect(signed(1.94, 1)).toBe('+1,9');
  });

  it('has a form for each pH asked about, and says nothing of the answer', () => {
    for (const item of EVERY)
      if (item.kind === 'form') {
        const right = rightForm(item);
        expect(FORMS.map(formId)).toContain(right);
        for (const id of FORMS.map(formId).filter((each) => each !== right))
          expect(formSlip(item, id)).toMatch(/yfir eða undir því\?$/);
      }
  });

  it('asks once two amino acids have been seen on both sides of no charge', () => {
    const at = ({ id }: Amino, charge: number) => ({ id, pH: 0, charge });
    expect(seenBoth([at(ALA, 1), at(ALA, -1), at(ASP, -1)])).toBe(false);
    expect(seenBoth([at(ALA, 1), at(ALA, -1), at(ASP, -1), at(ASP, 1)])).toBe(true);
    expect(SEARCHED).toHaveLength(3);
  });

  // Each of these follows from pI alone, so the text is held to the numbers.
  it('is right about which way each one goes', () => {
    expect(rightText('hledsla-lys')).toBe(signed(Math.round(chargeAt(LYS, 7))));
    expect(rightText('hledsla-asp')).toBe(signed(Math.round(chargeAt(ASP, 7))));
    expect(chargeAt(HIS, 4)).toBeGreaterThan(0.5);
    expect(rightText('histidin')).toBe('Plús');
    expect(chargeAt(ASP, 6)).toBeLessThan(-0.5);
    expect(Math.abs(chargeAt(ALA, 6))).toBeLessThan(0.01);
    expect(chargeAt(LYS, 6)).toBeGreaterThan(0.5);
    expect(rightText('rafdrattur')).toBe('Aspartínsýra');
    expect(pIOf(THR)).toBeLessThan(8);
    expect(pIOf(ARG)).toBeGreaterThan(8);
    expect(pIOf(THR)).toBeGreaterThan(3);
    expect(pIOf(ARG)).toBeLessThan(12);
    expect(rightText('adskilnadur')).toBe('pH 8');
  });
});

describe('Peptíð', () => {
  const bonds = ['peptid0', 'peptid1'];
  it('takes the peptide bonds and no others', () => {
    const item = named('merkja');
    if (item.kind !== 'mark') throw new Error('not marked');
    expect(peptideBonds(item.peptide)).toEqual(bonds);
    expect(marksRight(item.peptide, [...bonds].reverse())).toBe(true);
    expect(marksRight(item.peptide, bonds.slice(1))).toBe(false);
    expect(marksRight(item.peptide, [...bonds, 'oxo0'])).toBe(false);
  });
  it('says what a wrongly marked bond is, and not where the right one is', () => {
    const slips = [['n-a0'], ['oxo1'], ['peptid0']].map(markSlip);
    expect(new Set(slips).size).toBe(3);
    expect(markSlip(['a-c1'])).toBe(slips[0]);
    for (const slip of slips) expect(slip).not.toMatch(/á milli C/);
  });

  it('offers what is there at each place, and names the wrong place only when it is one', () => {
    for (const item of EVERY) {
      if (item.kind !== 'read') continue;
      item.peptide.forEach((amino, index) => expect(item.offered[index]).toContain(amino));
      const [first, second, third] = item.peptide.map(({ short }) => short);
      const slip = (fyrsta: string, onnur: string, thridja: string) =>
        readingSlip(item, { fyrsta, onnur, thridja });
      expect(slip(third, second, first)).toMatch(/^Þú last frá sýruendanum/);
      const other = item.offered[1].find(({ short }) => short !== second)!.short;
      expect(slip(first, other, third)).toMatch(/^Önnur amínósýran passar ekki/);
      expect(slip(other, other, third)).toMatch(/^Fleiri en ein/);
      expect(keyNames(item).map(({ short }) => short)).toEqual(
        [...new Set(item.offered.flat().map(({ short }) => short))].sort()
      );
    }
  });

  it('gives a drawn peptide the charge of its side chains', () => {
    const item = named('hledsla-peptids');
    if (item.kind !== 'choice' || !('drawn' in item)) throw new Error('not drawn');
    expect(rightText(item.id)).toBe(signed(chargeAtSeven(item.drawn!)));
  });

  const typed = EVERY.flatMap((item) => (item.kind === 'number' ? [item.number] : []));
  it.each(typed.map((item) => [item.id, item] as const))(
    '%s takes its own answer and refuses nothing, half and double',
    (_, { target, why }) => {
      const judge = (text: string) => judgeTarget(target, text);
      expect(judge(target.printed.text).right).toBe(true);
      expect(why).toContain(`= ${target.printed.text}.`);
      for (const wrong of [0, target.raw / 2, target.raw * 2])
        expect(judge(formatDecimal(wrong, 4)).right).toBe(false);
      for (const { value, text } of target.slips) {
        expect(judge(formatDecimal(value, 0)).right).toBe(false);
        expect(text).not.toContain(target.printed.text);
      }
    }
  );
});

describe('Umbrot og afmyndun', () => {
  /** What holds two side chains, from what they are. */
  const holds = ([a, b]: readonly [Amino, Amino]): HoldId => {
    if (a === CYS && b === CYS) return 'brennisteinn';
    const kinds = [a.class, b.class];
    if (kinds.includes('sur') && kinds.includes('basisk')) return 'salt';
    if (kinds.every((kind) => kind === 'oskautud')) return 'vatnsfaelin';
    return 'vetni';
  };
  it('asks for each of the four once, and is right about it', () => {
    const pairs = EVERY.flatMap((item) => (item.kind === 'pair' ? [item] : []));
    expect(pairs.map(({ answer }) => answer).sort()).toEqual([...HOLD_IDS].sort());
    for (const { pair, answer } of pairs) expect(holds(pair)).toBe(answer);
  });
  it('points a wrong pick at something to look for', () => {
    for (const id of HOLD_IDS) expect(HOLDS[id].slip).toMatch(/\?$/);
    for (const id of LEVEL_IDS) expect(LEVELS[id].look).toMatch(/\?$/);
  });
});
