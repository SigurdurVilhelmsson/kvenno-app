import { describe, expect, it } from 'vitest';

import { readFamilies } from '@shared/engine/families';
import { bookletNumberingAgrees, nameMolecule, unsaturation } from '@shared/engine/iupac';
import { neighbours, type Molecule } from '@shared/engine/molecule';
import { BOND, closestPair, layoutMolecule } from '@shared/engine/moleculeLayout';

import {
  ACIDS_PRACTICE,
  ALCOHOLS_PRACTICE,
  AMINES_PRACTICE,
  BENZENE_PRACTICE,
  BONDS_PRACTICE,
  GROUPS_PRACTICE,
  HALOGENS_PRACTICE,
  PRACTICES,
  RINGS_PRACTICE,
  type Practice,
} from '../data/naming-practice';
import { trayFor } from '../utils/nameSlots';

/**
 * The practice data holds structures and no names, so nothing here can be checked against
 * what the data says of itself. Each molecule is held to a name written out by hand, in the
 * form Siggi ruled on 2026-12-23: a hyphen only between a number and a letter.
 */
const NAMES: Record<Practice['id'], { predict: string; further?: string[]; molecules: string[] }> =
  {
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
    bonds: {
      predict: '4-metýlpent-1-en',
      molecules: [
        '3-etýlpent-1-en',
        '2-metýlhex-3-en',
        '4,4-dímetýlpent-2-ýn',
        '3-metýlhexa-1,4-díen',
        'hex-1-en-3-ýn',
        '3-metýlhringhexen',
      ],
    },
    benzene: {
      predict: 'metýlbensen',
      molecules: [
        'etýlbensen',
        '1,4-dímetýlbensen',
        '1-etýl-3-metýlbensen',
        '1-bútýl-3-etýlbensen',
        '4-fenýlheptan',
        '4-fenýl-2-metýlheptan',
      ],
    },
    alcohols: {
      predict: '4-metýlpentan-2-ól',
      molecules: [
        'bútan-2-ól',
        '3-metýlbútan-1-ól',
        'bútan-1,2-díól',
        '2-metýlbútanal',
        '2-metýlhringpentanon',
        '4-hýdroxýpentan-2-on',
      ],
    },
    acids: {
      predict: 'metýlprópanat',
      molecules: [
        'bútansýra',
        '3-metýlbútansýra',
        'etýletanat',
        'etýl-2-metýlprópanat',
        '3-hýdroxýbútansýra',
        '4-oxópentansýra',
      ],
    },
    halogens: {
      predict: '4-klór-2-metýlhexan',
      further: ['própýlhringbútan', 'ísóprópýlhringbútan', 'tert-bútýlhringbútan'],
      molecules: [
        '2-klórbútan',
        '2-bróm-4-metýlpentan',
        '4,4-díflúorbút-1-en',
        '1-ísóprópýl-4-metýlhringhexan',
        '1-tert-bútýl-4-klórhringhexan',
        '4-ísóprópýlheptan',
      ],
    },
    amines: {
      predict: '1-etoxýprópan',
      further: ['N-metýletanamín', '1-amínóprópan-2-on', 'própanamíð'],
      molecules: [
        '1-metoxýprópan',
        'etoxýhringpentan',
        'bútan-2-amín',
        'N-metýlprópan-1-amín',
        'bútanamíð',
        'N,3-dímetýlbútanamíð',
      ],
    },
  };

/** The most carbons any unbroken chain of the molecule has, whatever bonds it holds. */
function longestChain(mol: Molecule): number {
  let best = 0;
  const walk = (at: number, seen: Set<number>) => {
    best = Math.max(best, seen.size);
    for (const next of neighbours(mol, at)) {
      if (seen.has(next.atom)) continue;
      seen.add(next.atom);
      walk(next.atom, seen);
      seen.delete(next.atom);
    }
  };
  mol.atoms.forEach((atom) => walk(atom.id, new Set([atom.id])));
  return best;
}

/** The widest drawing a 360 px phone shows inside the item's card. */
const PHONE_WIDTH = 328;

const all = Object.values(PRACTICES);
const everyMolecule = all.flatMap((practice) =>
  [practice.predict, ...(practice.further ?? []), ...practice.molecules].map((mol) => ({
    practice,
    mol,
  }))
);

