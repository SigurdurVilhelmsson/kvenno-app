import type { PredictionOption } from '@shared/components';
import { nameMolecule } from '@shared/engine/iupac';
import {
  hydrogensOn,
  isHalogen,
  neighbours,
  parseSmiles,
  type Molecule,
} from '@shared/engine/molecule';

import {
  groupsOn,
  landsOn,
  placeFrom,
  ringOfSix,
  ringProducts,
  sends,
  type NewGroup,
  type Place,
} from '../engine/ring';

export const BENSEN_TITLE = '5. Hvörf á bensenhring';

export const PLACE_WORDS: Record<Place, string> = { orto: 'ortó', meta: 'meta', para: 'para' };

/** What brings each new group, what helps it, and what is left over. */
export const REAGENTS: Record<NewGroup, { with: string; catalyst: string; rest: string }> = {
  Cl: { with: 'Cl₂', catalyst: 'AlCl₃', rest: 'HCl' },
  Br: { with: 'Br₂', catalyst: 'AlBr₃', rest: 'HBr' },
  'CH₃': { with: 'CH₃Cl', catalyst: 'AlCl₃', rest: 'HCl' },
  'NO₂': { with: 'HNO₃', catalyst: 'H₂SO₄', rest: 'H₂O' },
};

export const NEW_GROUPS = Object.keys(REAGENTS) as NewGroup[];

export const RING_PREDICTION: {
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
} = {
  setup:
    'Þegar bróm hvarfast við alkena sest bróm á bæði kolefnin í tvítenginu og {π-tengið} hverfur. Nú er bróm sett með benseni og hvatanum AlBr₃.',
  question: 'Hvað gerist við hringinn?',
  options: [
    { id: 'alagning', label: 'Bróm sest á tvö kolefni og eitt π-tengi hverfur' },
    { id: 'skipti', label: 'Bróm kemur í stað eins vetnis' },
    { id: 'ekkert', label: 'Ekkert gerist' },
  ],
  outcome: 'skipti',
  explanation:
    'π-rafeindirnar sex dreifast um allan hringinn og gera hann mjög stöðugan. Hann gefur bróminu par en lætur svo vetni fara og er þá aftur heill.',
};

/** Benzene with a group on it, written so that the group stands at the top of the drawing. */
export interface Nitrated {
  group: string;
  smiles: string;
  /** How much of the product has the new NO₂ in each place, in %. */
  share: Record<Place, number>;
}

/**
 * Where the nitro group landed when each of these was nitrated. OpenStax, Organic Chemistry,
 * section 16.4, table 16.1.
 */
export const NITRATIONS: readonly Nitrated[] = [
  { group: 'CH₃', smiles: 'Cc1ccccc1', share: { orto: 63, meta: 3, para: 34 } },
  { group: 'OH', smiles: 'Oc1ccccc1', share: { orto: 50, meta: 0, para: 50 } },
  { group: 'Cl', smiles: 'Clc1ccccc1', share: { orto: 35, meta: 1, para: 64 } },
  { group: 'Br', smiles: 'Brc1ccccc1', share: { orto: 43, meta: 1, para: 56 } },
  { group: 'NO₂', smiles: 'NO₂c1ccccc1', share: { orto: 7, meta: 91, para: 2 } },
  { group: 'COOH', smiles: 'OC(=O)c1ccccc1', share: { orto: 22, meta: 76, para: 2 } },
  { group: 'CHO', smiles: 'O=Cc1ccccc1', share: { orto: 19, meta: 72, para: 9 } },
  { group: 'COCH₃', smiles: 'CC(=O)c1ccccc1', share: { orto: 26, meta: 72, para: 2 } },
];

export const RING_SEARCH = {
  heading: 'Hvert fer næsti hópur?',
  body: 'Nú er einn hópur á hringnum fyrir og NO₂ bætist við. Veldu hópinn sem er fyrir og sjáðu hvar NO₂ lenti í mælingu.',
  question: 'Hvað eiga hóparnir sem senda NO₂ í meta sameiginlegt?',
  options: [
    {
      id: 'surefni',
      text: 'Það er súrefni í þeim',
      reply: 'OH er líka með súrefni en sendir NO₂ í ortó og para.',
    },
    {
      id: 'kolefni',
      text: 'Fyrsta atómið er kolefni',
      reply: 'CH₃ byrjar líka á kolefni en sendir NO₂ í ortó og para.',
    },
    {
      id: 'tvitengi',
      text: 'Fyrsta atómið hefur tvítengi við súrefni',
      reply: null,
    },
    {
      id: 'staerd',
      text: 'Fyrsta atómið er stórt',
      reply: 'Br er stærst af þessum atómum en sendir NO₂ í ortó og para.',
    },
  ],
  found:
    'Súrefnið á tvítenginu togar rafeindir út úr hringnum, mest frá ortó og para. Þess vegna lendir næsti hópur í meta. Hinir hóparnir eiga ótengt par á fyrsta atóminu eða eru kolefniskeðjur og þeir senda í ortó og para.',
};

export interface RingItem {
  id: string;
  smiles: string;
  adds: NewGroup;
  /** Its own name, where the naming engine has none: the names chemists use for these. */
  name?: string;
  /** The base a product's name is built on, where it has a name of its own. */
  base?: string;
}

