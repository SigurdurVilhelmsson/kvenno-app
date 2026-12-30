import type { PredictionOption } from '@shared/components';
import { nameMolecule } from '@shared/engine/iupac';
import { hydrogensOn, parseSmiles } from '@shared/engine/molecule';

import {
  added,
  alkeneEnds,
  cationAfter,
  degreeOf,
  hydrogenGoesTo,
  type Adds,
  type Degree,
} from '../engine/addition';

export const ALAGNING_TITLE = '6. Álagningarhvörf';

export const DEGREES: readonly Degree[] = [1, 2, 3];
export const degreeWord = (degree: Degree): string => `${degree}°`;

export const ADD_PREDICTION: {
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
} = {
  setup:
    'HBr bætist við própen. Vetnið fer á annað kolefnið í tvítenginu og brómið á hitt, svo tvær sameindir koma til greina.',
  question: 'Hvor þeirra myndast?',
  options: [
    { id: '1', label: '1-brómprópan' },
    { id: '2', label: '2-brómprópan' },
    { id: 'baedi', label: 'Jafnmikið af báðum' },
  ],
  outcome: '2',
  explanation:
    'Nánast eingöngu 2-brómprópan myndast. Brómið kemur í seinna skrefinu. Í því fyrra fær annað kolefnið H⁺ og hitt verður jákvætt hlaðið. Skoðaðu næst hvora katjónina er auðveldara að mynda.',
};

export const ALKENES: readonly string[] = ['C=CC', 'C=C(C)C', 'CC(C)=CC'];

const HYDROGEN_COUNT = ['C', 'CH', 'CH₂', 'CH₃', 'CH₄'];

/** One way for the H⁺ to land: the carbon it goes on, and the cation that leaves. */
export interface Landing {
  alkene: string;
  hydrogen: number;
  /** The carbon as it was: `CH₂`. */
  carbon: string;
  degree: Degree;
  /** The product comes this way. */
  main: boolean;
}

export const LANDINGS: readonly Landing[] = ALKENES.flatMap((alkene) => {
  const mol = parseSmiles(alkene);
  return [...alkeneEnds(mol)]
    .sort((x, y) => hydrogensOn(mol, y) - hydrogensOn(mol, x))
    .map((hydrogen) => ({
      alkene,
      hydrogen,
      carbon: HYDROGEN_COUNT[hydrogensOn(mol, hydrogen)],
      degree: degreeOf(mol, cationAfter(mol, hydrogen)),
      main: hydrogenGoesTo(mol).includes(hydrogen),
    }));
});

export const ADD_SEARCH = {
  heading: 'Hvert fer vetnið?',
  body: 'Ýttu á kolefnin tvö í tvítenginu til skiptis. H⁺ sest á það sem þú velur og hitt verður jákvætt hlaðið. Prófaðu öll þrjú alkenin.',
  question: 'Hvort kolefnið í tvítenginu fær vetnið?',
  options: [
    {
      id: 'endi',
      text: 'Það sem er á enda keðjunnar',
      reply:
        'Í 2-metýlbút-2-eni er hvorugt kolefnið á enda. Samt fer vetnið nær allt á annað þeirra.',
    },
    {
      id: 'kolefni',
      text: 'Það sem er tengt við fleiri kolefni',
      reply: 'CH í própeni er tengt við tvö kolefni en CH₂ aðeins við eitt. Vetnið fer samt á CH₂.',
    },
    {
      id: 'vetni',
      text: 'Það sem hefur fleiri vetni fyrir',
      reply: null,
    },
    {
      id: 'katjon',
      text: 'Það sem yrði að stöðugri katjón',
      reply: 'Kolefnið sem fær vetnið verður ekki að katjón. Það er hitt kolefnið sem fær plúsinn.',
    },
  ],
  found:
    'Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir. Þá lendir plúsinn á hinu, sem hefur fleiri kolefni í kringum sig, og katjónin verður stöðugri. Þetta er {regla Markovnikovs}.',
};