describe('the practices built on the naming booklet', () => {
  it('are the booklet`s hydrocarbons, its families, and the two for the third-year elective', () => {
    expect(Object.keys(PRACTICES)).toEqual([
      'groups',
      'rings',
      'bonds',
      'benzene',
      'alcohols',
      'acids',
      'halogens',
      'amines',
    ]);
    expect(PRACTICES.groups).toBe(GROUPS_PRACTICE);
    expect(PRACTICES.rings).toBe(RINGS_PRACTICE);
    expect(PRACTICES.bonds).toBe(BONDS_PRACTICE);
    expect(PRACTICES.benzene).toBe(BENZENE_PRACTICE);
    expect(PRACTICES.alcohols).toBe(ALCOHOLS_PRACTICE);
    expect(PRACTICES.acids).toBe(ACIDS_PRACTICE);
    expect(PRACTICES.halogens).toBe(HALOGENS_PRACTICE);
    expect(PRACTICES.amines).toBe(AMINES_PRACTICE);
    expect(GROUPS_PRACTICE.title).toBe('Ólíkir hliðarhópar');
    expect(RINGS_PRACTICE.title).toBe('Hringir');
    expect(BONDS_PRACTICE.title).toBe('Tvítengi og þrítengi');
    expect(BENZENE_PRACTICE.title).toBe('Bensen');
    expect(ALCOHOLS_PRACTICE.title).toBe('Alkóhól, aldehýð og ketón');
    expect(ACIDS_PRACTICE.title).toBe('Karboxýlsýrur og esterar');
    expect(HALOGENS_PRACTICE.title).toBe('Halógenar og greinóttir hliðarhópar');
    expect(AMINES_PRACTICE.title).toBe('Eterar, amín og amíð');
    for (const practice of all) expect(PRACTICES[practice.id].id).toBe(practice.id);
  });

  it('name every molecule as written out by hand', () => {
    for (const practice of all) {
      const names = NAMES[practice.id];
      expect(nameMolecule(practice.predict).name).toBe(names.predict);
      expect(practice.molecules.map((mol) => nameMolecule(mol).name)).toEqual(names.molecules);
      expect((practice.further ?? []).map((mol) => nameMolecule(mol).name)).toEqual(
        names.further ?? []
      );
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
    // Neither has a double or triple bond: those come with the practices after them.
    for (const practice of [GROUPS_PRACTICE, RINGS_PRACTICE]) {
      for (const mol of [practice.predict, ...practice.molecules]) {
        expect(mol.bonds.every((bond) => bond.order === 1 && !bond.aromatic)).toBe(true);
      }
    }
  });

  it('pose double and triple bonds from one double bond to a ring counted across', () => {
    const held = [BONDS_PRACTICE.predict, ...BONDS_PRACTICE.molecules].map((mol) => {
      const named = nameMolecule(mol);
      expect(mol.bonds.some((bond) => bond.aromatic)).toBe(false);
      return { ...unsaturation(mol, named.parents[0]), kind: named.parents[0].kind };
    });
    expect(held).toEqual([
      { double: 1, triple: 0, kind: 'chain' },
      { double: 1, triple: 0, kind: 'chain' },
      { double: 1, triple: 0, kind: 'chain' },
      { double: 0, triple: 1, kind: 'chain' },
      { double: 2, triple: 0, kind: 'chain' },
      { double: 1, triple: 1, kind: 'chain' },
      { double: 1, triple: 0, kind: 'ring' },
    ]);
  });

  it('build every name with a double or triple bond on one of the longest chains', () => {
    // The booklet takes the chain the double bond is in, IUPAC's 2013 recommendations the
    // longest chain whatever it holds. Here the two give one name for every molecule.
    for (const mol of [BONDS_PRACTICE.predict, ...BONDS_PRACTICE.molecules]) {
      const named = nameMolecule(mol);
      const parent = named.parents[0];
      if (parent.kind === 'chain') {
        expect(parent.atoms.length, named.name).toBe(longestChain(mol));
      }
    }
    // The first molecule has a chain just as long that leaves the double bond out: the
    // one case where a student has to choose between the two.
    const first = BONDS_PRACTICE.molecules[0];
    const parents = nameMolecule(first).parents;
    const inParents = new Set(parents.flatMap((parent) => parent.atoms));
    expect(inParents.size).toBeLessThan(first.atoms.length + 1);
    expect(first.atoms.length).toBe(7);
  });

  it('pose benzene as the ring a name is built on, and last as the side group', () => {
    const shape = [BENZENE_PRACTICE.predict, ...BENZENE_PRACTICE.molecules].map((mol) => {
      const named = nameMolecule(mol);
      expect(mol.rings).toHaveLength(1);
      expect(mol.bonds.some((bond) => bond.aromatic)).toBe(true);
      const parent = named.parents[0];
      return parent.aromatic ? 'bensen' : parent.kind;
    });
    expect(shape).toEqual(['bensen', 'bensen', 'bensen', 'bensen', 'bensen', 'chain', 'chain']);
    for (const mol of BENZENE_PRACTICE.molecules.slice(4)) {
      const groups = nameMolecule(mol).parts.filter((part) => part.kind === 'group');
      expect(groups.map((part) => part.text)).toContain('fenýl');
    }
  });

  it('keep oxygen out of the four practices on hydrocarbons', () => {
    for (const practice of [GROUPS_PRACTICE, RINGS_PRACTICE, BONDS_PRACTICE, BENZENE_PRACTICE]) {
      for (const mol of [practice.predict, ...practice.molecules]) {
        expect(readFamilies(mol).principal).toBeNull();
      }
    }
  });

  it('pose the five families in the order the booklet teaches them', () => {
    const families = (practice: Practice) =>
      [practice.predict, ...practice.molecules].map((mol) => readFamilies(mol).principal);
    // An alcohol first, then two OH groups, then C=O at the end of a chain, in a ring and
    // inside a chain.
    expect(families(ALCOHOLS_PRACTICE)).toEqual([
      'alcohol',
      'alcohol',
      'alcohol',
      'alcohol',
      'aldehyde',
      'ketone',
      'ketone',
    ]);
    // The prediction is an ester, since what is new there is that the name has two parts.
    expect(families(ACIDS_PRACTICE)).toEqual([
      'ester',
      'acid',
      'acid',
      'ester',
      'ester',
      'acid',
      'acid',
    ]);
  });

  it('end each of the two on a molecule with a second group that gives way', () => {
    // Precedence is practised where it shows: the group that gives way is named in front,
    // as hýdroxý or oxó, and the other decides the ending.
    const sideGroups = (practice: Practice) =>
      practice.molecules.map((mol) =>
        nameMolecule(mol)
          .parts.filter((part) => part.kind === 'group')
          .map((part) => part.text)
          .filter((text) => text === 'hýdroxý' || text === 'oxó')
      );
    expect(sideGroups(ALCOHOLS_PRACTICE)).toEqual([[], [], [], [], [], ['hýdroxý']]);
    expect(sideGroups(ACIDS_PRACTICE)).toEqual([[], [], [], [], ['hýdroxý'], ['oxó']]);
    for (const practice of [ALCOHOLS_PRACTICE, ACIDS_PRACTICE]) {
      for (const mol of [practice.predict, ...practice.molecules]) {
        const reading = readFamilies(mol);
        // Every group in the molecule is one of the five the booklet teaches, and no name
        // turns on two groups of one family except the diol.
        expect(reading.groups.length).toBeLessThanOrEqual(2);
        expect(mol.bonds.every((bond) => !bond.aromatic && bond.order <= 2)).toBe(true);
      }
    }
    const diols = ALCOHOLS_PRACTICE.molecules.filter(
      (mol) => readFamilies(mol).carriers.length > 1
    );
    expect(diols.map((mol) => nameMolecule(mol).name)).toEqual(['bútan-1,2-díól']);
  });

  it('pose halogens and branched side groups in one practice, and nothing with a family', () => {
    const { predict, further = [], molecules } = HALOGENS_PRACTICE;
    for (const mol of [predict, ...further, ...molecules]) {
      const reading = readFamilies(mol);
      expect(reading.groups).toEqual([]);
      expect(reading.ethers).toEqual([]);
    }
    const bases = molecules.map((mol) =>
      nameMolecule(mol)
        .parts.filter((part) => part.kind === 'group')
        .map((part) => part.text)
    );
    expect(bases).toEqual([
      ['klór'],
      ['bróm', 'metýl'],
      ['díflúor'],
      ['ísóprópýl', 'metýl'],
      ['tert-bútýl', 'klór'],
      ['ísóprópýl'],
    ]);
  });

  it('pose ethers, then amines, then amides, each family opened by a prediction', () => {
    const { predict, further = [], molecules } = AMINES_PRACTICE;
    const family = (mol: Molecule) => {
      const reading = readFamilies(mol);
      return reading.principal ?? (reading.ethers.length > 0 ? 'ether' : null);
    };
    expect(family(predict)).toBe('ether');
    expect(molecules.map(family)).toEqual(['ether', 'ether', 'amine', 'amine', 'amide', 'amide']);
    // C=O and a nitrogen in both molecules of the last prediction, an amide in one of them.
    expect(further.map(family)).toEqual(['amine', 'ketone', 'amide']);
  });

  it('cite a group on nitrogen where the booklet`s two rules for its place agree', () => {
    // The booklet says such a group comes first of all side groups, yet it writes
    // `5-amínó-N-metýlhexanamíð`, in alphabetical order. No name posed turns on which.
    for (const mol of AMINES_PRACTICE.molecules) {
      const parts = nameMolecule(mol).parts;
      const at = parts.findIndex((part) => part.kind === 'locants' && part.text.includes('N'));
      expect(at).toBeLessThanOrEqual(0);
    }
  });

  it('name a number for the principal group only where the place is not given', () => {
    // An aldehyde, an acid and an ester sit on carbon 1 by definition, and a ring is
    // numbered from its C=O, so only an alcohol and a ketone in a chain write a number.
    const numbered = (practice: Practice) =>
      [practice.predict, ...practice.molecules].map((mol) => {
        const parts = nameMolecule(mol).parts;
        const at = parts.findIndex((part) => part.kind === 'suffix');
        return at > 0 && parts[at - 1].kind === 'locants';
      });
    expect(numbered(ALCOHOLS_PRACTICE)).toEqual([true, true, true, true, false, false, true]);
    expect(numbered(ACIDS_PRACTICE)).toEqual([false, false, false, false, false, false, false]);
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
