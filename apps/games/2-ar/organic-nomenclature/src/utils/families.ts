/**
 * The groups a molecule's oxygens and nitrogens make, and which of them its name ends on.
 *
 * The class's naming booklet teaches seven families whose names have an ending of their
 * own, each by the group its carbon carries:
 *
 * | family           | the carbon carries          | the name ends on |
 * | ---------------- | --------------------------- | ---------------- |
 * | karboxýlsýra     | `=O` and `OH`               | `sýra`           |
 * | ester            | `=O` and `O` to a carbon    | `at`             |
 * | amíð             | `=O` and `N`                | `amíð`           |
 * | aldehýð          | `=O`, at the end of a chain | `al`             |
 * | ketón            | `=O`, inside a chain        | `on`             |
 * | alkóhól          | `OH`                        | `ól`             |
 * | amín             | `N`                         | `amín`           |
 *
 * **The order of precedence** is the table's, from the top: the booklet's own row runs the
 * other way and ends on the acids. The highest family in a molecule is the one its name
 * ends on (`principal`). A lower one on the same chain is named in front as a side group:
 * `hýdroxý` for an OH, `oxó` for a `=O` and `amínó` for an NH₂ (`iupac.ts`). The booklet
 * does not rank an ester against an amide, and a molecule with both is refused.
 *
 * **An ether has no ending.** Its oxygen lies between two carbons with no `=O`, and the
 * smaller part is named as a side group together with it (`metoxý`), so ethers are listed
 * apart from the families (`ethers`).
 *
 * **A nitrogen may hold more than one carbon group.** The name is built on the largest of
 * them, which is then the group's `carbon`; the others hang on the nitrogen
 * (`onNitrogen`) and are named with `N` where a side group on the chain has a number.
 *
 * **Refused, since the booklet has no name for them** ("flokkarnir eru fleiri og bíða betri
 * tíma"): two atoms bonded to each other that are both other than carbon, two such groups
 * on one carbon that are no family above, a carbon with two `=O`, a nitrogen with a double
 * or triple bond, an OH or a nitrogen on a benzene carbon or on a carbon of a double or
 * triple bond, a halogen on a `C=O`, an acid, ester, amide or aldehyde carbon that stands
 * straight on a ring, an acid, an ester and an amide in one molecule, a nitrogen whose two
 * largest groups are of one size, a second carbon group on an `amínó`, and more than one
 * group of the family the name ends on. Only alcohols come in twos and threes there
 * (`díól`, `tríól`).
 */

import { isHalogen, neighbours, type Molecule } from '@shared/engine/molecule';

export type Family = 'acid' | 'ester' | 'amide' | 'aldehyde' | 'ketone' | 'alcohol' | 'amine';

/** The families from the one that decides the name's ending down to the one that yields. */
export const PRECEDENCE: readonly Family[] = [
  'acid',
  'ester',
  'amide',
  'aldehyde',
  'ketone',
  'alcohol',
  'amine',
];

export interface FamilyGroup {
  family: Family;
  /** The carbon that carries the group. */
  carbon: number;
  /** The group's oxygen and nitrogen atoms. */
  atoms: number[];
  /** An ester's carbon on the far side of the oxygen that joins its two parts. */
  alkylRoot?: number;
  /** An amine's or an amide's other carbon groups: the carbon by which each is held. */
  onNitrogen?: number[];
}

/** An oxygen between two carbons that is no ester's. */
export interface Ether {
  oxygen: number;
  ends: [number, number];
}

export interface FamilyReading {
  /** One group for each carbon that carries one, in the order of the carbons. */
  groups: FamilyGroup[];
  ethers: Ether[];
  /** The family the name ends on, or null where no group gives the name an ending. */
  principal: Family | null;
  /** The carbons that carry the principal group. */
  carriers: number[];
}

/**
 * The size of the largest chain or ring a carbon is in: which of a nitrogen's groups the
 * name is built on. A chain passes through carbons outside every ring, as in `iupac.ts`.
 */
function largestThrough(mol: Molecule, carbon: number): number {
  const ring = mol.ringOf[carbon];
  if (ring !== null) return mol.rings[ring].length;
  const open = (id: number) => mol.atoms[id].element === 'C' && mol.ringOf[id] === null;
  /** The lengths of the arms that leave `id`, longest first. */
  const reach = (id: number, from: number): number =>
    1 +
    Math.max(
      0,
      ...neighbours(mol, id)
        .filter((next) => next.atom !== from && open(next.atom))
        .map((next) => reach(next.atom, id))
    );
  const arms = neighbours(mol, carbon)
    .filter((next) => open(next.atom))
    .map((next) => reach(next.atom, carbon))
    .sort((a, b) => b - a);
  return 1 + (arms[0] ?? 0) + (arms[1] ?? 0);
}

const read = new WeakMap<Molecule, FamilyReading>();

