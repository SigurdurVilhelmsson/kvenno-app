/**
 * Tegundir efnahvarfa: the three kinds of reaction the spring course teaches
 * beside balancing (Siggi, 2026-12-22: samruni, niðurbrot and bruni, and no
 * displacement reactions in year 1). The names are `ordabok.md`'s:
 * `samrunaefnahvarf`, `niðurbrotsefnahvarf`, `brunaefnahvarf`.
 *
 * Two steps, as the course does them: say which kind an equation is, then
 * predict what forms and balance it. A reaction that is two kinds at once
 * (hydrogen burning is a combination and a combustion) accepts either.
 */
import { REACTIONS, type Reaction } from './reactions';

export type Kind = 'samruni' | 'nidurbrot' | 'bruni';

export const KIND_ORDER: Kind[] = ['samruni', 'nidurbrot', 'bruni'];

export const KIND_LABEL: Record<Kind, string> = {
  samruni: 'Samrunaefnahvarf',
  nidurbrot: 'Niðurbrotsefnahvarf',
  bruni: 'Brunaefnahvarf',
};

/** What gives each kind away: one sentence, shown on the teaching page and with verdicts. */
export const KIND_SIGN: Record<Kind, string> = {
  samruni: 'Tvö eða fleiri efni sameinast í eitt efni.',
  nidurbrot: 'Eitt efni brotnar niður í tvö eða fleiri efni.',
  bruni: 'Efni hvarfast við súrefni, O₂, og gefur frá sér varma og ljós.',
};

/**
 * What a combustion forms. Taught on the opening page and asked for later, so
 * it is not part of `KIND_SIGN`: a first wrong prediction must not be answered
 * with the products.
 */
export const COMBUSTION_RULE = 'Efni úr kolefni og vetni mynda þá CO₂ og H₂O.';

/**
 * One example of each kind for the teaching page. None of them is asked about
 * later, so the page gives no answer away.
 */
export const KIND_EXAMPLE: Record<Kind, { equation: string; context: string }> = {
  samruni: {
    equation: '2 Na(s) + Cl₂(g) → 2 NaCl(s)',
    context: 'Natríum og klór mynda matarsalt.',
  },
  nidurbrot: {
    equation: '2 NaN₃(s) → 2 Na(s) + 3 N₂(g)',
    context: 'Natríumasíð blæs upp loftpúða í bíl.',
  },
  bruni: {
    equation: '2 C₄H₁₀(g) + 13 O₂(g) → 8 CO₂(g) + 10 H₂O(g)',
    context: 'Bútan brennur í kveikjara.',
  },
};

export interface KindItem {
  type: 'kind';
  id: string;
  equation: string;
  context?: string;
  /** Every kind the reaction is; any one of them is a right answer. */
  kinds: Kind[];
  /** Why this one, where the equation could mislead. */
  note?: string;
}

export interface ProductsItem {
  type: 'products';
  id: string;
  reaction: Reaction;
  context: string;
  kind: Kind;
  /** What could form; `right` is one of them. */
  options: string[];
  right: string;
  /** Why those products, shown once the item is settled. */
  note: string;
}

export interface BalanceItem {
  type: 'balance';
  id: string;
  reaction: Reaction;
  context: string;
}

export type ReactionKindItem = KindItem | ProductsItem | BalanceItem;

const byId = (id: number): Reaction => {
  const reaction = REACTIONS.find((r) => r.id === id);
  if (!reaction) throw new Error(`reaction-kinds: no reaction ${id} in reactions.ts`);
  return reaction;
};

/** Water split by a current: not among the levels' equations. */
const ELECTROLYSIS: Reaction = {
  id: 101,
  reactants: [{ formula: 'H₂O', elements: { H: 2, O: 1 }, coefficient: 2 }],
  products: [
    { formula: 'H₂', elements: { H: 2 }, coefficient: 2 },
    { formula: 'O₂', elements: { O: 2 }, coefficient: 1 },
  ],
  difficulty: 'easy',
};

