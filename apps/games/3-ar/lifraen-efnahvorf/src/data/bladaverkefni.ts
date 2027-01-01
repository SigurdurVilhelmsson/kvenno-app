import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';
import { nameMolecule } from '@shared/engine/iupac';
import { type Molecule, parseSmiles } from '@shared/engine/molecule';

import {
  added,
  type Adds,
  alkeneEnds,
  cationOf,
  type Degree,
  degreeOf,
  hydrogenGoesTo,
} from '../engine/addition';
import { type Agent, treated } from '../engine/redox';
import type { NewGroup } from '../engine/ring';
import type { Reactant } from '../engine/substitute';
import { productsOf, REAGENTS, ringName } from './bensen';
import { productOf } from './skipti';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): four reactions finished,
 * an addition taken step by step, and SN1 set beside SN2. Every product and every name is worked
 * out from the structure by the engines the sections use.
 * Never take a task or a substance list from a class test, which is confidential.
 */

const nameOf = (mol: Molecule): string => nameMolecule(mol).name;

/** A product as the model answer draws it. */
export interface Drawn {
  mol: Molecule;
  name: string;
}

// ------------------------------------------------- 1. four reactions finished

interface Finished {
  /** What stands before the arrow, and what helps the reaction on. */
  from: string;
  helped?: string;
  products: readonly Drawn[];
  /** What is left over, as its formula. */
  rest?: string;
  why: string;
}

const swapped = (
  reactants: readonly [Reactant, Reactant],
  makes: string,
  why: string,
  helped?: string
): Finished => {
  const { mol, name, rest } = productOf({ id: 'blad', reactants, makes });
  const from = reactants
    .map((one) => ('formula' in one ? one.formula : nameOf(parseSmiles(one.smiles))))
    .join(' + ');
  return { from, helped, products: [{ mol, name }], rest, why };
};
const onRing = (smiles: string, adds: NewGroup, why: string): Finished => {
  const item = { id: 'blad', smiles, adds };
  const { with: reagent, catalyst, rest } = REAGENTS[adds];
  return {
    from: `${ringName(item)} + ${reagent}`,
    helped: catalyst,
    products: productsOf(item).map(({ mol, name }) => ({ mol, name })),
    rest,
    why,
  };
};
const addedTo = (smiles: string, adds: Adds, why: string): Finished => {
  const mol = parseSmiles(smiles);
  const product = added(mol, hydrogenGoesTo(mol)[0], adds);
  return {
    from: `${nameOf(mol)} + ${adds}`,
    helped: adds === 'H₂O' ? 'H⁺' : undefined,
    products: [{ mol: product, name: nameOf(product) }],
    why,
  };
};
const AGENT_NAMES: Record<Exclude<Agent, 'hydrogen'>, string> = {
  mild: 'mildur oxari',
  strong: 'K₂Cr₂O₇',
  reducer: 'sterkur afoxari',
};
const redox = (smiles: string, agent: keyof typeof AGENT_NAMES, why: string): Finished => {
  const mol = parseSmiles(smiles);
  const product = treated(mol, agent)!;
  return {
    from: `${nameOf(mol)} + ${AGENT_NAMES[agent]}`,
    products: [{ mol: product, name: nameOf(product) }],
    why,
  };
};

const SETS: Readonly<Record<string, readonly Finished[]>> = {
  hvorf: [
    swapped(
      [{ smiles: 'CCCCCBr' }, { formula: 'OH⁻' }],
      'alkóhól',
      'Kjarnsækið skiptihvarf. OH⁻ gefur kolefninu ótengt par og bróm fer sem Br⁻.'
    ),
    onRing(
      'NO₂c1ccccc1',
      'Br',
      'Rafsækið skiptihvarf. NO₂ er með tvítengi við súrefni og sendir næsta hóp í meta.'
    ),
    addedTo(
      'C=CCC',
      'HI',
      'Álagningarhvarf. Vetnið fer á kolefnið í tvítenginu sem hefur fleiri vetni og joð á hitt.'
    ),
    redox(
      'CCCC(O)C',
      'strong',
      'Oxun. Alkóhólið er 2°, svo að úr verður ketón og lengra fer oxunin ekki.'
    ),
  ],
  'hvorf-2': [
    swapped(
      [{ smiles: 'CC(=O)O' }, { smiles: 'OCCC' }],
      'ester',
      'Kjarnsækið skiptihvarf. OH-hópur sýrunnar fer og súrefnið í alkóhólinu kemur í staðinn.',
      'H⁺'
    ),
    onRing(
      'Cc1ccccc1',
      'NO₂',
      'Rafsækið skiptihvarf. CH₃ er kolefniskeðja og sendir næsta hóp í ortó og para.'
    ),
    addedTo(
      'C=C(C)C',
      'H₂O',
      'Álagningarhvarf. Vetnið fer á CH₂-endann og OH-hópurinn á kolefnið með CH₃-hópunum.'
    ),
    redox(
      'CCCCCO',
      'mild',
      'Oxun. Alkóhólið er 1° og mildur oxari stoppar við aldehýðið. Sterkur oxari færi alla leið í sýru.'
    ),
  ],
  'hvorf-3': [
    swapped(
      [{ smiles: 'CCCCl' }, { formula: 'NH₃' }],
      'amín',
      'Kjarnsækið skiptihvarf. Nitrið í NH₃ gefur kolefninu ótengt par og klór fer sem farhópur.'
    ),
    onRing(
      'COc1ccccc1',
      'Cl',
      'Rafsækið skiptihvarf. Súrefnið í OCH₃ á ótengt par, svo að hópurinn sendir í ortó og para.'
    ),
    addedTo(
      'C=C(C)CC',
      'HCl',
      'Álagningarhvarf. Vetnið fer á CH₂-endann og klór á kolefnið sem hefur fleiri kolefni í kringum sig.'
    ),
    redox(
      'CCCC=O',
      'reducer',
      'Afoxun. Vetni bætist á C=O og tengjum kolefnisins við súrefni fækkar.'
    ),
  ],
};