/** Read a molecule's groups, or throw with the reason the booklet cannot name it. */
export function readFamilies(mol: Molecule): FamilyReading {
  const known = read.get(mol);
  if (known) return known;
  const refuse = (why: string): never => {
    throw new Error(`"${mol.smiles}": ${why}`);
  };
  const is = (id: number, element: 'C' | 'O' | 'N') => mol.atoms[id].element === element;
  const carbonyl = (id: number) =>
    neighbours(mol, id).some((next) => is(next.atom, 'O') && next.bond.order === 2);

  for (const atom of mol.atoms) {
    if (atom.element === 'C') continue;
    const around = neighbours(mol, atom.id);
    if (around.length === 0) refuse('an atom other than carbon bonded to nothing');
    if (around.some((next) => !is(next.atom, 'C')))
      refuse('two atoms other than carbon bonded to each other');
    if (atom.element === 'N' && around.some((next) => next.bond.order !== 1))
      refuse('a nitrogen with a double or triple bond');
  }

  const groups: FamilyGroup[] = [];
  const ethers: Ether[] = [];
  for (const atom of mol.atoms) {
    if (atom.element !== 'C') continue;
    const around = neighbours(mol, atom.id);
    const oxygens = around.filter((next) => is(next.atom, 'O'));
    const nitrogens = around.filter((next) => is(next.atom, 'N')).map((next) => next.atom);
    if (oxygens.length === 0 && nitrogens.length === 0) continue;
    const carbons = around.filter((next) => is(next.atom, 'C'));
    const halogens = around.filter((next) => isHalogen(mol.atoms[next.atom].element));
    const double = oxygens.filter((next) => next.bond.order === 2);
    const single = oxygens.filter((next) => next.bond.order === 1).map((next) => next.atom);
    const hydroxyl = single.filter((id) => neighbours(mol, id).length === 1);
    const bridge = single.filter((id) => neighbours(mol, id).length === 2);
    const across = (id: number) =>
      neighbours(mol, id)
        .map((next) => next.atom)
        .filter((other) => other !== atom.id);
    const atoms = [...oxygens.map((next) => next.atom), ...nitrogens];
    const carbon = atom.id;

    if (double.length > 1) refuse('a carbon with two double bonds to oxygen');
    if (double.length === 1) {
      if (halogens.length > 0) refuse('a halogen on a carbon with a double bond to oxygen');
      if (hydroxyl.length + bridge.length + nitrogens.length > 1)
        refuse('a carbon with a double bond to oxygen and two more groups');
      if (hydroxyl.length === 1) {
        groups.push({ family: 'acid', carbon, atoms });
      } else if (nitrogens.length === 1) {
        const onNitrogen = across(nitrogens[0]);
        if (onNitrogen.some(carbonyl)) refuse('a nitrogen between two carbons that carry =O');
        groups.push({ family: 'amide', carbon, atoms, onNitrogen });
      } else if (bridge.length === 1) {
        const [alkylRoot] = across(bridge[0]);
        if (carbonyl(alkylRoot)) refuse('an oxygen between two carbons that both carry =O');
        groups.push({ family: 'ester', carbon, atoms, alkylRoot });
      } else {
        groups.push({ family: carbons.length === 2 ? 'ketone' : 'aldehyde', carbon, atoms });
      }
      continue;
    }

    const held = hydroxyl.length + bridge.length + nitrogens.length;
    if (hydroxyl.length > 1) refuse('two OH groups on one carbon');
    if (held > 1) refuse('two groups with oxygen or nitrogen on one carbon');
    if (bridge.length === 1) {
      const [other] = across(bridge[0]);
      // The far side of an ester: its group belongs to the carbon with the =O.
      if (!carbonyl(other) && carbon < other)
        ethers.push({ oxygen: bridge[0], ends: [carbon, other] });
      continue;
    }
    if (nitrogens.length === 1) {
      const others = across(nitrogens[0]);
      // An amide's nitrogen: its group belongs to the carbon with the =O.
      if (others.some(carbonyl)) continue;
      const size = largestThrough(mol, carbon);
      const larger = others.map((other) => largestThrough(mol, other));
      if (larger.some((n) => n === size) && larger.every((n) => n <= size))
        refuse('a nitrogen whose two largest groups are of one size');
      // The name is built on the largest of the nitrogen's groups, not on this one.
      if (larger.some((n) => n > size)) continue;
      if (atom.aromatic) refuse('a nitrogen on a benzene ring');
    }
    if (atom.aromatic) refuse('an OH group on a benzene ring');
    if (carbons.some((next) => next.bond.order !== 1 && !next.bond.aromatic))
      refuse('an OH or a nitrogen on a carbon of a double or triple bond');
    if (nitrogens.length === 1) {
      groups.push({ family: 'amine', carbon, atoms, onNitrogen: across(nitrogens[0]) });
    } else {
      groups.push({ family: 'alcohol', carbon, atoms });
    }
  }

  const atTheEnd: Family[] = ['acid', 'ester', 'amide', 'aldehyde'];
  for (const group of groups) {
    if (!atTheEnd.includes(group.family)) continue;
    const onRing = neighbours(mol, group.carbon).some(
      (next) => is(next.atom, 'C') && mol.ringOf[next.atom] !== null
    );
    if (onRing) refuse('an acid, ester, amide or aldehyde carbon that stands straight on a ring');
  }
  const has = (family: Family) => groups.some((group) => group.family === family);
  const acidLike = (['acid', 'ester', 'amide'] as const).filter(has);
  if (acidLike.length > 1) refuse(`an ${acidLike.join(' and an ')} in one molecule`);

  const principal = PRECEDENCE.find(has) ?? null;
  const carriers = groups.filter((group) => group.family === principal).map((g) => g.carbon);
  if (principal !== null && principal !== 'alcohol' && carriers.length > 1)
    refuse(`more than one ${principal} group for the name to end on`);
  if (
    principal !== 'amine' &&
    groups.some((group) => group.family === 'amine' && group.onNitrogen!.length > 0)
  )
    refuse('a second carbon group on a nitrogen that is named as a side group');

  const reading: FamilyReading = { groups, ethers, principal, carriers };
  read.set(mol, reading);
  return reading;
}
