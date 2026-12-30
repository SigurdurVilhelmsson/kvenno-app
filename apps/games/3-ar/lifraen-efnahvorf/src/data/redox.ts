import type { PredictionOption } from '@shared/components';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles, type Molecule } from '@shared/engine/molecule';
import { sameMolecule } from '@shared/engine/sameMolecule';

import { reactiveCarbon, treated, type Agent, type Centre } from '../engine/redox';

export const REDOX_TITLE = '7. Oxun og afoxun';

/** One carbon oxidised as far as it goes with its chain whole, step by step. */
export const LADDER: readonly { smiles: string; carbon: number }[] = [
  { smiles: 'CC', carbon: 1 },
  { smiles: 'CCO', carbon: 1 },
  { smiles: 'CC=O', carbon: 1 },
  { smiles: 'CC(=O)O', carbon: 1 },
];

export const LADDER_PAGE = {
  heading: 'Hvað breytist við oxun?',
  body: 'Efnin fjögur eru í röð. Hvert þeirra er meira oxað en það næsta á undan. Skoðaðu tengi merkta kolefnisins í hverju efni.',
  question: 'Hvað gerist í hverju einasta skrefi?',
  options: [
    {
      id: 'atom',
      text: 'Súrefnisatómum í sameindinni fjölgar',
      reply: 'Etanól og etanal hafa bæði eitt súrefnisatóm. Samt er etanal meira oxað.',
    },
    {
      id: 'vetni',
      text: 'Sameindin missir vetni',
      reply: 'Etan og etanól hafa bæði sex vetnisatóm. Samt er etanól meira oxað.',
    },
    {
      id: 'tengi',
      text: 'Kolefnið fær fleiri tengi',
      reply: 'Merkta kolefnið hefur fjögur tengi í öllum efnunum.',
    },
    {
      id: 'surefni',
      text: 'Tengjum kolefnisins við súrefni fjölgar',
      reply: null,
    },
  ],
  found:
    'Tengjum kolefnisins við súrefni fjölgar um eitt í hverju skrefi og tengjum við vetni fækkar um eitt. Það er {oxun}. Á leiðinni til baka gerist hið gagnstæða og það er {afoxun}.',
};

export const GLASS_PREDICTION: {
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
} = {
  setup:
    'Í glösunum þremur er súr lausn af K₂Cr₂O₇, sem er sterkur oxari. Hún er appelsínugul en verður græn þegar hún oxar annað efni. Eitt alkóhól fer í hvert glas og þau eru hituð.',
  question: 'Í hvaða glasi helst liturinn appelsínugulur?',
  options: [
    { id: '1', label: 'Með 1° alkóhóli' },
    { id: '2', label: 'Með 2° alkóhóli' },
    { id: '3', label: 'Með 3° alkóhóli' },
  ],
  outcome: '3',
  explanation:
    'Oxarinn tekur vetni af kolefninu með OH-hópnum. Í 3° alkóhóli er ekkert vetni á því kolefni, svo ekkert gerist.',
};

export const GLASSES: readonly { degree: '1' | '2' | '3'; smiles: string }[] = [
  { degree: '1', smiles: 'CCCO' },
  { degree: '2', smiles: 'CC(O)C' },
  { degree: '3', smiles: 'CC(C)(C)O' },
];

export const AGENTS: Record<Agent, string> = {
  mild: 'mildum oxara',
  strong: 'K₂Cr₂O₇, sterkum oxara',
  reducer: 'sterkum afoxara',
  hydrogen: 'H₂ og hvatanum Pt',
};

export type RedoxKind = 'oxun' | 'afoxun' | 'hvorugt';
export const KINDS: readonly { value: RedoxKind; text: string }[] = [
  { value: 'oxun', text: 'Oxun' },
  { value: 'afoxun', text: 'Afoxun' },
  { value: 'hvorugt', text: 'Hvorugt' },
];

export interface RedoxItem {
  id: string;
  smiles: string;
  agent: Agent;
  /** Molecules that do not form, each with the reason. `null` stands for no reaction. */
  decoys: readonly { smiles: string | null; why: string }[];
}

const NOTHING_HAPPENS = 'Kolefnið er með tvítengi við súrefni og afoxarinn getur bætt vetni á það.';