export const RING_ITEMS: readonly RingItem[] = [
  { id: 'toluen-cl', smiles: 'Cc1ccccc1', adds: 'Cl' },
  { id: 'nitro-cl', smiles: 'NO₂c1ccccc1', adds: 'Cl' },
  { id: 'brom-nitro', smiles: 'Brc1ccccc1', adds: 'NO₂' },
  { id: 'syra-nitro', smiles: 'OC(=O)c1ccccc1', adds: 'NO₂', name: 'bensósýra' },
  { id: 'metoxy-metyl', smiles: 'COc1ccccc1', adds: 'CH₃' },
  { id: 'aldehyd-br', smiles: 'O=Cc1ccccc1', adds: 'Br', name: 'bensaldehýð' },
  { id: 'metyl-nitro-br', smiles: 'Cc1ccc(NO₂)cc1', adds: 'Br' },
  { id: 'metyl-nitro-nitro', smiles: 'Cc1ccccc1NO₂', adds: 'NO₂' },
];

export const ringName = ({ smiles, name }: RingItem): string =>
  name ?? nameMolecule(parseSmiles(smiles)).name;

const PREFIX: Record<NewGroup, string> = { Cl: 'klór', Br: 'bróm', 'CH₃': 'metýl', 'NO₂': 'nítró' };
const NUMBER: Record<Place, number> = { orto: 2, meta: 3, para: 4 };

export interface RingProduct {
  mol: Molecule;
  name: string;
  /** The new group's place from the one that was there, where there was one group. */
  place: string | null;
}

/** What the reaction mainly makes, each with its name. */
export function productsOf(item: RingItem): RingProduct[] {
  const mol = parseSmiles(item.smiles);
  const ring = ringOfSix(mol);
  const groups = groupsOn(mol);
  return ringProducts(mol, item.adds).map((product) => {
    const place = placeFrom(groups[0].at, ring.indexOf(product.carbon));
    return {
      mol: product.mol,
      name: item.name
        ? `${NUMBER[place]}-${PREFIX[item.adds]}${item.name}`
        : nameMolecule(product.mol).name,
      place: groups.length === 1 ? PLACE_WORDS[place] : null,
    };
  });
}

/** A group on the ring as its formula, read from the drawing: `CH₃`, `OCH₃`, `COOH`. */
export function groupFormula(mol: Molecule, atom: number): string {
  const { element } = mol.atoms[atom];
  if (element === 'NO₂' || isHalogen(element)) return element;
  const beyond = neighbours(mol, atom).filter((next) => !mol.atoms[next.atom].aromatic);
  const oxygens = beyond.filter((next) => mol.atoms[next.atom].element === 'O');
  if (element === 'O') return beyond.length > 0 ? 'OCH₃' : 'OH';
  if (element === 'C' && oxygens.length === 2) return 'COOH';
  if (element === 'C' && oxygens.length === 1) return 'CHO';
  if (element === 'C' && hydrogensOn(mol, atom) === 3) return 'CH₃';
  throw new Error(`"${mol.smiles}": a group with no formula here`);
}

export interface RingAnswer {
  group: NewGroup | null;
  places: readonly number[];
}

export const placesRight = (item: RingItem, places: readonly number[]): boolean => {
  const right = landsOn(parseSmiles(item.smiles));
  return places.length === right.length && right.every((at) => places.includes(at));
};

export const ringRight = (item: RingItem, { group, places }: RingAnswer): boolean =>
  group === item.adds && placesRight(item, places);

/** What is wrong with the student's answer: the group first, then its places. */
export function ringSlip(item: RingItem, { group, places }: RingAnswer): string {
  const right = landsOn(parseSmiles(item.smiles));
  const stray = places.some((at) => !right.includes(at));
  const where = stray
    ? 'Einhver merktur staður er ekki þar sem næsti hópur lendir helst. Hvert sendir hópurinn sem er fyrir?'
    : 'Merktu staðirnir eru réttir en fleiri koma til greina.';
  if (group === item.adds) {
    return `Hópurinn er réttur. ${where}`;
  }
  const from = REAGENTS[item.adds];
  const wrong = `${group} kemur ekki úr ${from.with}. Hvaða hluti af ${from.with} verður rafsækinn með ${from.catalyst}?`;
  return placesRight(item, places) ? `Staðirnir eru réttir. ${wrong}` : wrong;
}

const SENDS: Record<'meta' | 'orto-para', string> = {
  meta: 'í meta',
  'orto-para': 'í ortó og para',
};

/** Why the answer is right: where each group sends the next one, and what is left over. */
export function ringWhy(item: RingItem): string {
  const mol = parseSmiles(item.smiles);
  const [first, second] = groupsOn(mol).map(({ atom }) => ({
    formula: groupFormula(mol, atom),
    sends: SENDS[sends(mol, atom)],
    kind: sends(mol, atom),
  }));
  const { rest } = REAGENTS[item.adds];
  const reason =
    first.kind === 'meta'
      ? `Fyrsta atómið í ${first.formula} hefur tvítengi við súrefni, svo hópurinn sendir í meta.`
      : first.formula === 'CH₃'
        ? 'CH₃ er kolefniskeðja og sendir í ortó og para.'
        : `Fyrsta atómið í ${first.formula} á ótengt par, svo hópurinn sendir í ortó og para.`;
  const pointing = second
    ? `${first.formula} sendir ${first.sends} og ${second.formula} ${second.sends}. Hér benda báðir hóparnir á sömu staði.`
    : reason;
  return `${pointing} ${item.adds} kemur í stað vetnis og ${rest} verður afgangs.`;
}

export const RING_HINT =
  'Skoðaðu fyrsta atómið í hópnum sem er fyrir. Er það með tvítengi við súrefni? Þá fer næsti hópur í meta, annars í ortó og para.';
