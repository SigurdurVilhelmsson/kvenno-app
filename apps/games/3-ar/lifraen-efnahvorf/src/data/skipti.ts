import { isHalogen, neighbours, type Molecule } from '@shared/engine/molecule';

import { moleculeOf, swap, type Product, type Reactant, type Swap } from '../engine/substitute';

export const SKIPTI_TITLE = '3. Kjarnsækin skiptihvörf';

export interface SwapItem {
  id: string;
  reactants: readonly [Reactant, Reactant];
  /** What the class of the product is, for the verdict: `alkóhól`, `ester`. */
  makes: string;
}

/** What gets a new group, and what brings it. The marks and the product are worked out. */
export const SWAP_ITEMS: readonly SwapItem[] = [
  { id: 'brombutan', reactants: [{ smiles: 'CCCCBr' }, { formula: 'OH⁻' }], makes: 'alkóhól' },
  { id: 'klorpropan', reactants: [{ smiles: 'CCCCl' }, { formula: 'NH₃' }], makes: 'amín' },
  { id: 'klorpentan', reactants: [{ smiles: 'CCCC(C)Cl' }, { formula: 'H₂O' }], makes: 'alkóhól' },
  { id: 'etansyra', reactants: [{ smiles: 'CC(=O)O' }, { smiles: 'OCCC' }], makes: 'ester' },
  { id: 'jodetan', reactants: [{ smiles: 'CCI' }, { smiles: 'NC' }], makes: 'amín' },
  { id: 'metanol', reactants: [{ smiles: 'CO' }, { smiles: 'OC(=O)CCC' }], makes: 'ester' },
  { id: 'propansyra', reactants: [{ smiles: 'CCC(=O)O' }, { smiles: 'NC' }], makes: 'amíð' },
  { id: 'metylamin', reactants: [{ formula: 'NH₃' }, { smiles: 'OC(=O)CC(C)C' }], makes: 'amíð' },
];

/** The bond to a leaving group: a halogen's, or that of the OH in an acid. */
function leavingBond(mol: Molecule): number {
  const holds = (carbon: number) =>
    neighbours(mol, carbon).some(
      ({ atom, bond }) => mol.atoms[atom].element === 'O' && bond.order === 2
    );
  return mol.bonds.findIndex(({ a, b, order }) => {
    const [carbon, other] = mol.atoms[a].element === 'C' ? [a, b] : [b, a];
    const { element } = mol.atoms[other];
    return order === 1 && (isHalogen(element) || (element === 'O' && holds(carbon)));
  });
}

/** The two marks that are right: the leaving group's bond, and the other one's O or N. */
export function rightSwap({ reactants }: SwapItem): Swap {
  const mols = reactants.map(moleculeOf);
  const side = mols.findIndex((mol) => leavingBond(mol) >= 0);
  const other = 1 - side;
  return {
    breaks: { side, bond: leavingBond(mols[side]) },
    attacks: { side: other, atom: mols[other].atoms.findIndex(({ element }) => element !== 'C') },
  };
}

export const productOf = (item: SwapItem): Product => swap(item.reactants, rightSwap(item))!;

export const bondRight = (item: SwapItem, { breaks }: Swap): boolean => {
  const right = rightSwap(item).breaks;
  return breaks.side === right.side && breaks.bond === right.bond;
};

export const swapRight = (item: SwapItem, marks: Swap): boolean => {
  const right = rightSwap(item).attacks;
  const { side, atom } = marks.attacks;
  return bondRight(item, marks) && side === right.side && atom === right.atom;
};

/** What is wrong with the student's marks: with the bond first, then with the atom. */
export function swapSlip(item: SwapItem, { breaks, attacks }: Swap): string {
  const mols = item.reactants.map(moleculeOf);
  const { a, b, order } = mols[breaks.side].bonds[breaks.bond];
  if (!bondRight(item, { breaks, attacks })) {
    if (order === 2) return 'Tvítengið á milli C og O helst. Leitaðu að hópi á eintengi.';
    const elements = [a, b].map((id) => mols[breaks.side].atoms[id].element);
    if (elements.every((element) => element === 'C')) {
      return 'Tengi á milli tveggja kolefna er óskautað og rofnar ekki hér. Kolefniskeðjan helst heil.';
    }
    return elements.includes('N')
      ? 'Amínið heldur nitrinu sínu, svo þetta tengi rofnar ekki.'
      : 'Alkóhólið heldur súrefninu sínu, svo þetta tengi rofnar ekki.';
  }
  if (attacks.side === breaks.side) {
    return 'Tengið er rétt, en atómið er í sömu sameind. Nýi hópurinn kemur úr hinu efninu.';
  }
  return 'Tengið er rétt, en kolefni á ekkert ótengt par til að gefa. Leitaðu að atómi sem á það.';
}

const LEAVES: Partial<Record<string, string>> = {
  Cl: 'Klórið fer',
  Br: 'Brómið fer',
  I: 'Joðið fer',
  O: 'OH-hópur sýrunnar fer',
};

/** Why the marks are right: what leaves, what gives its pair, and what is left over. */
export function whyOf(item: SwapItem): string {
  const { breaks, attacks } = rightSwap(item);
  const mols = item.reactants.map(moleculeOf);
  const { a, b } = mols[breaks.side].bonds[breaks.bond];
  const leaving = [a, b].map((id) => mols[breaks.side].atoms[id].element).find((e) => e !== 'C')!;
  const attacker = mols[attacks.side].atoms[attacks.atom].element;
  const { name, rest } = productOf(item);
  return `${attacker === 'N' ? 'Nitrið' : 'Súrefnið'} gefur ótengt par í nýtt tengi við kolefnið. ${LEAVES[leaving]}. Myndefnið heitir ${name} og ${rest} myndast að auki.`;
}

export const SWAP_HINT =
  'Farhópurinn er halógen eða OH-hópur sýru. Atómið sem kemur í staðinn á ótengt par: súrefni eða nitur í hinu efninu.';

export const WHOSE_WATER: {
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: string;
} = {
  setup:
    'Etansýra og própan-1-ól hvarfast. Þau mynda ester og vatn og sýra hvatar hvarfið. Bæði efnin hafa OH-hóp.',
  question: 'Úr hvoru efninu kemur súrefnið í vatninu?',
  options: [
    { id: 'syra', label: 'Úr etansýrunni' },
    { id: 'alkohol', label: 'Úr própan-1-óli' },
    { id: 'baedi', label: 'Jafnt úr báðum' },
  ],
  outcome: 'syra',
  explanation:
    'Kolefnið í karboxýlhópnum er á milli tveggja súrefna og er mjög δ+. Súrefnið í alkóhólinu gefur því par og OH-hópur sýrunnar fer. Þetta var sannreynt með því að merkja súrefnið í alkóhóli með ¹⁸O: það endaði í esternum en ekki í vatninu.',
};

/** The five reactions of the section, as the page before the practice lists them. */
export const PATTERNS: readonly { equation: string; note: string }[] = [
  { equation: '{R–Br} + {OH⁻} → {R–OH} + {Br⁻}', note: 'alkóhól' },
  { equation: '{R–Br} + {H₂O} → {R–OH} + {HBr}', note: 'alkóhól' },
  { equation: '{R–Br} + {NH₃} → {R–NH₂} + {HBr}', note: 'amín' },
  { equation: '{RCO–OH} + {R′OH} → {RCO–OR′} + {H₂O}', note: 'ester, H⁺ hvatar' },
  { equation: '{RCO–OH} + {R′NH₂} → {RCO–NHR′} + {H₂O}', note: 'amíð, þarf hita' },
];
