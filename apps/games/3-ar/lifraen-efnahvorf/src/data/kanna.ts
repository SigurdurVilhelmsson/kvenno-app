import type { PredictionOption } from '@shared/components';
import type { Rule } from '@shared/components/Sections';

import { atomOf, bondOf, type Arrow, type Scene, type Source } from '../engine/push';
import { boundsOf } from '../engine/sceneLayout';
import {
  AMMONIA_BESIDE,
  ETHENE_BESIDE,
  HYDROGEN_BROMIDE_BESIDE,
  HYDROXIDE_BROMOMETHANE,
  HYDROXIDE_BESIDE,
  PROTON,
  PROTON_ETHENE,
  shifted,
  TERT_BUTYL_BESIDE,
} from './scenes';

export const KANNA_TITLE = 'Hvar eru rafeindirnar?';

export interface Prediction {
  id: string;
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
}

export const WHICH_ATOM: Prediction = {
  id: 'kolefni',
  setup:
    'Hýdroxíðjón, OH⁻, rekst á brómmetan, CH₃Br. Bláu punktarnir eru ótengd rafeindapör. Súrefnið getur notað eitt þeirra í nýtt tengi.',
  question: 'Við hvaða atóm í CH₃Br tengist súrefnið?',
  options: [
    { id: 'vetni', label: 'Eitt af vetnisatómunum' },
    { id: 'kolefni', label: 'Kolefnisatómið' },
    { id: 'brom', label: 'Brómatómið' },
  ],
  outcome: 'kolefni',
  explanation:
    'Bróm er rafneikvæðara en kolefni og dregur rafeindirnar í tenginu til sín. Kolefnið verður þá svolítið jákvætt hlaðið, δ+, og dregur að sér neikvætt hlaðið súrefnið. Brómið fer með rafeindirnar úr gamla tenginu.',
};

export const WHERE_PROTON: Prediction = {
  id: 'tvitengi',
  setup: 'Vetnisjón, H⁺, á enga rafeind. Hún mætir eteni, sem er óhlaðið og á engin ótengd pör.',
  question: 'Hvað verður um H⁺?',
  options: [
    { id: 'ekkert', label: 'Ekkert, því eten er óhlaðið' },
    { id: 'tvitengi', label: 'Það tengist kolefni með pari úr tvítenginu' },
    { id: 'vetni', label: 'Það tengist einu af vetnisatómum etens' },
  ],
  outcome: 'tvitengi',
  explanation:
    'Í tvítengi eru tvö rafeindapör. Parið í π-tenginu er utan við línuna milli kjarnanna og er laust fyrir. Það myndar nýtt tengi við H⁺. Hitt kolefnið missir par og verður jákvætt hlaðið.',
};

/** The picture beside a prediction: what meets, the arrows of the step and where the atoms end. */
export interface Shown {
  scene: Scene;
  arrows: readonly Arrow[];
  after: Readonly<Record<string, [number, number]>>;
}

export const HYDROXIDE_MEETS_BROMOMETHANE: Shown = {
  scene: HYDROXIDE_BROMOMETHANE,
  arrows: [
    { from: { atom: 'O' }, to: 'C' },
    { from: { bond: 'C-Br' }, to: 'Br' },
  ],
  after: { O: [81, 70], Br: [250, 70] },
};

export const PROTON_MEETS_ETHENE: Shown = {
  scene: PROTON_ETHENE,
  arrows: [{ from: { bond: 'b-c' }, to: 'H' }],
  after: { H: [83, 42], b: [83, 110] },
};

/** A substance of the search. */
export interface Substance {
  id: string;
  /** Its button. */
  text: string;
  /** As it stands in an equation. */
  formula: string;
  scene: Scene;
  /** Partial charges, drawn on it from the start. */
  partial?: Readonly<Record<string, 'δ+' | 'δ−'>>;
}

interface Giver extends Substance {
  from: Source;
}

interface Taker extends Substance {
  to: string;
  /** The arrow of the bond that breaks as the new one forms. */
  lets?: Arrow;
}

export const GIVERS: readonly Giver[] = [
  {
    id: 'hydroxid',
    text: 'OH⁻',
    formula: 'OH⁻',
    scene: HYDROXIDE_BESIDE,
    from: { atom: 'O' },
  },
  {
    id: 'ammoniak',
    text: 'NH₃',
    formula: 'NH₃',
    scene: AMMONIA_BESIDE,
    from: { atom: 'N' },
  },
  {
    id: 'eten',
    text: 'Eten',
    formula: 'CH₂=CH₂',
    scene: ETHENE_BESIDE,
    from: { bond: 'e-f' },
  },
];

export const TAKERS: readonly Taker[] = [
  { id: 'proton', text: 'H⁺', formula: 'H⁺', scene: PROTON, to: 'H' },
  {
    id: 'katjon',
    text: '(CH₃)₃C⁺',
    formula: '(CH₃)₃C⁺',
    scene: TERT_BUTYL_BESIDE,
    to: 'C',
  },
  {
    id: 'vetnisbromid',
    text: 'HBr',
    formula: 'HBr',
    scene: HYDROGEN_BROMIDE_BESIDE,
    to: 'H',
    lets: { from: { bond: 'H-Br' }, to: 'Br' },
    partial: { H: 'δ+', Br: 'δ−' },
  },
];

/** The order of the buttons, with the two kinds mixed. */
export const SUBSTANCES: readonly Substance[] = [
  'vetnisbromid',
  'ammoniak',
  'katjon',
  'hydroxid',
  'eten',
  'proton',
].map((id) => [...GIVERS, ...TAKERS].find((each) => each.id === id)!);