export const REDOX_ITEMS: readonly RedoxItem[] = [
  {
    id: 'mildur-oxari',
    smiles: 'CCCO',
    agent: 'mild',
    decoys: [
      {
        smiles: 'CCC(=O)O',
        why: 'Hér er kolefnið oxað um tvö skref. Mildur oxari kemst ekki svo langt.',
      },
      {
        smiles: 'CC(=O)C',
        why: 'Hér hefur súrefnið færst á annað kolefni. Í hvarfinu helst það á sínum stað.',
      },
      {
        smiles: null,
        why: 'Tvö vetni eru á kolefninu með OH-hópnum, svo oxarinn hefur af nógu að taka.',
      },
    ],
  },
  {
    id: 'butanol-sterkur',
    smiles: 'CCCCO',
    agent: 'strong',
    decoys: [
      {
        smiles: 'CCCC=O',
        why: 'Hér stoppar oxunin eftir eitt skref. Sterkur oxari heldur áfram meðan vetni er á kolefninu.',
      },
      { smiles: 'CCCC', why: 'Hér hefur kolefnið misst tengi við súrefni. Við oxun fjölgar þeim.' },
      {
        smiles: null,
        why: 'Tvö vetni eru á kolefninu með OH-hópnum, svo oxarinn hefur af nógu að taka.',
      },
    ],
  },
  {
    id: 'pentanol-2',
    smiles: 'CCCC(O)C',
    agent: 'strong',
    decoys: [
      {
        smiles: 'CCCCC=O',
        why: 'Hér er C=O á enda keðjunnar. Súrefnið helst á því kolefni sem það var á.',
      },
      {
        smiles: 'CCCCC(=O)O',
        why: 'Karboxýlhópur kemst aðeins fyrir á enda keðju. Súrefnið helst á því kolefni sem það var á.',
      },
      { smiles: null, why: 'Eitt vetni er á kolefninu með OH-hópnum og oxarinn getur tekið það.' },
    ],
  },
  {
    id: 'thridja-stigs',
    smiles: 'CCC(C)(C)O',
    agent: 'strong',
    decoys: [
      {
        smiles: 'CCC(C)=O',
        why: 'Hér hefur kolefniskeðjan rofnað. Oxarinn slítur ekki tengi á milli kolefna hér.',
      },
      {
        smiles: 'CC(C)CC=O',
        why: 'Hér hefur súrefnið færst á annað kolefni. Í hvarfinu helst það á sínum stað.',
      },
      {
        smiles: 'CC(C)CC(=O)O',
        why: 'Hér hefur súrefnið færst á annað kolefni. Í hvarfinu helst það á sínum stað.',
      },
    ],
  },
  {
    id: 'hringur-afoxun',
    smiles: 'O=C1CCCCC1',
    agent: 'reducer',
    decoys: [
      { smiles: 'C1CCCCC1', why: 'Hér er súrefnið alveg farið. Afoxunin stoppar við OH-hópinn.' },
      {
        smiles: 'OC1CCCCC1O',
        why: 'Hér hefur súrefni bæst við. Afoxari bætir vetni á sameindina en ekki súrefni.',
      },
      { smiles: null, why: NOTHING_HAPPENS },
    ],
  },
  {
    id: 'syra-afoxun',
    smiles: 'CC(C)C(=O)O',
    agent: 'reducer',
    decoys: [
      {
        smiles: 'CC(C)C=O',
        why: 'Aldehýð afoxast auðveldar en sýra. Sterkur afoxari stoppar því ekki þar.',
      },
      { smiles: 'CC(C)C', why: 'Hér er súrefnið alveg farið. Afoxunin stoppar við OH-hópinn.' },
      { smiles: null, why: NOTHING_HAPPENS },
    ],
  },
  {
    id: 'hexen-vetni',
    smiles: 'CCC=CCC',
    agent: 'hydrogen',
    decoys: [
      {
        smiles: 'CCC(O)CCC',
        why: 'Hér hefur súrefni bæst við, en ekkert súrefni er í hvarfefnunum.',
      },
      {
        smiles: 'CCC#CCC',
        why: 'Hér hefur vetni farið af kolefnunum. Þá er það oxun en ekki afoxun.',
      },
      {
        smiles: null,
        why: 'π-tengið getur opnast og vetni sest á bæði kolefnin. Platínan er hvati fyrir það.',
      },
    ],
  },
  {
    id: 'aldehyd-sterkur',
    smiles: 'CC(C)CC=O',
    agent: 'strong',
    decoys: [
      {
        smiles: 'CC(C)CCO',
        why: 'Hér hefur tengi við súrefni tapast og vetni bæst við. Það er afoxun.',
      },
      {
        smiles: 'CC(C)CC',
        why: 'Hér er súrefnið alveg farið. Við oxun fjölgar tengjum við súrefni.',
      },
      {
        smiles: null,
        why: 'Eitt vetni er enn á kolefninu með C=O og sterkur oxari ræður við það.',
      },
    ],
  },
];

