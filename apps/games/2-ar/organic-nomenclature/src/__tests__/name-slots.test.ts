/**
 * The naming practices' three steps as rules: what counts as the chain or ring, which
 * numbering is right, which chips a name is built from and what a wrong pick is told.
 * Every expectation is read off a structure; nothing here stores a name the engine made.
 */
import { describe, expect, it } from 'vitest';

import { nameMolecule, numberingsOf } from '@shared/engine/iupac';
import { sideGroupsOf } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { describeCarbon, listed } from '@shared/engine/moleculeWords';

import { PRACTICES } from '../data/naming-practice';
import {
  NO_NUMBER,
  baseOf,
  bondCount,
  bondWords,
  bondsUnder,
  chipLabel,
  describeMarked,
  describeNumbered,
  emptyPicks,
  explainName,
  firstEmpty,
  hyphensBefore,
  isComplete,
  isRightOrder,
  locantsUnder,
  nameHint,
  numberingStatus,
  orderFrom,
  orderHint,
  orderStatus,
  parentHint,
  pickedName,
  secondsOf,
  isRightName,
  isRightPick,
  ringOneNote,
  slipsOf,
  startsOf,
  traceParent,
  trayFor,
} from '../utils/nameSlots';

const read = (smiles: string) => {
  const mol = parseSmiles(smiles);
  const named = nameMolecule(mol);
  const parent = named.parents[0];
  const order = numberingsOf(mol, parent)[0];
  const tray = trayFor(mol, parent, named.parts);
  return { mol, named, parent, order, tray, rights: tray.slots.map((slot) => slot.right) };
};

/** 4-etýl-2-metýlhexan, 4-etýl-2,2-dímetýlhexan, metýlhringpentan, 1-etýl-3-metýlhringhexan,
 *  3-hringbútýlhexan and 3-etýl-5-metýlheptan. */
const TWO_KINDS = 'CC(C)CC(CC)CC';
const DOUBLED = 'CC(C)(C)CC(CC)CC';
const ONE_ON_RING = 'CC1CCCC1';
const TWO_ON_RING = 'CCC1CC(C)CCC1';
const RING_AS_GROUP = 'CCCC(C1CCC1)CC';
const ALPHABET_TIE = 'CCC(C)CC(CC)CC';

describe('step 1: the chain or ring a name is built on', () => {
  it('takes every parent the engine found, and nothing else', () => {
    const { mol, named } = read(TWO_KINDS);
    expect(named.parents.length).toBeGreaterThan(1);
    for (const parent of named.parents) {
      expect(traceParent(mol, named.parents, new Set(parent.atoms)).kind).toBe('right');
    }
    const short = new Set(named.parents[0].atoms.slice(0, 4));
    expect(traceParent(mol, named.parents, short)).toEqual({ kind: 'short', length: 4 });
  });

  it('tells carbons that do not hang together from a fork', () => {
    const { mol, named } = read(TWO_KINDS);
    // C0 and C8 are five bonds apart; C1 is bonded to C0, C2 and C3.
    expect(traceParent(mol, named.parents, new Set([0, 8])).kind).toBe('apart');
    expect(traceParent(mol, named.parents, new Set([0, 1, 2, 3])).kind).toBe('forked');
    expect(traceParent(mol, named.parents, new Set()).kind).toBe('other');
  });

  it('wants the ring where the ring is the larger', () => {
    const { mol, named, parent } = read(TWO_ON_RING);
    expect(parent.kind).toBe('ring');
    // The ethyl group and the ring carbon it hangs on: a chain of three.
    expect(traceParent(mol, named.parents, new Set([0, 1, 2])).kind).toBe('ring-wanted');
    expect(traceParent(mol, named.parents, new Set([...parent.atoms, 1])).kind).toBe('ring-extra');
    expect(traceParent(mol, named.parents, new Set(parent.atoms)).kind).toBe('right');
  });

  it('wants the chain where the chain is the longer', () => {
    const { mol, named, parent } = read(RING_AS_GROUP);
    expect(parent.kind).toBe('chain');
    const [ring] = mol.rings;
    expect(traceParent(mol, named.parents, new Set(ring))).toEqual({
      kind: 'chain-wanted',
      ring: 4,
    });
  });

  it('gives a size only from the second try on, and never names the carbons', () => {
    const { mol, named, parent } = read(TWO_ON_RING);
    const trace = traceParent(mol, named.parents, new Set([0, 1, 2]));
    const first = parentHint(trace, parent, 1);
    const second = parentHint(trace, parent, 2);
    expect(first).not.toMatch(/\d/);
    expect(second.startsWith(first)).toBe(true);
    expect(second).toContain('Hringurinn hefur 6 kolefni');

    const chain = read(TWO_KINDS);
    const short = traceParent(chain.mol, chain.named.parents, new Set([0, 1, 3]));
    expect(parentHint(short, chain.parent, 1)).not.toContain('6');
    expect(parentHint(short, chain.parent, 2)).toContain('Lengsta keðjan hefur 6 kolefni.');
    const ringMarked = read(RING_AS_GROUP);
    const wrong = traceParent(
      ringMarked.mol,
      ringMarked.named.parents,
      new Set(ringMarked.mol.rings[0])
    );
    expect(parentHint(wrong, ringMarked.parent, 1)).not.toMatch(/\d/);
    expect(parentHint(wrong, ringMarked.parent, 2)).toContain('4 kolefni en lengsta keðjan 6');
  });
});

