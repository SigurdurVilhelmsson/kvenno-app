/**
 * The groups a molecule's oxygens make, and which of them its name ends on.
 *
 * The class's naming booklet teaches five families with oxygen, each by the group its
 * carbon carries:
 *
 * | family           | the carbon carries          | the name ends on |
 * | ---------------- | --------------------------- | ---------------- |
 * | karboxýlsýra     | `=O` and `OH`               | `sýra`           |
 * | ester            | `=O` and `O` to a carbon    | `at`             |
 * | aldehýð          | `=O`, at the end of a chain | `al`             |
 * | ketón            | `=O`, inside a chain        | `on`             |
 * | alkóhól          | `OH`                        | `ól`             |
 *
 * **The order of precedence** is the table's, from the top: the booklet's own row runs the
 * other way and ends on the acids. The highest family in a molecule is the one its name
 * ends on (`principal`). A lower one on the same chain is named in front as a side group,
 * `hýdroxý` for an OH and `oxó` for a `=O` (`iupac.ts`).
 *
 * **Refused, since the booklet has no name for them** ("flokkarnir eru fleiri og bíða betri
 * tíma"): an oxygen between two carbons that is no ester (an ether), two oxygens bonded to
 * each other, two OH or an OH and an ester oxygen on one carbon without a `=O`, a carbon
 * with two `=O`, an OH on a benzene carbon or on a carbon of a double or triple bond, an
 * acid, ester or aldehyde carbon that stands straight on a ring, an acid and an ester in
 * one molecule, and more than one acid, ester, aldehyde or ketone where that family is the
 * one the name ends on. Only alcohols come in twos and threes there (`díól`, `tríól`).
 */

import { neighbours, type Molecule } from './molecule';

export type Family = 'acid' | 'ester' | 'aldehyde' | 'ketone' | 'alcohol';

/** The families from the one that decides the name's ending down to the one that yields. */
export const PRECEDENCE: readonly Family[] = ['acid', 'ester', 'aldehyde', 'ketone', 'alcohol'];

export interface OxygenGroup {
  family: Family;
  /** The carbon that carries the group. */
  carbon: number;
  /** The group's oxygen atoms. */
  oxygens: number[];
  /** An ester's carbon on the far side of the oxygen that joins its two parts. */
  alkylRoot?: number;
}

export interface OxygenReading {
  /** One group for each carbon that carries oxygen, in the order of the carbons. */
  groups: OxygenGroup[];
  /** The family the name ends on, or null for a hydrocarbon. */
  principal: Family | null;
  /** The carbons that carry the principal group. */
  carriers: number[];
}

const read = new WeakMap<Molecule, OxygenReading>();

/** Read a molecule's oxygen groups, or throw with the reason the booklet cannot name it. */
export function readOxygen(mol: Molecule): OxygenReading {
  const known = read.get(mol);
  if (known) return known;
  const refuse = (why: string): never => {
    throw new Error(`"${mol.smiles}": ${why}`);
  };
  const isOxygen = (id: number) => mol.atoms[id].element === 'O';
  const carbonyl = (id: number) =>
    neighbours(mol, id).some((next) => isOxygen(next.atom) && next.bond.order === 2);

  for (const atom of mol.atoms) {
    if (!isOxygen(atom.id)) continue;
    const around = neighbours(mol, atom.id);
    if (around.length === 0) refuse('an oxygen bonded to nothing');
    if (around.some((next) => isOxygen(next.atom))) refuse('two oxygens bonded to each other');
  }

  const groups: OxygenGroup[] = [];
  for (const atom of mol.atoms) {
    if (isOxygen(atom.id)) continue;
    const around = neighbours(mol, atom.id);
    const oxygens = around.filter((next) => isOxygen(next.atom));
    if (oxygens.length === 0) continue;
    const carbons = around.filter((next) => !isOxygen(next.atom));
    const double = oxygens.filter((next) => next.bond.order === 2);
    const single = oxygens.filter((next) => next.bond.order === 1);
    const hydroxyl = single.filter((next) => neighbours(mol, next.atom).length === 1);
    const bridge = single.filter((next) => neighbours(mol, next.atom).length === 2);
    const across = (oxygen: number) =>
      neighbours(mol, oxygen).find((next) => next.atom !== atom.id)!.atom;
    const ids = (list: typeof oxygens) => list.map((next) => next.atom);

    if (double.length > 1) refuse('a carbon with two double bonds to oxygen');
    if (double.length === 1) {
      if (hydroxyl.length + bridge.length > 1)
        refuse('a carbon with a double bond to oxygen and two more oxygens');
      if (hydroxyl.length === 1) {
        groups.push({ family: 'acid', carbon: atom.id, oxygens: ids(oxygens) });
      } else if (bridge.length === 1) {
        const alkylRoot = across(bridge[0].atom);
        if (carbonyl(alkylRoot)) refuse('an oxygen between two carbons that both carry =O');
        groups.push({ family: 'ester', carbon: atom.id, oxygens: ids(oxygens), alkylRoot });
      } else {
        const family = carbons.length === 2 ? 'ketone' : 'aldehyde';
        groups.push({ family, carbon: atom.id, oxygens: ids(oxygens) });
      }
      continue;
    }
    if (bridge.length > 0) {
      // The far side of an ester: its group belongs to the carbon with the =O.
      if (bridge.length > 1 || hydroxyl.length > 0 || !carbonyl(across(bridge[0].atom)))
        refuse('an oxygen between two carbons that is no ester');
      continue;
    }
    if (hydroxyl.length > 1) refuse('two OH groups on one carbon');
    if (atom.aromatic) refuse('an OH group on a benzene ring');
    if (carbons.some((next) => next.bond.order !== 1 && !next.bond.aromatic))
      refuse('an OH group on a carbon of a double or triple bond');
    groups.push({ family: 'alcohol', carbon: atom.id, oxygens: ids(oxygens) });
  }

  for (const group of groups) {
    if (group.family === 'ketone' || group.family === 'alcohol') continue;
    const onRing = neighbours(mol, group.carbon).some(
      (next) => !isOxygen(next.atom) && mol.ringOf[next.atom] !== null
    );
    if (onRing) refuse('an acid, ester or aldehyde carbon that stands straight on a ring');
  }
  const has = (family: Family) => groups.some((group) => group.family === family);
  if (has('acid') && has('ester')) refuse('an acid and an ester in one molecule');

  const principal = PRECEDENCE.find(has) ?? null;
  const carriers = groups.filter((group) => group.family === principal).map((g) => g.carbon);
  if (principal !== null && principal !== 'alcohol' && carriers.length > 1)
    refuse(`more than one ${principal} group for the name to end on`);

  const reading: OxygenReading = { groups, principal, carriers };
  read.set(mol, reading);
  return reading;
}
