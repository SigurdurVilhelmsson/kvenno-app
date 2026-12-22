import { describe, expect, it } from 'vitest';

import { PRACTICE_DRAWINGS } from '../data/skeletons';
import {
  BRANCH_CHOICES,
  EMPTY_PICK,
  PARENT_CHOICES,
  chainHint,
  explainName,
  isComplete,
  locantChoices,
  nameHint,
  nameParts,
  numberingHint,
  pickedName,
  wrongParts,
} from '../utils/nameTray';
import { locantText, locantsFrom, longestChains, nameSkeleton } from '../utils/skeleton';

/**
 * The name tray of "Lengsta keðjan" offers three rows of chips. These tests hold it to the
 * two things a tray must do: every practice name can be put together from it, and nothing
 * it says after a wrong first try gives the answer away.
 */

/** Each drawing with every longest chain a student could trace on it. */
const TRACED = PRACTICE_DRAWINGS.flatMap((drawing) =>
  longestChains(drawing.skeleton).map((chain) => {
    const named = nameSkeleton(drawing.skeleton, chain);
    const otherEnd = locantsFrom(drawing.skeleton, chain, named.numbered.at(-1)!);
    return { id: drawing.id, named, otherEnd };
  })
);
const cases = TRACED.map((traced) => [traced.id, traced] as const);

describe('the chips', () => {
  it.each(cases)('%s: the right parts spell the name', (_id, { named }) => {
    expect(pickedName(nameParts(named))).toBe(named.name);
  });

  it.each(cases)('%s: each right part is offered, once', (_id, { named, otherEnd }) => {
    const parts = nameParts(named);
    const numbers = locantChoices(named.groups[0].locants, otherEnd);
    expect(numbers.filter((option) => option === parts.locants)).toHaveLength(1);
    expect(BRANCH_CHOICES.filter((option) => option === parts.branch)).toHaveLength(1);
    expect(PARENT_CHOICES.filter((option) => option === parts.parent)).toHaveLength(1);
  });

  it.each(cases)('%s: four different rows of numbers, the other end among them', (_id, c) => {
    const numbers = locantChoices(c.named.groups[0].locants, c.otherEnd);
    expect(new Set(numbers).size).toBe(4);
    expect(numbers).toContain(locantText(c.otherEnd));
    // In rising order, so the right row's place says nothing about it.
    expect([...numbers].sort((a, b) => a.localeCompare(b, 'is', { numeric: true }))).toEqual(
      numbers
    );
    // No row holds a carbon that does not exist.
    for (const row of numbers) {
      for (const n of row.split(',').map(Number)) expect(n).toBeGreaterThanOrEqual(1);
    }
  });

  it('offers the slip of writing a repeated number once', () => {
    // 2,2-dímetýlbútan: "2" alone is the commonest wrong answer.
    expect(locantChoices([2, 2], [3, 3])).toContain('2');
  });

  it('knows when all three parts are picked', () => {
    expect(isComplete(EMPTY_PICK)).toBe(false);
    expect(isComplete({ locants: '2', branch: 'metýl', parent: null })).toBe(false);
    expect(isComplete({ locants: '2', branch: 'metýl', parent: 'bútan' })).toBe(true);
  });

  it('shows a part not picked yet as a blank', () => {
    expect(pickedName(EMPTY_PICK)).toBe('… - …  …');
    expect(pickedName({ locants: '2', branch: 'metýl', parent: null }, 'eyða')).toBe(
      '2-metýl eyða'
    );
  });
});

