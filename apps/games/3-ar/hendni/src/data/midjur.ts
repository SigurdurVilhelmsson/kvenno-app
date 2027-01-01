import { centresOf, isSaturated } from '@shared/engine/chirality';
import { fischerMolecule, type Fischer } from '@shared/engine/fischer';
import { hydrogensOn, parseSmiles, type Molecule } from '@shared/engine/molecule';

export const MIDJUR_TITLE = '2. Hendnimiðjur';

interface Item {
  id: string;
  name: string;
  why: string;
}
export interface LineItem extends Item {
  smiles: string;
}
export interface FischerItem extends Item {
  drawing: Fischer;
}
export type CentreItem = LineItem | FischerItem;

export const RIBOSE: Fischer = {
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings: [
    { left: 'H', right: 'OH' },
    { left: 'H', right: 'OH' },
    { left: 'H', right: 'OH' },
  ],
};
export const GLUCOSE: Fischer = {
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings: [
    { left: 'H', right: 'OH' },
    { left: 'OH', right: 'H' },
    { left: 'H', right: 'OH' },
    { left: 'H', right: 'OH' },
  ],
};
export const ALANINE: Fischer = {
  top: 'COOH',
  bottom: 'CH₃',
  crossings: [{ left: 'NH₂', right: 'H' }],
};

export const CENTRE_ITEMS: readonly CentreItem[] = [
  {
    id: 'klorhexan',
    name: '3-klórhexan',
    smiles: 'CCC(Cl)CCC',
    why: 'Á kolefninu eru Cl, H, etýl og própýl. Öll hin kolefnin bera tvö eða þrjú vetni.',
  },
  {
    id: 'dimetylpentan',
    name: '2,4-dímetýlpentan',
    smiles: 'CC(C)CC(C)C',
    why: 'Kolefni 2 og 4 bera bæði tvo CH₃-hópa. Á hinum kolefnunum eru tvö eða þrjú vetni.',
  },
  {
    id: 'bromklorbutan',
    name: '2-bróm-3-klórbútan',
    smiles: 'CC(Br)C(Cl)C',
    why: 'Hvort miðkolefnið um sig ber H, CH₃, halógen og svo hinn helming sameindarinnar.',
  },
  {
    id: 'metylpenten',
    name: '3-metýlpent-1-en',
    smiles: 'C=CC(C)CC',
    why: 'Á kolefni 3 eru H, CH₃, CH₂CH₃ og CH=CH₂. Kolefnin í tvítenginu bera aðeins þrjá hópa.',
  },
  {
    id: 'metylhringhexanon',
    name: '3-metýlhringhexanon',
    smiles: 'CC1CCCC(=O)C1',
    why: 'Frá kolefninu með CH₃ er styttra í C=O í aðra áttina um hringinn en hina. Hóparnir eru því allir ólíkir.',
  },
  {
    id: 'metylhringpentanol',
    name: '2-metýlhringpentanól',
    smiles: 'CC1CCCC1O',
    why: 'Kolefnin með CH₃ og OH eru hlið við hlið. Frá hvoru um sig er leiðin um hringinn ólík eftir átt.',
  },
  {
    id: 'mentol',
    name: 'mentól',
    smiles: 'CC1CCC(C(C)C)C(O)C1',
    why: 'Kolefnin þrjú í hringnum sem bera hóp eru öll hendnimiðjur. Miðkolefnið í ísóprópýlhópnum er það ekki, því að á því eru tveir CH₃-hópar.',
  },
  {
    id: 'alanin',
    name: 'alanín, amínósýra',
    drawing: ALANINE,
    why: 'Á kolefninu í krossinum eru NH₂, H, COOH og CH₃.',
  },
  {
    id: 'ribosi',
    name: 'ríbósi, sykra',
    drawing: RIBOSE,
    why: 'Kolefnin í krossunum bera öll H og OH, og það sem er fyrir ofan þau er ólíkt því sem er fyrir neðan. Kolefnið í CHO er í tvítengi og CH₂OH ber tvö vetni.',
  },
  {
    id: 'glukosi',
    name: 'glúkósi, sykra',
    drawing: GLUCOSE,
    why: 'Öll fjögur kolefnin í krossunum eru hendnimiðjur en endarnir ekki.',
  },
];

const SERINE: Fischer = {
  top: 'COOH',
  bottom: 'CH₂OH',
  crossings: [{ left: 'NH₂', right: 'H' }],
};
const ARABINOSE: Fischer = {
  ...RIBOSE,
  crossings: [{ left: 'OH', right: 'H' }, ...RIBOSE.crossings.slice(1)],
};
const MANNOSE: Fischer = {
  ...GLUCOSE,
  crossings: [{ left: 'OH', right: 'H' }, ...GLUCOSE.crossings.slice(1)],
};