const LETTERS = ['a', 'b', 'c', 'd'] as const;
export const REACTION_PRODUCTS: Readonly<Record<string, readonly Drawn[]>> = Object.fromEntries(
  Object.entries(SETS).map(([id, set]) => [
    id,
    set.flatMap(({ products }, index) =>
      products.map(({ mol, name }) => ({ mol, name: `${LETTERS[index]}) ${name}` }))
    ),
  ])
);

const finishTask = (id: string): PaperTask => ({
  id,
  heading: 'Ljúktu við hvörfin',
  task: [
    'Í hvörfin fjögur vantar myndefnin. Teiknaðu grindarmyndir af lífrænu hvarfefnunum og myndefnunum.',
    'Skrifaðu líka nafn hvers myndefnis og tegund hvarfsins.',
  ],
  parts: SETS[id].map(({ from, helped }) => `{${from} →}${helped ? ` (hvati: ${helped})` : ''}`),
  solution: [
    'Teikningar af myndefnunum eru hér fyrir ofan.',
    ...SETS[id].flatMap(({ from, products, rest, why }, index) => {
      const made = products.map(({ name }) => `{${name}}`).join(' og ');
      return [`${LETTERS[index]}) {${from} →} ${made}${rest ? ` {+ ${rest}}` : ''}`, why];
    }),
  ],
  checks: [
    { id: 'teikningar', text: 'Myndefnin eru teiknuð og hvert kolefni hefur fjögur tengi.' },
    { id: 'stadur', text: 'Nýi hópurinn er á réttum stað í hverju myndefni.' },
    {
      id: 'badar',
      text: 'Ef tvö myndefni koma til greina á bensenhringnum eru þau bæði á blaðinu.',
    },
    { id: 'nofn', text: 'Hvert myndefni er með nafni.' },
    { id: 'tegund', text: 'Tegund hvarfs er skrifuð við hvert þeirra.' },
  ],
});

// ------------------------------------------------- 2. an addition, step by step

export interface Steps {
  /** The two cations that could form, the one that does first. */
  cations: readonly { mol: Molecule; plus: number; degree: Degree }[];
  product: Drawn;
}
interface Addition {
  smiles: string;
  adds: Exclude<Adds, 'H₂O'>;
}
const ADDITIONS: Readonly<Record<string, Addition>> = {
  alagning: { smiles: 'C=CC', adds: 'HBr' },
  'alagning-2': { smiles: 'C=C(C)CCC', adds: 'HCl' },
  'alagning-3': { smiles: 'CC1=CCCCC1', adds: 'HI' },
};
const IONS: Record<Addition['adds'], string> = { HCl: 'Cl⁻', HBr: 'Br⁻', HI: 'I⁻' };

const stepsOf = ({ smiles, adds }: Addition): Steps & { other: Drawn } => {
  const mol = parseSmiles(smiles);
  const [to] = hydrogenGoesTo(mol);
  const [away] = alkeneEnds(mol).filter((end) => end !== to);
  const cation = (hydrogen: number) => {
    const made = cationOf(mol, hydrogen);
    return { ...made, degree: degreeOf(made.mol, made.plus) };
  };
  const product = (hydrogen: number): Drawn => {
    const made = added(mol, hydrogen, adds);
    return { mol: made, name: nameOf(made) };
  };
  return { cations: [cation(to), cation(away)], product: product(to), other: product(away) };
};
export const ADDITION_STEPS: Readonly<Record<string, Steps>> = Object.fromEntries(
  Object.entries(ADDITIONS).map(([id, addition]) => [id, stepsOf(addition)])
);