describe('the first verdict on a wrong name', () => {
  it.each(cases)('%s: says which part to look at, never the answer', (_id, { named }) => {
    const right = nameParts(named);
    const wrong = {
      locants: 'x',
      branch: 'x',
      parent: 'x',
    };
    expect(wrongParts(named, wrong)).toEqual(['parent', 'branch', 'locants']);
    const hint = nameHint(named, wrong);
    expect(hint).not.toContain(named.name);
    expect(hint).not.toContain(right.parent);
    expect(hint).not.toContain(`${right.locants}-`);
  });

  it('names only the part that is wrong', () => {
    const { named } = TRACED.find((t) => t.id === 't')!;
    const right = nameParts(named);
    expect(wrongParts(named, right)).toEqual([]);
    expect(wrongParts(named, { ...right, locants: '3' })).toEqual(['locants']);
    expect(nameHint(named, { ...right, locants: '3' })).toBe(
      'Talan segir við hvaða kolefni keðjunnar hliðarhópurinn er tengdur. Lestu hana af tölunum á myndinni.'
    );
    expect(nameHint(named, { ...right, parent: 'pentan' })).toMatch(/^Nafn keðjunnar/);
  });

  it('speaks of two side groups on one carbon only where there are several', () => {
    const one = TRACED.find((t) => t.id === 't')!.named;
    const two = TRACED.find((t) => t.id === 'cross')!.named;
    expect(nameHint(one, { ...nameParts(one), locants: 'x' })).not.toContain('sama kolefni');
    expect(nameHint(two, { ...nameParts(two), locants: 'x' })).toContain('sama kolefni');
  });
});

describe('the explanation of a name', () => {
  it('reads 2-metýlbútan off the drawing, part by part', () => {
    const { named, otherEnd } = TRACED.find((t) => t.id === 't')!;
    expect(explainName(named, otherEnd)).toBe(
      'Lengsta keðjan hefur 4 kolefni: bútan. Á henni er einn hliðarhópur með einu kolefni: ' +
        'metýl. Hann er tengdur við kolefni 2, talið frá þeim enda sem gefur lægri tölur ' +
        '(2, ekki 3).'
    );
  });

  it('says why a number is written twice, and only where one is', () => {
    const twice = 'Hver hliðarhópur fær sína tölu, svo að talan er skrifuð aftur.';
    const cross = TRACED.find((t) => t.id === 'cross')!;
    expect(explainName(cross.named, cross.otherEnd)).toContain(
      'Þeir eru báðir tengdir við kolefni 2, talið frá'
    );
    expect(explainName(cross.named, cross.otherEnd)).toContain(twice);
    // 2,2,4-trímetýlpentan: two of its three on one carbon.
    const gate = TRACED.find((t) => t.id === 'gate')!;
    expect(explainName(gate.named, gate.otherEnd)).toContain(twice);
    // 2,3-dímetýlpentan: no number is repeated.
    const steps = TRACED.find((t) => t.id === 'steps')!;
    expect(explainName(steps.named, steps.otherEnd)).not.toContain(twice);
    expect(explainName(steps.named, steps.otherEnd)).toContain(
      'Þeir eru tengdir við kolefni 2 og 3, talið frá'
    );
  });

  it.each(cases)('%s: gives both ends of the chain their numbers', (_id, { named, otherEnd }) => {
    const text = explainName(named, otherEnd);
    expect(text).toContain(
      `(${locantText(named.groups[0].locants)}, ekki ${locantText(otherEnd)})`
    );
    expect(text).toContain(named.parent);
  });
});

describe('what a wrong chain is told', () => {
  it('keeps the length back on the first try and gives it on the second', () => {
    const first = chainHint({ kind: 'chain', length: 3 }, 4, 1);
    const second = chainHint({ kind: 'chain', length: 3 }, 4, 2);
    expect(first).not.toMatch(/4/);
    expect(second).toContain('Lengsta keðjan hefur 4 kolefni.');
  });

  it('tells apart carbons that do not hang together, a fork and a single carbon', () => {
    expect(chainHint({ kind: 'apart' }, 5, 1)).toContain('hanga ekki öll saman');
    expect(chainHint({ kind: 'forked' }, 5, 1)).toContain('Keðja greinist ekki');
    expect(chainHint({ kind: 'chain', length: 1 }, 5, 1)).toContain('Þú merktir eitt kolefni');
  });
});

describe('what a wrong end is told', () => {
  it('states the rule and what the picked end gives', () => {
    expect(numberingHint([3], [2])).toBe(
      'Talið frá þessum enda er hliðarhópurinn tengdur við kolefni 3. ' +
        'Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.'
    );
  });

  it('adds the tie rule where both ends meet a branch at the same number', () => {
    // 2,2,4-trímetýlpentan: 2,4,4 from the wrong end.
    expect(numberingHint([2, 4, 4], [2, 2, 4])).toContain(
      'Þegar fyrsta talan er sú sama frá báðum endum ræður sú næsta.'
    );
    expect(numberingHint([3, 3], [2, 2])).not.toContain('ræður sú næsta');
  });
});