describe('step 2: numbering', () => {
  it('numbers a chain from either end and from nowhere else', () => {
    const { parent } = read(TWO_KINDS);
    const [a, b] = startsOf(parent);
    expect(orderFrom(parent, a)).toEqual(parent.atoms);
    expect(orderFrom(parent, b)).toEqual([...parent.atoms].reverse());
    expect(orderFrom(parent, parent.atoms[2])).toBeNull();
    expect(secondsOf(parent, a)).toEqual([]);
  });

  it('numbers a ring from any carbon, towards either neighbour', () => {
    const { parent } = read(TWO_ON_RING);
    expect(startsOf(parent)).toHaveLength(6);
    for (const first of parent.atoms) {
      expect(orderFrom(parent, first)).toBeNull();
      const [next, back] = secondsOf(parent, first);
      for (const second of [next, back]) {
        const order = orderFrom(parent, first, second) as number[];
        expect(order[0]).toBe(first);
        expect(order[1]).toBe(second);
        expect([...order].sort()).toEqual([...parent.atoms].sort());
      }
      expect(orderFrom(parent, first, first)).toBeNull();
    }
  });

  it('takes the engine\u2019s numbering alone as right', () => {
    for (const smiles of [TWO_KINDS, DOUBLED, TWO_ON_RING, ALPHABET_TIE, RING_AS_GROUP]) {
      const { mol, parent } = read(smiles);
      const right = numberingsOf(mol, parent);
      const tried: number[][] = [];
      for (const first of startsOf(parent)) {
        if (parent.kind === 'chain') tried.push(orderFrom(parent, first) as number[]);
        else
          for (const s of secondsOf(parent, first))
            tried.push(orderFrom(parent, first, s) as number[]);
      }
      const accepted = tried.filter((order) => isRightOrder(mol, parent, order));
      expect(accepted.length, smiles).toBe(right.length);
      expect(accepted.length, smiles).toBeGreaterThan(0);
      expect(accepted.length, smiles).toBeLessThan(tried.length);
    }
  });

  it('says where the side groups land, and which rule decides', () => {
    const { mol, parent, order } = read(TWO_KINDS);
    const groups = sideGroupsOf(mol, parent);
    expect(locantsUnder(groups, order)).toEqual([2, 4]);
    const wrong = [...order].reverse();
    expect(locantsUnder(groups, wrong)).toEqual([3, 5]);
    expect(orderStatus(parent, [3, 5])).toBe(
      'Talið frá þessum enda eru hliðarhóparnir tengdir við kolefni 3 og 5.'
    );
    expect(orderHint(mol, parent, wrong)).toContain('lægstu mögulegu tölur');
    expect(orderHint(mol, parent, wrong)).not.toContain('2 og 4');
  });

  it('names the alphabet where both ends give the same numbers', () => {
    const { mol, parent, order } = read(ALPHABET_TIE);
    const groups = sideGroupsOf(mol, parent);
    const wrong = [...order].reverse();
    expect(locantsUnder(groups, wrong)).toEqual(locantsUnder(groups, order));
    expect(orderHint(mol, parent, wrong)).toContain('framar í stafrófinu');
  });

  it('says a ring starts on a carbon with a side group', () => {
    const { mol, parent } = read(TWO_ON_RING);
    const groups = sideGroupsOf(mol, parent);
    const bare = parent.atoms.find((id) => groups.every((group) => group.at !== id)) as number;
    const order = orderFrom(parent, bare, secondsOf(parent, bare)[0]) as number[];
    expect(orderHint(mol, parent, order)).toBe(
      'Kolefni 1 í hring er alltaf kolefni sem hliðarhópur er tengdur við.'
    );
    expect(orderStatus(parent, [1, 5])).toContain('Með þessari númerun');
  });
});