export interface AddItem {
  id: string;
  smiles: string;
  adds: Adds;
}

export const ADD_ITEMS: readonly AddItem[] = [
  { id: 'butenhcl', smiles: 'C=CCC', adds: 'HCl' },
  { id: 'metylpropen-hi', smiles: 'C=C(C)C', adds: 'HI' },
  { id: 'penten-vatn', smiles: 'C=CCCC', adds: 'H₂O' },
  { id: 'hringur-hbr', smiles: 'CC1=CCCC1', adds: 'HBr' },
  { id: 'metylbuten-vatn', smiles: 'CC(C)=CC', adds: 'H₂O' },
  { id: 'metylpenten-hbr', smiles: 'C=CCC(C)C', adds: 'HBr' },
  { id: 'hringpenten-hcl', smiles: 'C1=CCCC1', adds: 'HCl' },
];

export interface AddAnswer {
  hydrogen: number | null;
  degree: Degree | null;
}

const molOf = ({ smiles }: AddItem) => parseSmiles(smiles);

/** The degree of the cation that is formed. Where the two carbons are even both leave the same. */
export const cationDegree = (item: AddItem): Degree => {
  const mol = molOf(item);
  return degreeOf(mol, cationAfter(mol, hydrogenGoesTo(mol)[0]));
};

export const hydrogenRight = (item: AddItem, { hydrogen }: AddAnswer): boolean =>
  hydrogen !== null && hydrogenGoesTo(molOf(item)).includes(hydrogen);

export const addRight = (item: AddItem, answer: AddAnswer): boolean =>
  hydrogenRight(item, answer) && answer.degree === cationDegree(item);

export function addProduct(item: AddItem) {
  const mol = molOf(item);
  const product = added(mol, hydrogenGoesTo(mol)[0], item.adds);
  return { mol: product, name: nameMolecule(product).name };
}

/** What is wrong with the student's answer: the carbon first, then the cation. */
export function addSlip(item: AddItem, answer: AddAnswer): string {
  const mol = molOf(item);
  const hydrogen = answer.hydrogen!;
  if (!alkeneEnds(mol).includes(hydrogen)) {
    return 'Þetta kolefni er ekki í tvítengi. H⁺ sækir í π-rafeindirnar, svo það lendir á öðru kolefninu í tvítenginu.';
  }
  if (!hydrogenRight(item, answer)) {
    return `Ef vetnið fer hingað verður hitt kolefnið í tvítenginu jákvætt hlaðið og katjónin ${degreeWord(degreeOf(mol, cationAfter(mol, hydrogen)))}. Er hægt að fá stöðugri katjón?`;
  }
  return 'Vetnið er á réttum stað. Teldu aftur kolefnin sem eru tengd beint við jákvætt hlaðna kolefnið.';
}

const JOINED: Record<Adds, string> = {
  HCl: 'Cl⁻ gefur henni svo par',
  HBr: 'Br⁻ gefur henni svo par',
  HI: 'I⁻ gefur henni svo par',
  'H₂O': 'Vatn gefur henni svo par og H⁺ fer aftur af súrefninu',
};

/** Why it is right: where the H goes, which cation that leaves, and what gives it a pair. */
export function addWhy(item: AddItem): string {
  const mol = molOf(item);
  const carbons = hydrogenGoesTo(mol);
  const degree = degreeWord(cationDegree(item));
  const first =
    carbons.length === 2
      ? `Kolefnin í tvítenginu eru jafngild, svo katjónin verður ${degree} á hvort þeirra sem vetnið fer.`
      : `Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni og katjónin verður ${degree}.`;
  return `${first} ${JOINED[item.adds]}. Myndefnið heitir ${addProduct(item).name}.`;
}

export const ADD_HINT =
  'Teldu vetnisatómin á báðum kolefnum tvítengisins. Vetnið fer þangað sem fleiri eru fyrir. Gráða katjónar er fjöldi kolefna sem tengjast jákvætt hlaðna kolefninu.';