/** The molecules of every other run, with the same things to notice. */
export const SECOND_CENTRE_ITEMS: readonly CentreItem[] = [
  {
    id: 'bromheptan',
    name: '3-brómheptan',
    smiles: 'CCC(Br)CCCC',
    why: 'Á kolefninu eru Br, H, etýl og bútýl. Öll hin kolefnin bera tvö eða þrjú vetni.',
  },
  {
    id: 'etylpentan',
    name: '3-etýlpentan',
    smiles: 'CCC(CC)CC',
    why: 'Kolefni 3 ber H og þrjá etýlhópa. Á hinum kolefnunum eru tvö eða þrjú vetni.',
  },
  {
    id: 'diklorpentan',
    name: '2,3-díklórpentan',
    smiles: 'CC(Cl)C(Cl)CC',
    why: 'Kolefni 2 ber H, CH₃, Cl og svo afganginn af keðjunni. Kolefni 3 ber H, Cl, etýl og afganginn hinum megin.',
  },
  {
    id: 'klorbuten',
    name: '3-klórbút-1-en',
    smiles: 'C=CC(Cl)C',
    why: 'Á kolefni 3 eru H, Cl, CH₃ og CH=CH₂. Kolefnin í tvítenginu bera aðeins þrjá hópa.',
  },
  {
    id: 'klorhringpentanon',
    name: '3-klórhringpentanon',
    smiles: 'ClC1CCC(=O)C1',
    why: 'Frá kolefninu með Cl er styttra í C=O í aðra áttina um hringinn en hina. Hóparnir eru því allir ólíkir.',
  },
  {
    id: 'klorhringhexanol',
    name: '2-klórhringhexanól',
    smiles: 'ClC1CCCCC1O',
    why: 'Kolefnin með Cl og OH eru hlið við hlið. Frá hvoru um sig er leiðin um hringinn ólík eftir átt.',
  },
  {
    id: 'ibuprofen',
    name: 'íbúprófen',
    smiles: 'CC(C)CC1=CC=C(C=C1)C(C)C(=O)O',
    why: 'Kolefnið næst COOH ber H, CH₃, COOH og hópinn með bensenhringnum. Kolefnið á hinum endanum með tvo CH₃-hópa er ekki hendnimiðja.',
  },
  {
    id: 'serin',
    name: 'serín, amínósýra',
    drawing: SERINE,
    why: 'Á kolefninu í krossinum eru NH₂, H, COOH og CH₂OH.',
  },
  {
    id: 'arabinosi',
    name: 'arabínósi, sykra',
    drawing: ARABINOSE,
    why: 'Kolefnin í krossunum bera öll H og OH, og það sem er fyrir ofan þau er ólíkt því sem er fyrir neðan. Kolefnið í CHO er í tvítengi og CH₂OH ber tvö vetni.',
  },
  {
    id: 'mannosi',
    name: 'mannósi, sykra',
    drawing: MANNOSE,
    why: 'Öll fjögur kolefnin í krossunum eru hendnimiðjur en endarnir ekki.',
  },
];

export const CENTRE_ROUNDS = [CENTRE_ITEMS, SECOND_CENTRE_ITEMS] as const;

export const FISCHER_NOTE =
  'Þetta er Fischer-teikning. Kolefni er í hverjum krossi. Láréttu tengin vísa að þér og þau lóðréttu frá þér.';

export const CENTRE_HINT =
  'Útilokaðu fyrst kolefni sem eru í tvítengi og þau sem bera tvö eða þrjú vetni. Skoðaðu svo hin, eitt í einu.';

export const moleculeOf = (item: CentreItem): Molecule =>
  'drawing' in item ? fischerMolecule(item.drawing).mol : parseSmiles(item.smiles);

export interface Marks {
  marked: readonly number[];
  none: boolean;
}

export function marksRight(item: CentreItem, { marked, none }: Marks): boolean {
  const centres = centresOf(moleculeOf(item));
  if (centres.length === 0) return none;
  return marked.length === centres.length && centres.every((id) => marked.includes(id));
}

/** What is wrong with the marks: the first mark that is no centre, or that some are missing. */
export function marksSlip(item: CentreItem, { marked, none }: Marks): string {
  if (none) return 'Hér er að minnsta kosti ein. Skoðaðu kolefnin sem bera mest eitt vetni.';
  const mol = moleculeOf(item);
  const centres = centresOf(mol);
  const wrong = marked.filter((id) => !centres.includes(id));
  if (wrong.some((id) => !isSaturated(mol, id)))
    return 'Þú merktir kolefni sem er í tvítengi. Það ber aðeins þrjá hópa.';
  if (wrong.some((id) => hydrogensOn(mol, id) > 1))
    return 'Þú merktir kolefni sem ber fleiri en eitt vetni. Þá eru tveir hópanna eins.';
  if (wrong.length > 0)
    return 'Á einu kolefnanna sem þú merktir eru tveir hópar eins. Fylgdu þeim út á enda.';
  return 'Þau kolefni sem þú merktir eru hendnimiðjur, en þær eru fleiri.';
}

const NUMBER_WORDS = ['Engin hendnimiðja', 'Ein hendnimiðja', 'Tvær hendnimiðjur'];
export function centresInWords(item: CentreItem): string {
  const count = centresOf(moleculeOf(item)).length;
  const words = NUMBER_WORDS[count] ?? `${count === 3 ? 'Þrjár' : 'Fjórar'} hendnimiðjur`;
  const marked = count === 1 ? 'merkt' : 'merktar';
  return count === 0 ? `${words}.` : `${words}, ${marked} með stjörnu á myndinni.`;
}