describe('step 3: the name in slots', () => {
  it('has a number slot in front of every side group, a stem and an ending', () => {
    expect(read(TWO_KINDS).tray.slots).toEqual([
      { kind: 'locants', right: '4' },
      { kind: 'group', right: 'etýl' },
      { kind: 'locants', right: '2' },
      { kind: 'group', right: 'metýl' },
      { kind: 'stem', right: 'hex' },
      { kind: 'ending', right: 'an' },
    ]);
    expect(read(ONE_ON_RING).tray.slots).toEqual([
      { kind: 'locants', right: NO_NUMBER },
      { kind: 'group', right: 'metýl' },
      { kind: 'stem', right: 'hringpent' },
      { kind: 'ending', right: 'an' },
    ]);
  });

  it('builds the engine\u2019s own name from the right picks', () => {
    for (const smiles of [
      TWO_KINDS,
      DOUBLED,
      ONE_ON_RING,
      TWO_ON_RING,
      RING_AS_GROUP,
      ALPHABET_TIE,
    ]) {
      const { named, tray, rights } = read(smiles);
      expect(pickedName(tray.slots, rights), smiles).toBe(named.name);
      expect(isComplete(rights)).toBe(true);
      expect(slipsOf(tray.slots, rights)).toEqual([]);
    }
  });

  it('offers the right chip in every slot, once, with at least two others', () => {
    for (const smiles of [
      TWO_KINDS,
      DOUBLED,
      ONE_ON_RING,
      TWO_ON_RING,
      RING_AS_GROUP,
      ALPHABET_TIE,
    ]) {
      const { tray } = read(smiles);
      tray.slots.forEach((slot, index) => {
        const chips = tray.chips[index];
        expect(
          chips.filter((chip) => chip === slot.right),
          `${smiles} ${index}`
        ).toHaveLength(1);
        expect(new Set(chips).size, `${smiles} ${index}`).toBe(chips.length);
        expect(chips.length, `${smiles} ${index}`).toBeGreaterThanOrEqual(3);
        expect(chips.length, `${smiles} ${index}`).toBeLessThanOrEqual(6);
      });
    }
  });

  it('offers the numbers the other end gives, and no number only on a ring', () => {
    const chain = read(TWO_KINDS);
    expect(chain.tray.chips[0]).toEqual(['3', '4', '5']);
    expect(chain.tray.chips[2]).toEqual(['2', '3', '5']);
    expect(chain.tray.chips.flat()).not.toContain(NO_NUMBER);
    const doubled = read(DOUBLED);
    // 2,2-dímetýl: the number written once, and what the other end gives.
    expect(doubled.tray.chips[2]).toEqual(['2', '2,2', '5,5']);
    const ring = read(ONE_ON_RING);
    expect(ring.tray.chips[0]).toEqual([NO_NUMBER, '1', '2']);
    expect(chipLabel(NO_NUMBER)).toBe('engin tala');
    expect(chipLabel('2,2')).toBe('2,2');
  });

  it('offers side groups by size, the counted ones beside the single', () => {
    expect(read(DOUBLED).tray.chips[1]).toEqual(['metýl', 'dímetýl', 'etýl']);
    expect(read(RING_AS_GROUP).tray.chips[1]).toEqual([
      'metýl',
      'dímetýl',
      'etýl',
      'bútýl',
      'hringbútýl',
    ]);
    expect(baseOf('trímetýl')).toBe('metýl');
    expect(baseOf('hringbútýl')).toBe('hringbútýl');
    expect(baseOf('pentýl')).toBe('pentýl');
  });

  it('offers ring against chain where the molecule has a ring', () => {
    expect(read(TWO_KINDS).tray.chips[4]).toEqual(['pent', 'hex', 'hept']);
    expect(read(ONE_ON_RING).tray.chips[2]).toEqual(['pent', 'hringbút', 'hringpent', 'hringhex']);
    expect(read(RING_AS_GROUP).tray.chips[2]).toEqual(['pent', 'hex', 'hept', 'hringbút']);
    expect(read(TWO_KINDS).tray.chips[5]).toEqual(['an', 'en', 'ýn']);
  });

  it('shows a blank for a slot not yet filled', () => {
    const { tray } = read(TWO_KINDS);
    const picks = emptyPicks(tray.slots);
    expect(firstEmpty(picks)).toBe(0);
    expect(isComplete(picks)).toBe(false);
    picks[0] = '4';
    picks[1] = 'etýl';
    expect(firstEmpty(picks)).toBe(2);
    expect(pickedName(tray.slots, picks)).toBe('4-etýl-…-………');
  });

  const withPick = (rights: string[], index: number, pick: string) =>
    rights.map((right, k) => (k === index ? pick : right));

  it('names each slip, and a hint never holds the part it is about', () => {
    const chain = read(TWO_KINDS);
    const { slots } = chain.tray;
    expect(slipsOf(slots, withPick(chain.rights, 4, 'hept'))).toEqual(['stem']);
    expect(slipsOf(slots, withPick(chain.rights, 5, 'en'))).toEqual(['ending']);
    expect(slipsOf(slots, withPick(chain.rights, 3, 'dímetýl'))).toEqual(['multiplier']);
    expect(slipsOf(slots, withPick(chain.rights, 3, 'própýl'))).toEqual(['group']);
    expect(slipsOf(slots, withPick(chain.rights, 0, '3'))).toEqual(['numbers']);
    expect(slipsOf(slots, ['2', 'metýl', '4', 'etýl', 'hex', 'an'])).toEqual(['order']);
    expect(slipsOf(slots, ['2', 'metýl', '4', 'etýl', 'hept', 'an'])).toEqual(['stem', 'order']);

    const doubled = read(DOUBLED);
    expect(slipsOf(doubled.tray.slots, withPick(doubled.rights, 2, '2'))).toEqual(['number-each']);

    const ring = read(ONE_ON_RING);
    expect(slipsOf(ring.tray.slots, withPick(ring.rights, 0, '1'))).toEqual(['no-number']);
    expect(slipsOf(ring.tray.slots, withPick(ring.rights, 2, 'pent'))).toEqual(['ring-or-chain']);
    expect(slipsOf(ring.tray.slots, withPick(ring.rights, 2, 'hringhex'))).toEqual(['stem']);

    const two = read(TWO_ON_RING);
    expect(slipsOf(two.tray.slots, withPick(two.rights, 0, NO_NUMBER))).toEqual(['number-missing']);

    for (const item of [chain, doubled, ring, two, read(RING_AS_GROUP)]) {
      item.tray.slots.forEach((slot, index) => {
        for (const chip of item.tray.chips[index]) {
          if (chip === slot.right) continue;
          const hint = nameHint(item.parent, item.tray.slots, withPick(item.rights, index, chip));
          expect(hint.length, `${item.named.name} ${index} ${chip}`).toBeGreaterThan(20);
          expect(hint, `${item.named.name} ${index} ${chip}`).not.toContain(item.named.name);
          // The key to the side groups lists several by name; a chain or ring is never named.
          if (slot.kind === 'stem') {
            expect(hint, `${item.named.name} ${index} ${chip}`).not.toContain(slot.right);
          }
        }
      });
    }
  });

  it('gives at most two things to look at', () => {
    const chain = read(TWO_KINDS);
    const all = ['3', 'dímetýl', '5', 'própýl', 'hept', 'en'];
    expect(slipsOf(chain.tray.slots, all)).toEqual(['stem', 'ending', 'group']);
    const hint = nameHint(chain.parent, chain.tray.slots, all);
    expect(hint).toContain('lengstu keðjunni');
    expect(hint).toContain('Endingin');
    expect(hint).not.toContain('Nafn hliðarhóps');
  });

  it('explains the right name from the structure', () => {
    const chain = read(DOUBLED);
    expect(explainName(chain.mol, chain.parent, chain.named.parts)).toBe(
      'Lengsta keðjan hefur 6 kolefni: hexan. Hliðarhóparnir eru 4-etýl og 2,2-dímetýl, taldir upp í stafrófsröð (e og m). Dí- og trí- ráða ekki röðinni.'
    );
    const ring = read(ONE_ON_RING);
    expect(explainName(ring.mol, ring.parent, ring.named.parts)).toBe(
      'Nafnið er byggt á hringnum, sem hefur 5 kolefni: hringpentan. Hliðarhópurinn er metýl. Einn hliðarhópur á hring þarf enga tölu, því að allir staðir á hringnum eru eins.'
    );
    const group = read(RING_AS_GROUP);
    expect(explainName(group.mol, group.parent, group.named.parts)).toBe(
      'Lengsta keðjan hefur 6 kolefni, fleiri en hringurinn (4): hexan. Hringurinn er því hliðarhópur. Hliðarhópurinn er 3-hringbútýl.'
    );
  });
});

