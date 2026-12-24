import { describe, expect, it } from 'vitest';

import { GROUPS_PRACTICE, PRACTICES, RINGS_PRACTICE, type Practice } from '../data/naming-practice';
import { bookletNumberingAgrees, nameMolecule } from '../utils/iupac';
import { BOND, closestPair, layoutMolecule } from '../utils/layout';
import { trayFor } from '../utils/nameSlots';

/**
 * The practice data holds structures and no names, so nothing here can be checked against
 * what the data says of itself. Each molecule is held to a name written out by hand, in the
 * form Siggi ruled on 2026-12-23: a hyphen only between a number and a letter.
 */
const NAMES: Record<Practice['id'], { predict: string; molecules: string[] }> = {
  groups: {
    predict: '4-etýl-2-metýlhexan',
    molecules: [
      '4-etýl-3-metýlheptan',
      '5-etýl-2-metýlheptan',
      '3-etýl-5-metýlheptan',
      '4-etýl-2,2-dímetýlhexan',
      '4-etýl-2,4-dímetýlhexan',
      '4,4-díetýl-2-metýlhexan',
    ],
  },
  rings: {
    predict: 'etýlhringhexan',
    molecules: [
      'metýlhringpentan',
      '1,2-dímetýlhringpentan',
      '1-etýl-3-metýlhringhexan',
      '1-metýl-4-própýlhringhexan',
      '1,1,3-trímetýlhringhexan',
      '3-hringbútýlhexan',
    ],
  },
};

/** The widest drawing a 360 px phone shows inside the item's card. */
const PHONE_WIDTH = 328;

const all = Object.values(PRACTICES);
const everyMolecule = all.flatMap((practice) =>
  [practice.predict, ...practice.molecules].map((mol) => ({ practice, mol }))
);

describe('the practices built on the naming booklet', () => {
  it('are the two the first build poses, in the booklet`s order', () => {
    expect(Object.keys(PRACTICES)).toEqual(['groups', 'rings']);
    expect(PRACTICES.groups).toBe(GROUPS_PRACTICE);
    expect(PRACTICES.rings).toBe(RINGS_PRACTICE);
    expect(GROUPS_PRACTICE.title).toBe('Ólíkir hliðarhópar');
    expect(RINGS_PRACTICE.title).toBe('Hringir');
    for (const practice of all) expect(PRACTICES[practice.id].id).toBe(practice.id);
  });

  it('name every molecule as written out by hand', () => {
    for (const practice of all) {
      const names = NAMES[practice.id];
      expect(nameMolecule(practice.predict).name).toBe(names.predict);
      expect(practice.molecules.map((mol) => nameMolecule(mol).name)).toEqual(names.molecules);
    }
  });

  it('pose six different molecules each, and the prediction`s is none of them', () => {
    for (const practice of all) {
      const names = practice.molecules.map((mol) => nameMolecule(mol).name);
      expect(names).toHaveLength(6);
      expect(new Set(names).size).toBe(6);
      expect(names).not.toContain(nameMolecule(practice.predict).name);
    }
  });

  it('keep to what the practice is about', () => {
    for (const mol of [GROUPS_PRACTICE.predict, ...GROUPS_PRACTICE.molecules]) {
      const named = nameMolecule(mol);
      // An open chain with side groups of two kinds, so the alphabet has something to order.
      expect(named.parents.every((parent) => parent.kind === 'chain')).toBe(true);
      const kinds = named.parts.filter((part) => part.kind === 'group');
      expect(new Set(kinds.map((part) => part.text)).size).toBe(2);
    }
    // In the rings practice the ring is the parent everywhere but in the last molecule,
    // where the chain has more carbons and the ring becomes a side group.
    const kinds = RINGS_PRACTICE.molecules.map((mol) => nameMolecule(mol).parents[0].kind);
    expect(kinds).toEqual(['ring', 'ring', 'ring', 'ring', 'ring', 'chain']);
    expect(nameMolecule(RINGS_PRACTICE.predict).parents[0].kind).toBe('ring');
    // None has a double or triple bond: those come with the next practices.
    for (const { mol } of everyMolecule) {
      expect(mol.bonds.every((bond) => bond.order === 1 && !bond.aromatic)).toBe(true);
    }
  });

  it('keep every parent to eight carbons, where the booklet`s stems and the game`s agree', () => {
    for (const { mol } of everyMolecule) {
      for (const parent of nameMolecule(mol).parents) {
        expect(parent.atoms.length).toBeLessThanOrEqual(8);
      }
    }
  });

  it('are numbered the same by the booklet`s own rule', () => {
    // The booklet counts from the end nearer the first side group, and round a ring takes
    // the lowest sum. Where that and the first point of difference would part, the
    // molecule is kept out of the practice, so no item turns on which rule is right.
    for (const { mol } of everyMolecule) {
      const named = nameMolecule(mol);
      for (const parent of named.parents) {
        expect(bookletNumberingAgrees(mol, parent), named.name).toBe(true);
      }
    }
  });

  it('draw on a phone with room for a finger on every carbon', () => {
    for (const { mol } of everyMolecule) {
      const name = nameMolecule(mol).name;
      const layout = layoutMolecule(mol);
      expect(layout.width, name).toBeLessThanOrEqual(PHONE_WIDTH);
      // Two carbons that are not bonded never come nearer than a bond is long, so their
      // touch targets, a bond wide each, do not overlap.
      expect(closestPair(mol, layout), name).toBeGreaterThanOrEqual(BOND - 1e-6);
    }
  });

  it('offer five chips at most for a part of the name, the right one among them', () => {
    for (const { mol } of everyMolecule) {
      const named = nameMolecule(mol);
      for (const parent of named.parents) {
        const tray = trayFor(mol, parent, named.parts);
        expect(tray.chips).toHaveLength(tray.slots.length);
        tray.slots.forEach((slot, index) => {
          const chips = tray.chips[index];
          expect(chips.length, named.name).toBeGreaterThanOrEqual(2);
          expect(chips.length, named.name).toBeLessThanOrEqual(5);
          expect(new Set(chips).size).toBe(chips.length);
          expect(chips, named.name).toContain(slot.right);
        });
      }
    }
  });
});