export const KIND_ITEMS: KindItem[] = [
  {
    type: 'kind',
    id: 'kalksteinn',
    equation: 'CaCO₃(s) → CaO(s) + CO₂(g)',
    context: 'Kalksteinn er hitaður í ofni.',
    kinds: ['nidurbrot'],
  },
  {
    type: 'kind',
    id: 'metan',
    equation: 'CH₄(g) + 2 O₂(g) → CO₂(g) + 2 H₂O(g)',
    context: 'Jarðgas brennur á gaseldavél.',
    kinds: ['bruni'],
    note: 'Tvö efni hvarfast, en tvö efni myndast líka, svo að þetta er ekki samruni.',
  },
  {
    type: 'kind',
    id: 'ammoniak',
    equation: 'N₂(g) + 3 H₂(g) → 2 NH₃(g)',
    context: 'Ammoníak er búið til úr nitri og vetni.',
    kinds: ['samruni'],
    note: 'Súrefni kemur hvergi við sögu, svo að þetta er ekki bruni.',
  },
  {
    type: 'kind',
    id: 'klorat',
    equation: '2 KClO₃(s) → 2 KCl(s) + 3 O₂(g)',
    context: 'Kalíumklórat er hitað.',
    kinds: ['nidurbrot'],
    note: 'Hér myndast súrefni. Í bruna er súrefni hvarfefni, ekki myndefni.',
  },
  {
    type: 'kind',
    id: 'vetni',
    equation: '2 H₂(g) + O₂(g) → 2 H₂O(g)',
    context: 'Vetni brennur með hvelli.',
    kinds: ['samruni', 'bruni'],
    note: 'Þetta hvarf er hvort tveggja: tvö efni sameinast í eitt, og vetnið brennur í súrefni.',
  },
  {
    type: 'kind',
    id: 'peroxid',
    equation: '2 H₂O₂(aq) → 2 H₂O(l) + O₂(g)',
    context: 'Vetnisperoxíð freyðir á sári.',
    kinds: ['nidurbrot'],
  },
];

/** Each equation is asked twice: what forms, then the balanced equation. */
const PREDICTED: ProductsItem[] = [
  {
    type: 'products',
    id: 'magnesium',
    reaction: byId(3),
    context: 'Magnesíumborði brennur í súrefni með skæru hvítu ljósi.',
    kind: 'samruni',
    options: ['MgO', 'MgO₂', 'Mg₂O', 'Mg + O'],
    right: 'MgO',
    note: 'Málmur og málmleysingi sameinast í jónaefni. Magnesíum myndar Mg²⁺ og súrefni O²⁻, svo að formúlan er MgO.',
  },
  {
    type: 'products',
    id: 'rafgreining',
    reaction: ELECTROLYSIS,
    context: 'Vatn er klofið í frumefni sín með rafstraumi.',
    kind: 'nidurbrot',
    options: ['H₂ + O₂', 'H + O', 'H₂ + O', 'H₂O₂ + H₂'],
    right: 'H₂ + O₂',
    note: 'Vetni og súrefni eru tvíatóma sameindir sem frumefni: H₂ og O₂.',
  },
  {
    type: 'products',
    id: 'propan',
    reaction: byId(15),
    context: 'Própan, C₃H₈, brennur á gasgrilli.',
    kind: 'bruni',
    options: ['CO₂ + H₂O', 'C + H₂O', 'CO₂ + H₂', 'C₃H₈O₂'],
    right: 'CO₂ + H₂O',
    note: 'Þegar efni úr kolefni og vetni brennur með nægu súrefni fer allt kolefnið í CO₂ og allt vetnið í H₂O.',
  },
];

export const PRODUCT_ITEMS: ReactionKindItem[] = PREDICTED.flatMap((item) => [
  item,
  { type: 'balance', id: `${item.id}-stilla`, reaction: item.reaction, context: item.context },
]);

/** The whole practice, in the order it is played: recognise first, then predict and balance. */
export const REACTION_KIND_ITEMS: ReactionKindItem[] = [...KIND_ITEMS, ...PRODUCT_ITEMS];