describe('the name as the slots show it', () => {
  /** The slots written out as the screen writes them: a hyphen where one is due. */
  const written = (slots: Parameters<typeof hyphensBefore>[0], picks: (string | null)[]) => {
    const hyphens = hyphensBefore(slots, picks);
    return slots.map((_, i) => (hyphens[i] ? '-' : '') + (picks[i] ?? '…')).join('');
  };

  it('puts a hyphen between a number and a letter, and nowhere else', () => {
    const { tray, rights } = read(TWO_KINDS);
    expect(tray.slots.map((slot) => slot.kind)).toEqual([
      'locants',
      'group',
      'locants',
      'group',
      'stem',
      'ending',
    ]);
    expect(hyphensBefore(tray.slots, rights)).toEqual([false, true, true, true, false, false]);
    // The same places before anything is picked, so the row does not jump as it fills.
    expect(hyphensBefore(tray.slots, emptyPicks(tray.slots))).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
    ]);
  });

  it('writes no hyphen around a number slot answered with no number', () => {
    const { tray, rights } = read(ONE_ON_RING);
    expect(rights[0]).toBe(NO_NUMBER);
    expect(hyphensBefore(tray.slots, rights)).toEqual([false, false, false, false]);
    // A number picked there by mistake is written with its hyphen.
    expect(hyphensBefore(tray.slots, ['1', ...rights.slice(1)])).toEqual([
      false,
      true,
      false,
      false,
    ]);
    // In the middle of a name the letters on either side then meet with no hyphen.
    const two = read(TWO_KINDS);
    const picks = two.rights.map((right, i) => (i === 2 ? NO_NUMBER : right));
    expect(written(two.tray.slots, picks)).toBe('4-etýlmetýlhexan');
  });

  it('writes every practice molecule as the engine joins its name', () => {
    for (const practice of Object.values(PRACTICES)) {
      for (const mol of [practice.predict, ...practice.molecules]) {
        const named = nameMolecule(mol);
        const tray = trayFor(mol, named.parents[0], named.parts);
        expect(
          written(
            tray.slots,
            tray.slots.map((slot) => slot.right)
          )
        ).toBe(named.name);
      }
    }
  });
});