function additionTask(id: string): PaperTask {
  const { smiles, adds } = ADDITIONS[id];
  const { cations, product, other } = stepsOf(ADDITIONS[id]);
  const [stable, less] = cations.map(({ degree }) => `${degree}°`);
  const alkene = nameOf(parseSmiles(smiles));
  const ion = IONS[adds];
  return {
    id,
    heading: 'Álagningarhvarf skref fyrir skref',
    task: [
      `{${alkene} + ${adds} →}`,
      'Hvarfið gerist í tveimur skrefum og katjón er á milli þeirra.',
    ],
    parts: [
      `Teiknaðu alkenann og báðar katjónirnar sem gætu myndast þegar H⁺ úr ${adds} tengist því.`,
      'Skrifaðu hvort hvor katjón er 1°, 2° eða 3°. Hvor þeirra myndast frekar og hvers vegna?',
      `Teiknaðu og nefndu myndefnið þegar ${ion} hefur tengst stöðugri katjóninni.`,
      'Hvaða efni myndast lítið sem ekkert af?',
    ],
    solution: [
      'Teikningarnar eru hér fyrir ofan.',
      'a) π-rafeindirnar í tvítenginu sækja í H⁺. Vetnið getur farið á hvort kolefnið sem er og plúsinn lendir þá á hinu.',
      `b) Önnur katjónin er ${stable} og hin ${less}. Sú sem er ${stable} er stöðugri og myndast frekar. Fleiri kolefni eru við hliðina á jákvætt hlaðna kolefninu og þau gefa því hluta af rafeindum sínum.`,
      `c) ${ion} gefur katjóninni par og úr verður {${product.name}}.`,
      `d) {${other.name}}. Það yrði til úr katjóninni sem er ${less}. Þetta er regla Markovnikovs: vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir.`,
    ],
    checks: [
      { id: 'katjonir', text: 'Báðar katjónirnar eru teiknaðar og plúsinn er á réttu kolefni.' },
      { id: 'grada', text: `Önnur katjónin er merkt ${stable} og hin ${less}.` },
      { id: 'hvers-vegna', text: 'Ég skrifa hvers vegna önnur katjónin er stöðugri.' },
      { id: 'myndefni', text: 'Myndefnið er teiknað og með nafni.' },
    ],
  };
}

// ------------------------------------------------- 3. SN1 beside SN2

const PRIMARY = nameOf(parseSmiles('CCCCBr'));
const TERTIARY = nameOf(parseSmiles('CC(C)(C)Br'));
export const LEIDIR_NAMES = { PRIMARY, TERTIARY };

const PATHS: PaperTask = {
  id: 'leidir',
  heading: 'SN1 eða SN2?',
  task: [
    `Í öðru glasinu er {${PRIMARY}} í NaOH-lausn. Í hinu er {${TERTIARY}} í vatni.`,
    'Í báðum glösunum kemur OH-hópur í stað bróms.',
  ],
  parts: [
    'Hvora leiðina fer hvarfið í hvoru glasi? Rökstyddu svarið með byggingu efnanna.',
    'Teiknaðu orkurit fyrir hvort hvarf. Merktu katjónina þar sem hún kemur fyrir.',
    'Styrkur OH⁻ er tvöfaldaður í báðum glösunum. Hvað verður um hraðann?',
  ],
  solution: [
    'Orkuritin eru hér fyrir ofan.',
    `a) {${PRIMARY}} fer SN2. Kolefnið með brómi er 1° og nóg pláss er fyrir OH⁻. Það tengist um leið og bróm fer. 1° katjón er líka of óstöðug til að SN1 gangi.`,
    `{${TERTIARY}} fer SN1. Kolefnið með brómi er 3° og CH₃-hóparnir þrír loka fyrir beina árás. Bróm fer fyrst og eftir verður 3° katjón, sem er stöðug.`,
    'b) SN2 er eitt skref, svo að einn toppur er á orkuritinu. SN1 er tvö skref, svo að topparnir eru tveir og katjónin er í lægðinni á milli þeirra. Fyrri toppurinn er hærri, því að bróm fer í hæga skrefinu.',
    'c) Hraðinn í SN2 tvöfaldast, því að OH⁻ tekur þátt í eina skrefinu. Í SN1 breytist hraðinn nánast ekkert, því að OH⁻ kemur ekki við sögu í hæga skrefinu.',
  ],
  checks: [
    { id: 'leid', text: 'Rétt leið er skrifuð við hvort efni.' },
    { id: 'rok', text: 'Ég nefni bæði plássið við kolefnið og stöðugleika katjónarinnar.' },
    { id: 'toppar', text: 'Orkurit SN2 er með einum toppi og orkurit SN1 með tveimur.' },
    { id: 'katjon', text: 'Katjónin er merkt í lægðina á milli toppanna.' },
    { id: 'hradi', text: 'Ég tengi áhrif OH⁻ á hraðann við hæga skrefið.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  ['hvorf', 'hvorf-2', 'hvorf-3'].map(finishTask),
  ['alagning', 'alagning-2', 'alagning-3'].map(additionTask),
  PATHS,
];