export const substance = (id: string): Substance => SUBSTANCES.find((each) => each.id === id)!;

/** What comes of each pair that reacts. `push.test.ts` counts them against what the arrows make. */
const PRODUCTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  hydroxid: { proton: 'H₂O', katjon: '(CH₃)₃COH', vetnisbromid: 'H₂O + Br⁻' },
  ammoniak: { proton: 'NH₄⁺', katjon: '(CH₃)₃CNH₃⁺', vetnisbromid: 'NH₄⁺ + Br⁻' },
  eten: {
    proton: 'CH₃CH₂⁺',
    katjon: '(CH₃)₃CCH₂CH₂⁺',
    vetnisbromid: 'CH₃CH₂⁺ + Br⁻',
  },
};

/** Two of them in a sentence that begins with them: `Eten og OH⁻`, `OH⁻ og eten`. */
export const bothNames = (one: string, other: string): string =>
  `${substance(one).text} og ${other === 'eten' ? 'eten' : substance(other).text}`;

export interface Meeting {
  /** The two side by side. */
  scene: Scene;
  /** None where nothing happens. */
  arrows: readonly Arrow[];
  partial: NonNullable<Substance['partial']>;
  /** What is said of it. */
  finding: string;
  /** The reaction, where there is one. */
  equation?: string;
}

/** How far the pair stands from the atom that takes it. Both stand at the middle of their scenes. */
const REACH = 110;
/** The room between two that do not react. */
const APART = 20;

/** A scene whose atoms cannot be taken for those of the one beside it. */
const marked = (scene: Scene, mark: string): Scene => ({
  atoms: scene.atoms.map((each) => ({ ...each, id: mark + each.id })),
  bonds: scene.bonds.map(({ a, b, order }) => ({ a: mark + a, b: mark + b, order })),
});

const together = (one: Scene, other: Scene): Scene => ({
  atoms: [...one.atoms, ...other.atoms],
  bonds: [...one.bonds, ...other.bonds],
});

function react(giver: Giver, taker: Taker): Meeting {
  const { from } = giver;
  const target = atomOf(taker.scene, taker.to);
  const source =
    'atom' in from
      ? atomOf(giver.scene, from.atom)
      : atomOf(giver.scene, bondOf(giver.scene, from.bond).a);
  return {
    scene: together(shifted(giver.scene, -REACH, 0), taker.scene),
    arrows: [{ from, to: taker.to }, ...(taker.lets ? [taker.lets] : [])],
    partial: taker.partial ?? {},
    finding: `Nýtt tengi myndast á milli ${source.element} og ${target.element}.`,
    equation: `${giver.formula} + ${taker.formula} → ${PRODUCTS[giver.id][taker.id]}`,
  };
}

function pass(left: Substance, right: Substance): Meeting {
  const [one, other] = [left, right].map(({ scene }) => boundsOf(scene));
  const x = one.left + one.width + APART - other.left;
  const y = one.top + one.height / 2 - (other.top + other.height / 2);
  const partial = [left, right].flatMap(({ partial: own = {} }, k) =>
    Object.entries(own).map(([id, charge]) => [`${k}${id}`, charge] as const)
  );
  return {
    scene: together(marked(left.scene, '0'), marked(shifted(right.scene, x, y), '1')),
    arrows: [],
    partial: Object.fromEntries(partial),
    finding: `Ekkert tengi myndast. ${bothNames(left.id, right.id)} hvarfast ekki saman.`,
  };
}

/** Two of the six meeting, picked in either order. */
export function meet(one: string, other: string): Meeting {
  const either = ({ id }: Substance) => id === one || id === other;
  const [giver, taker] = [GIVERS.find(either), TAKERS.find(either)];
  return giver && taker ? react(giver, taker) : pass(substance(one), substance(other));
}

export const SEARCH_PAGE: {
  heading: string;
  body: string;
  question: string;
  rules: readonly Rule[];
  found: string;
} = {
  heading: 'Hvaða efni hvarfast saman?',
  body: 'Veldu tvö efni og sjáðu hvort nýtt tengi myndast á milli þeirra. Öll sex hvarfast við eitthvert hinna. Finndu að minnsta kosti eitt hvarf fyrir hvert efni.',
  question: 'Hvað þarf til að tvö þessara efna hvarfist?',
  rules: [
    {
      id: 'hledsla',
      text: 'Annað er neikvætt hlaðið og hitt jákvætt hlaðið',
      reply: 'NH₃ og HBr eru bæði óhlaðin og hvarfast samt.',
    },
    {
      id: 'por',
      text: 'Bæði eiga ótengd rafeindapör',
      reply: 'OH⁻ og NH₃ eiga bæði ótengd pör en hvarfast ekki saman.',
    },
    {
      id: 'gefur',
      text: 'Annað getur gefið rafeindapar og hitt er jákvætt hlaðið eða δ+',
      reply: null,
    },
    {
      id: 'roteind',
      text: 'Annað gefur hinu vetnisjón',
      reply: '(CH₃)₃C⁺ hvarfast án þess að nokkur vetnisjón fari á milli.',
    },
  ],
  found:
    'Efnið sem gefur parið er {kjarnsækið}: OH⁻, NH₃ og eten. Það á ótengt par eða π-tengi. Efnið sem tekur við því er {rafsækið}: H⁺, (CH₃)₃C⁺ og HBr. Það er jákvætt hlaðið eða δ+.',
};

export const KANNA_SUMMARY =
  'Efnahvarf verður þegar rafeindapar færist. Kjarnsækið efni gefur parið úr ótengdu pari eða π-tengi. Rafsækið efni tekur við því, af því að það er jákvætt hlaðið eða δ+.';