describe('for a screen reader', () => {
  it('reads the marked drawing before it is numbered, without a part of the name', () => {
    const ring = read(TWO_ON_RING);
    const text = describeMarked(ring.mol, ring.parent);
    expect(text).toBe(
      'Hringurinn er merktur, 6 kolefni. Hliðarhópur með tveimur kolefnum er tengdur við hringinn. Hliðarhópur með einu kolefni er tengdur við hringinn.'
    );
    // That it is a ring the student has just found; the stem and the side groups' names
    // are still to come.
    for (const part of ring.named.parts) {
      if (part.kind !== 'locants' && part.kind !== 'ring') expect(text).not.toContain(part.text);
    }
    // No carbon is numbered yet, so the text gives no position either.
    expect(text).not.toMatch(/kolefni [1-9]\b(?! kolefni)/);

    const chain = read(RING_AS_GROUP);
    expect(describeMarked(chain.mol, chain.parent)).toBe(
      'Lengsta keðjan er merkt, 6 kolefni. Hringur með fjórum kolefnum er tengdur við keðjuna.'
    );
  });

  it('reads a carbon and the numbered drawing without a part of the name', () => {
    const { mol, parent, order, named } = read(TWO_ON_RING);
    expect(describeCarbon(mol, 0)).toBe('Kolefni 1 af 9. Tengist kolefni 2.');
    expect(describeCarbon(mol, 2, 1)).toBe('Kolefni 3 af 9. Tengist kolefnum 2, 4 og 9. Númer 1.');
    const text = describeNumbered(mol, parent, order);
    expect(text).toBe(
      'Hringurinn er merktur og númeraður, 6 kolefni. Hliðarhópur með tveimur kolefnum er tengdur við kolefni 1. Hliðarhópur með einu kolefni er tengdur við kolefni 3.'
    );
    for (const part of named.parts) {
      if (part.kind !== 'locants') expect(text).not.toContain(part.text);
    }
    expect(listed([2])).toBe('2');
    expect(listed(['a', 'b', 'c'])).toBe('a, b og c');
  });
});

/** 3-etýlpent-1-en, 2-metýlhex-3-en, 4,4-dímetýlpent-2-ýn, 3-metýlhexa-1,4-díen,
 *  hex-1-en-3-ýn, 3-metýlhringhexen, 1,4-dímetýlbensen and 4-fenýlheptan. */
const ENE = 'C=CC(CC)CC';
const ENE_TIE = 'CC(C)C=CCC';
const YNE = 'CC#CC(C)(C)C';
const DIENE = 'C=CC(C)C=CC';
const ENYNE = 'C=CC#CCC';
const RING_ENE = 'CC1C=CCCC1';
const XYLENE = 'Cc1ccc(C)cc1';
const PHENYL_GROUP = 'CCCC(c1ccccc1)CCC';