export const redoxProduct = ({ smiles, agent }: Pick<RedoxItem, 'smiles' | 'agent'>) =>
  treated(parseSmiles(smiles), agent);

export const kindOf = (item: Pick<RedoxItem, 'smiles' | 'agent'>): RedoxKind =>
  redoxProduct(item) === null
    ? 'hvorugt'
    : item.agent === 'mild' || item.agent === 'strong'
      ? 'oxun'
      : 'afoxun';

export interface RedoxOption {
  /** Its line, or `ekkert`. */
  id: string;
  mol: Molecule | null;
  name: string;
  right: boolean;
  why: string | null;
}

/** What can be chosen: what the reaction gives, and what it does not. */
export function redoxOptions(item: RedoxItem): RedoxOption[] {
  const product = redoxProduct(item);
  const decoys = item.decoys.map(({ smiles, why }): RedoxOption => {
    const mol = smiles === null ? null : parseSmiles(smiles);
    if (mol && product && sameMolecule(mol, product))
      throw new Error(`${item.id}: a wrong option is what forms`);
    return {
      id: smiles ?? 'ekkert',
      mol,
      name: mol ? nameMolecule(mol).name : 'Ekkert hvarf',
      right: false,
      why,
    };
  });
  return [
    {
      id: product?.smiles ?? 'ekkert',
      mol: product,
      name: product ? nameMolecule(product).name : 'Ekkert hvarf',
      right: true,
      why: null,
    },
    ...decoys,
  ];
}

export interface RedoxAnswer {
  kind: RedoxKind | null;
  product: string | null;
}

export const redoxRight = (item: RedoxItem, { kind, product }: RedoxAnswer): boolean =>
  kind === kindOf(item) && redoxOptions(item).find(({ right }) => right)!.id === product;

/** What is wrong with the student's answer: the product first, then what the reaction is called. */
export function redoxSlip(item: RedoxItem, { product }: RedoxAnswer): string {
  const chosen = redoxOptions(item).find(({ id }) => id === product)!;
  return (
    chosen.why ??
    'Myndefnið er rétt. Berðu saman tengi kolefnisins við súrefni og vetni fyrir og eftir hvarfið.'
  );
}

const FAMILY: Record<Centre, string> = {
  alcohol: 'alkóhól',
  aldehyde: 'aldehýð',
  ketone: 'ketón',
  acid: 'karboxýlsýra',
  alkene: 'alkeni',
};

/** Why it is right, from what the carbon was and what it became. */
export function redoxWhy(item: Pick<RedoxItem, 'smiles' | 'agent'>): string {
  const mol = parseSmiles(item.smiles);
  const product = redoxProduct(item);
  if (product === null) {
    return 'Þetta er 3° alkóhól og ekkert vetni er á kolefninu með OH-hópnum. Oxarinn hefur ekkert að taka.';
  }
  if (item.agent === 'hydrogen') {
    return `Vetni sest á bæði kolefnin í tvítenginu og úr verður ${nameMolecule(product).name}. Tengjum við vetni fjölgar, svo þetta er afoxun.`;
  }
  const from = FAMILY[reactiveCarbon(mol).kind];
  const to = FAMILY[reactiveCarbon(product).kind];
  return kindOf(item) === 'oxun'
    ? `Úr ${DATIVE[from]} verður ${to}. Tengjum kolefnisins við súrefni fjölgar og tengjum við vetni fækkar, svo þetta er oxun.`
    : `Úr ${DATIVE[from]} verður ${to}. Tengjum kolefnisins við súrefni fækkar og tengjum við vetni fjölgar, svo þetta er afoxun.`;
}

const DATIVE: Record<string, string> = {
  alkóhól: 'alkóhóli',
  aldehýð: 'aldehýði',
  ketón: 'ketóni',
  karboxýlsýra: 'karboxýlsýru',
  alkeni: 'alkena',
};

export const REDOX_HINT =
  'Finndu kolefnið með súrefninu og teldu vetnisatómin á því. Oxari getur aðeins tekið vetni sem er þar. Afoxari bætir vetni á það kolefni.';