describe('double and triple bonds, and benzene', () => {
  const withPick = (rights: string[], index: number, pick: string) =>
    rights.map((right, k) => (k === index ? pick : right));

  it('counts the bonds a name must hold, and never a benzene ring`s', () => {
    expect(bondCount(read(ENE).mol)).toEqual({ double: 1, triple: 0 });
    expect(bondCount(read(DIENE).mol)).toEqual({ double: 2, triple: 0 });
    expect(bondCount(read(ENYNE).mol)).toEqual({ double: 1, triple: 1 });
    expect(bondCount(read(XYLENE).mol)).toEqual({ double: 0, triple: 0 });
    expect(bondCount(read(PHENYL_GROUP).mol)).toEqual({ double: 0, triple: 0 });
    expect(bondWords({ double: 0, triple: 0 })).toBeNull();
    expect(bondWords({ double: 1, triple: 0 })?.nom).toBe('tvítengið');
    expect(bondWords({ double: 2, triple: 0 })?.nom).toBe('tvítengin');
    expect(bondWords({ double: 0, triple: 1 })?.nom).toBe('þrítengið');
    expect(bondWords({ double: 1, triple: 1 })).toEqual({
      nom: 'tvítengið og þrítengið',
      dat: 'tvítenginu og þrítenginu',
      plural: true,
    });
  });

  it('refuses a chain as long as the right one that leaves the double bond out', () => {
    const { mol, named, parent } = read(ENE);
    // The two ethyl arms: five carbons in a row, and the double bond hangs outside them.
    const arms = mol.atoms.map((_, id) => id).filter((id) => id >= 2);
    expect(arms).toHaveLength(parent.atoms.length);
    const trace = traceParent(mol, named.parents, new Set(arms));
    expect(trace.kind).toBe('bond-out');
    const bonds = bondCount(mol);
    const first = parentHint(trace, parent, 1, bonds);
    expect(first).toBe(
      'Tvítengið er ekki í keðjunni sem þú merktir. Nafnið er byggt á lengstu keðjunni sem tvítengið er í.'
    );
    expect(parentHint(trace, parent, 2, bonds)).toBe(`${first} Hún hefur 5 kolefni.`);
    // Too short a chain is told the length of the chain the bond is in, from the second try.
    const short = traceParent(mol, named.parents, new Set([0, 1, 2]));
    expect(parentHint(short, parent, 1, bonds)).not.toContain('5');
    expect(parentHint(short, parent, 2, bonds)).toContain(
      'Lengsta keðjan sem tvítengið er í hefur 5 kolefni.'
    );
  });

  it('wants both bonds in the chain where there are two', () => {
    // 3-etýlpenta-1,4-díen: the ethyl arm makes a chain as long with one double bond in it.
    const mol = parseSmiles('C=CC(CC)C=C');
    const named = nameMolecule(mol);
    const parent = named.parents[0];
    const outside = mol.atoms.map((_, id) => id).filter((id) => !parent.atoms.includes(id));
    const marked = new Set([...parent.atoms.slice(0, 3), ...outside]);
    expect(marked.size).toBe(parent.atoms.length);
    const trace = traceParent(mol, named.parents, marked);
    expect(trace.kind).toBe('bond-out');
    expect(parentHint(trace, parent, 1, bondCount(mol))).toBe(
      'Tvítengin eru ekki bæði í keðjunni sem þú merktir. Nafnið er byggt á lengstu keðjunni sem tvítengin eru í.'
    );
  });

  it('lets the bond decide the numbering before the side groups', () => {
    const { mol, parent, order } = read(ENE);
    expect(bondsUnder(mol, parent, order)).toEqual([{ order: 2, low: 1, high: 2 }]);
    const wrong = [...order].reverse();
    expect(isRightOrder(mol, parent, wrong)).toBe(false);
    expect(numberingStatus(mol, parent, wrong)).toBe(
      'Talið frá þessum enda er tvítengið á milli kolefna 4 og 5, og hliðarhópurinn er tengdur við kolefni 3.'
    );
    expect(orderHint(mol, parent, wrong)).toBe(
      'Talið frá þessum enda er tvítengið á milli kolefna 4 og 5. Keðjan er númeruð þannig að tvítengið fái lægstu mögulegu tölu.'
    );
    // The hint never says which number the bond gets from the right end.
    expect(orderHint(mol, parent, wrong)).not.toContain('1 og 2');

    const yne = read(YNE);
    expect(orderHint(yne.mol, yne.parent, [...yne.order].reverse())).toContain(
      'þannig að þrítengið fái lægstu mögulegu tölu.'
    );
    const diene = read(DIENE);
    expect(orderHint(diene.mol, diene.parent, [...diene.order].reverse())).toBe(
      'Talið frá þessum enda eru tvítengin á milli kolefna 2 og 3 og kolefna 5 og 6. Keðjan er númeruð þannig að tvítengin fái lægstu mögulegu tölur.'
    );
  });

  it('turns to the side groups where the bond gets one number from both ends', () => {
    const { mol, parent, order } = read(ENE_TIE);
    const wrong = [...order].reverse();
    expect(bondsUnder(mol, parent, wrong)).toEqual(bondsUnder(mol, parent, order));
    expect(orderHint(mol, parent, wrong)).toBe(
      'Tvítengið fær sömu tölu frá báðum endum, svo að hliðarhóparnir ráða. Talið frá þessum enda er hliðarhópurinn tengdur við kolefni 5. Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.'
    );
  });

  it('counts a ring across its double bond', () => {
    const { mol, parent, order } = read(RING_ENE);
    expect(bondsUnder(mol, parent, order)).toEqual([{ order: 2, low: 1, high: 2 }]);
    // Every numbering that does not put the bond between 1 and 2 is told the same rule.
    for (const first of startsOf(parent)) {
      for (const second of secondsOf(parent, first)) {
        const tried = orderFrom(parent, first, second) as number[];
        const [bond] = bondsUnder(mol, parent, tried);
        if (bond.low === 1 && bond.high === 2) continue;
        expect(orderHint(mol, parent, tried), `${first},${second}`).toContain(
          'Í hring með tvítengi er talið yfir tvítengið: kolefnin tvö við það eru númer 1 og 2.'
        );
      }
    }
    // Across the bond the wrong way round: the side group is what is left to decide.
    const other = orderFrom(parent, order[1], order[0]) as number[];
    expect(bondsUnder(mol, parent, other)).toEqual([{ order: 2, low: 1, high: 2 }]);
    expect(isRightOrder(mol, parent, other)).toBe(false);
    expect(orderHint(mol, parent, other)).toContain(
      'Kolefnin við tvítengið eru númer 1 og 2 á báða vegu, svo að hliðarhóparnir ráða.'
    );
  });

  it('gives a bond`s number a slot of its own, in front of the ending', () => {
    const ene = read(ENE);
    expect(ene.tray.slots.map((slot) => [slot.kind, slot.right, slot.bond ?? false])).toEqual([
      ['locants', '3', false],
      ['group', 'etýl', false],
      ['stem', 'pent', false],
      ['locants', '1', true],
      ['ending', 'en', false],
    ]);
    const enyne = read(ENYNE);
    expect(enyne.rights).toEqual(['hex', '1', 'en', '3', 'ýn']);
    expect(enyne.tray.slots.filter((slot) => slot.bond)).toHaveLength(2);
    // Two double bonds: the stem takes an a, in the right chip and in every other.
    const diene = read(DIENE);
    expect(diene.rights).toEqual(['3', 'metýl', 'hexa', '1,4', 'díen']);
    expect(diene.tray.chips[2].every((chip) => chip.endsWith('a'))).toBe(true);
    // A ring's double bond is between 1 and 2 and gets no number: the slot is still asked.
    const ring = read(RING_ENE);
    expect(ring.rights).toEqual(['3', 'metýl', 'hringhex', NO_NUMBER, 'en']);
    expect(ring.tray.slots[3].bond).toBe(true);
    expect(ring.tray.chips[3]).toContain('1');
    // Every bond slot offers no number, so a missing number is a slip a student can make.
    for (const item of [ene, enyne, diene, ring, read(YNE)]) {
      item.tray.slots.forEach((slot, index) => {
        if (slot.bond) expect(item.tray.chips[index], item.named.name).toContain(NO_NUMBER);
        if (slot.kind === 'ending') {
          expect(item.tray.chips[index], item.named.name).toEqual(['an', 'en', 'díen', 'ýn']);
        }
      });
    }
  });

  it('names each slip with a bond`s number', () => {
    const ene = read(ENE);
    expect(slipsOf(ene.tray.slots, withPick(ene.rights, 3, NO_NUMBER))).toEqual([
      'bond-number-missing',
    ]);
    expect(slipsOf(ene.tray.slots, withPick(ene.rights, 3, '2'))).toEqual(['bond-numbers']);
    expect(slipsOf(ene.tray.slots, withPick(ene.rights, 4, 'an'))).toEqual(['ending']);
    const diene = read(DIENE);
    expect(slipsOf(diene.tray.slots, withPick(diene.rights, 3, '1'))).toEqual(['bond-number-each']);
    const ring = read(RING_ENE);
    // A 1 written out in a ring is right too (Siggi, 2026-12-25); any other number is a slip.
    expect(ring.tray.chips[3]).toContain('1');
    expect(slipsOf(ring.tray.slots, withPick(ring.rights, 3, '1'))).toEqual([]);
    const other = ring.tray.chips[3].find((chip) => chip !== NO_NUMBER && chip !== '1')!;
    expect(nameHint(ring.parent, ring.tray.slots, withPick(ring.rights, 3, other))).toBe(
      'Talan framan við endinguna segir hvar tvítengið er. Í hring er það alltaf á milli kolefna 1 og 2.'
    );
    // On a ring with a double bond the places differ, so the side group does get a number.
    expect(nameHint(ring.parent, ring.tray.slots, withPick(ring.rights, 0, NO_NUMBER))).toBe(
      'Í hring með tvítengi eru staðirnir ekki allir eins, svo að hliðarhópurinn fær tölu. Lestu hana af tölunum á myndinni.'
    );
  });

  it('counts a ring`s name with the 1 written out, and says that it may stand there', () => {
    // Every ring whose double bond or main group is at 1, as the practices pose them.
    const posed = (['groups', 'rings', 'bonds', 'benzene', 'alcohols', 'acids'] as const).flatMap(
      (id) => [...PRACTICES[id].molecules]
    );
    const written: string[] = [];
    for (const mol of posed) {
      const named = nameMolecule(mol);
      const { slots, chips } = trayFor(mol, named.parents[0], named.parts);
      const rights = slots.map((slot) => slot.right);
      expect(isRightName(slots, rights), named.name).toBe(true);
      expect(ringOneNote(slots, rights), named.name).toBe('');
      const index = slots.findIndex((slot) => slot.also !== undefined);
      if (index < 0) continue;
      expect(chips[index], named.name).toContain('1');
      const picks = withPick(rights, index, '1');
      expect(isRightName(slots, picks), named.name).toBe(true);
      expect(slipsOf(slots, picks), named.name).toEqual([]);
      written.push(pickedName(slots, picks));
      expect(ringOneNote(slots, picks)).toBe(
        `Líka má skrifa töluna 1, eins og þú gerðir: ${pickedName(slots, picks)}.`
      );
    }
    expect(written).toEqual(['3-metýlhringhex-1-en', '2-metýlhringpentan-1-on']);
  });

  it('keeps a 1 wrong where the ring has one side group, and on benzene', () => {
    for (const smiles of ['CC1CCCC1', 'CCc1ccccc1']) {
      const { tray, rights } = read(smiles);
      expect(rights[0], smiles).toBe(NO_NUMBER);
      expect(isRightName(tray.slots, withPick(rights, 0, '1')), smiles).toBe(false);
      expect(
        tray.slots.every((slot) => slot.also === undefined),
        smiles
      ).toBe(true);
    }
  });

  it('names benzene as the ring with its own name, and fenýl as its side group', () => {
    const xylene = read(XYLENE);
    expect(xylene.rights).toEqual(['1,4', 'dímetýl', 'bensen']);
    expect(xylene.tray.chips[2]).toEqual(['hex', 'hringhex', 'bensen']);
    for (const wrong of ['hex', 'hringhex']) {
      expect(slipsOf(xylene.tray.slots, withPick(xylene.rights, 2, wrong))).toEqual(['benzene']);
      const hint = nameHint(xylene.parent, xylene.tray.slots, withPick(xylene.rights, 2, wrong));
      expect(hint).toContain('tvítengi og eintengi til skiptis');
      expect(hint).not.toContain('bensen');
    }
    const group = read(PHENYL_GROUP);
    expect(group.rights).toEqual(['4', 'fenýl', 'hept', 'an']);
    expect(group.tray.chips[1]).toContain('hringhexýl');
    const hint = nameHint(group.parent, group.tray.slots, withPick(group.rights, 1, 'hringhexýl'));
    expect(hint).toContain('Bensenhringur sem hliðarhópur á sitt eigið nafn.');
    expect(hint).not.toContain('fenýl');
  });

  it('never puts the name, the stem or a bond`s number in a first hint', () => {
    for (const id of ['bonds', 'benzene'] as const) {
      for (const mol of PRACTICES[id].molecules) {
        const named = nameMolecule(mol);
        const parent = named.parents[0];
        const tray = trayFor(mol, parent, named.parts);
        const rights = tray.slots.map((slot) => slot.right);
        tray.slots.forEach((slot, index) => {
          for (const chip of tray.chips[index]) {
            if (isRightPick(slot, chip)) continue;
            const hint = nameHint(parent, tray.slots, withPick(rights, index, chip));
            const where = `${named.name} ${index} ${chipLabel(chip)}`;
            expect(hint.length, where).toBeGreaterThan(20);
            expect(hint, where).not.toContain(named.name);
            if (slot.kind === 'stem') expect(hint, where).not.toContain(slot.right);
            if (slot.bond && slot.right !== NO_NUMBER) {
              expect(hint, where).not.toMatch(/\d/);
            }
          }
        });
      }
    }
  });

  it('explains the right name from the bonds', () => {
    const say = (smiles: string) => {
      const item = read(smiles);
      return explainName(item.mol, item.parent, item.named.parts);
    };
    expect(say(ENE)).toBe(
      'Lengsta keðjan sem tvítengið er í hefur 5 kolefni: pent-1-en. Tvítengið er á milli kolefna 1 og 2: það fær lægri töluna, 1, og endinguna -en. Hliðarhópurinn er 3-etýl.'
    );
    expect(say(YNE)).toBe(
      'Lengsta keðjan sem þrítengið er í hefur 5 kolefni: pent-2-ýn. Þrítengið er á milli kolefna 2 og 3: það fær lægri töluna, 2, og endinguna -ýn. Hliðarhóparnir eru eins: 4,4-dímetýl. Hver þeirra fær sína tölu.'
    );
    expect(say(DIENE)).toBe(
      'Lengsta keðjan sem tvítengin eru í hefur 6 kolefni: hexa-1,4-díen. Tvítengin eru á milli kolefna 1 og 2 og kolefna 4 og 5: þau fá lægri tölurnar, 1 og 4. Tvö tvítengi fá endinguna -díen og a bætist við nafn keðjunnar. Hliðarhópurinn er 3-metýl.'
    );
    expect(say(ENYNE)).toBe(
      'Lengsta keðjan sem tvítengið og þrítengið eru í hefur 6 kolefni: hex-1-en-3-ýn. Tvítengið er á milli kolefna 1 og 2 og þrítengið á milli kolefna 3 og 4. Hvort fær lægri töluna sína, 1 og 3, og -en kemur á undan -ýn.'
    );
    expect(say(RING_ENE)).toBe(
      'Nafnið er byggt á hringnum, sem hefur 6 kolefni: hringhexen. Í hring er talið yfir tvítengið, svo að það er alltaf á milli kolefna 1 og 2 og talan er óþörf. Hliðarhópurinn er 3-metýl.'
    );
    expect(say(XYLENE)).toBe(
      'Nafnið er byggt á bensenhringnum: bensen. Hliðarhóparnir eru eins: 1,4-dímetýl. Hver þeirra fær sína tölu.'
    );
    expect(say(PHENYL_GROUP)).toBe(
      'Lengsta keðjan hefur 7 kolefni, fleiri en hringurinn (6): heptan. Hringurinn er því hliðarhópur. Hliðarhópurinn er 4-fenýl. Bensenhringur sem hliðarhópur heitir fenýl.'
    );
  });

  it('reads the bonds out with the drawing, and never the name', () => {
    for (const smiles of [ENE, DIENE, ENYNE, RING_ENE, XYLENE, PHENYL_GROUP]) {
      const { mol, named, parent, order } = read(smiles);
      for (const text of [describeMarked(mol, parent), describeNumbered(mol, parent, order)]) {
        expect(text, smiles).not.toContain(named.name);
        expect(text.length, smiles).toBeGreaterThan(30);
      }
    }
    const ene = read(ENE);
    expect(describeNumbered(ene.mol, ene.parent, ene.order)).toContain(
      'Tvítengi er á milli kolefna 1 og 2.'
    );
    // A benzene ring is read out as it is drawn: its name is what the student is asked for.
    const xylene = read(XYLENE);
    expect(describeMarked(xylene.mol, xylene.parent)).toBe(
      'Hringurinn er merktur, 6 kolefni. Inni í honum er teiknaður hringur. Hliðarhópur með einu kolefni er tengdur við hringinn. Hliðarhópur með einu kolefni er tengdur við hringinn.'
    );
    const group = read(PHENYL_GROUP);
    expect(describeNumbered(group.mol, group.parent, group.order)).toBe(
      'Lengsta keðjan er merkt og númeruð, 7 kolefni. Hringur með sex kolefnum, sem minni hringur er teiknaður inni í, er tengdur við kolefni 4.'
    );
    for (const item of [xylene, group]) {
      const said = [
        describeMarked(item.mol, item.parent),
        describeNumbered(item.mol, item.parent, item.order),
        ...item.mol.atoms.map((_, id) => describeCarbon(item.mol, id)),
      ].join(' ');
      expect(said).not.toMatch(/bensen|fenýl/i);
    }
  });
});
