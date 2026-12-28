/**
 * Kanna's predictions: five glasses the student calls before they are poured,
 * ahead of the free pouring (`docs/game-ux-standard.md`, "A prediction").
 *
 * The thing to discover is that a precipitate is a **new pairing** of the ions
 * in the glass, and that only the ions matter. The glasses are chosen so each
 * prediction after the first can be reasoned from the ones before it:
 *
 *  1. AgNO₃ + NaCl: two clear solutions give a solid.
 *  2. Which two of the four ions made it? The old pairs were dissolved in
 *     their bottles, so it is one of the two new ones.
 *  3. AgNO₃ + KCl: Ag⁺ and Cl⁻ meet again, with another partner beside them.
 *  4. NaCl + KNO₃: every pair has already been seen dissolved.
 *  5. Pb(NO₃)₂ + KI: KNO₃ can be ruled out, but whether Pb²⁺ and I⁻ hold
 *     together cannot be told from the glasses so far. That open question is
 *     what the table in part 1 answers.
 *
 * **Nothing here stores what happens.** Every outcome, every formula in an
 * option or an explanation and every line of the pair tables is derived from
 * `react()` and `solubility()`, the functions the rest of the game grades by,
 * so a prediction cannot disagree with the pouring bench that follows it. The
 * one stored fact per glass is the colour of its solid, which no rule gives.
 *
 * No rule is named and nothing is counted: Kanna ends `Lokið`.
 */

import { type Reaction, type Salt, makeSalt, react, solubility } from '../engine/precipitation';

type IonPair = [cation: string, anion: string];

/** Two solutions poured together. */
export interface Glass {
  reaction: Reaction;
  /** The four ions in the glass, in the order the bottles give them. */
  ions: string[];
  /** The colour of the solid, as an adjective agreeing with `botnfall`. */
  solidColour?: string;
}

/** One of the four ways a cation and an anion in the glass can pair up. */
export interface Pairing {
  id: string;
  salt: Salt;
  /** `Ag⁺ og Cl⁻` */
  ions: string;
  /** True for the two pairs the bottles held. */
  fromBottle: boolean;
  soluble: boolean;
}

function glass(a: IonPair, b: IonPair, solidColour?: string): Glass {
  const reaction = react(makeSalt(...a), makeSalt(...b));
  return { reaction, ions: [...a, ...b], solidColour };
}

/** The four pairings of a glass: the two bottles first, then the two new ones. */
export function pairingsOf({ reaction }: Glass): Pairing[] {
  const [a, b] = reaction.reactants;
  const make = (salt: Salt, fromBottle: boolean): Pairing => ({
    id: salt.formula,
    salt,
    ions: `${salt.cation.formula} og ${salt.anion.formula}`,
    fromBottle,
    soluble: solubility(salt).soluble,
  });
  return [
    make(a, true),
    make(b, true),
    make(makeSalt(a.cation.formula, b.anion.formula), false),
    make(makeSalt(b.cation.formula, a.anion.formula), false),
  ];
}

/** The one solid of a glass that gives one. Throws for any other glass. */
export function solidOf(g: Glass): Salt {
  const { precipitates, reactants } = g.reaction;
  if (precipitates.length !== 1) {
    throw new Error(
      `Kanna: ${reactants[0].formula} + ${reactants[1].formula} gives ${precipitates.length} solids, and the prediction needs exactly one`
    );
  }
  return precipitates[0];
}

/** The new pair that stays dissolved in a glass that gives one solid. */
function dissolvedNewPair(g: Glass): Pairing {
  const solid = solidOf(g);
  const rest = pairingsOf(g).filter((p) => !p.fromBottle && p.salt.formula !== solid.formula);
  if (rest.length !== 1 || !rest[0].soluble) {
    throw new Error(`Kanna: the glass with ${solid.formula} has no single dissolved new pair`);
  }
  return rest[0];
}

export const GLASSES = {
  silfur: glass(['Ag⁺', 'NO₃⁻'], ['Na⁺', 'Cl⁻'], 'Hvítt'),
  kalium: glass(['Ag⁺', 'NO₃⁻'], ['K⁺', 'Cl⁻'], 'Hvítt'),
  ekkert: glass(['Na⁺', 'Cl⁻'], ['K⁺', 'NO₃⁻']),
  bly: glass(['Pb²⁺', 'NO₃⁻'], ['K⁺', 'I⁻'], 'Gult'),
} satisfies Record<string, Glass>;

export type GlassId = keyof typeof GLASSES;

/** `Ag⁺, NO₃⁻, Na⁺ og Cl⁻` */
export function ionList(g: Glass): string {
  return `${g.ions.slice(0, -1).join(', ')} og ${g.ions[g.ions.length - 1]}`;
}

const CLEAR = 'taert';
const SOLID = 'botnfall';

const CLEAR_LABEL = 'Ekkert sést. Lausnin er áfram tær.';

/** Whether a glass turns cloudy, for the predictions that ask only that. */
const cloudyOrClear = (g: Glass): string => (g.reaction.formsPrecipitate ? SOLID : CLEAR);

const CLOUDY_OR_CLEAR = [
  { id: CLEAR, label: CLEAR_LABEL },
  { id: SOLID, label: 'Fast efni myndast og glasið verður skýjað.' },
];

export type KannaPredictionId = 'silfur' | 'par' | 'felagi' | 'ekkert' | 'bly';

export interface KannaPrediction {
  id: KannaPredictionId;
  /** The glass the prediction is about. */
  glass: GlassId;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  /** The option that is what happens: derived, never typed. */
  outcome: string;
  explanation: string;
}

const { silfur, kalium, ekkert, bly } = GLASSES;

const [silfurA, silfurB] = silfur.reaction.reactants;
const [kaliumA, kaliumB] = kalium.reaction.reactants;
const [ekkertA, ekkertB] = ekkert.reaction.reactants;
const [blyA, blyB] = bly.reaction.reactants;

const silfurSolid = solidOf(silfur);
const silfurRest = dissolvedNewPair(silfur);
const blySolid = solidOf(bly);
const blyRest = dissolvedNewPair(bly);
const ekkertNew = pairingsOf(ekkert).filter((p) => !p.fromBottle);

/**
 * The third glass has three ways to go: nothing, the solid of the first glass
 * again, or a solid of its own.
 */
function sameSolidOutcome(): string {
  if (!kalium.reaction.formsPrecipitate) return CLEAR;
  return solidOf(kalium).formula === silfurSolid.formula ? 'sama' : 'annad';
}

export const KANNA_PREDICTIONS: KannaPrediction[] = [
  {
    id: 'silfur',
    glass: 'silfur',
    setup: `Í öðru glasinu er lausn af ${silfurA.formula} og í hinu lausn af ${silfurB.formula}. Báðar eru tærar.`,
    question: 'Hvað gerist þegar lausnunum er hellt saman?',
    options: CLOUDY_OR_CLEAR,
    outcome: cloudyOrClear(silfur),
    explanation:
      'Báðar lausnirnar voru tærar, en saman gáfu þær fast efni sem var í hvorugu glasinu. Eitthvað nýtt varð til úr jónunum.',
  },
  {
    id: 'par',
    glass: 'silfur',
    setup: `Lausnirnar tvær lögðu til fjórar jónir: ${ionList(silfur)}.`,
    question: 'Tvær af jónunum fjórum mynduðu botnfallið. Hvaða tvær?',
    options: pairingsOf(silfur).map((p) => ({ id: p.id, label: p.ions })),
    outcome: silfurSolid.formula,
    explanation: `${silfurA.formula} og ${silfurB.formula} voru uppleyst í glösunum, svo þau pör mynda ekki fast efni. Þá eru tvö ný pör eftir. ${silfurRest.salt.formula} leysist upp í vatni, svo botnfallið er ${silfurSolid.formula}.`,
  },
  {
    id: 'felagi',
    glass: 'kalium',
    setup: `Nú er ${kaliumB.formula} í seinna glasinu í stað ${silfurB.formula}. Í hinu er ${kaliumA.formula} eins og áðan.`,
    question: 'Hvað gerist þegar þessum lausnum er hellt saman?',
    options: [
      { id: CLEAR, label: CLEAR_LABEL },
      { id: 'sama', label: `Sama botnfall og áðan, ${silfurSolid.formula}.` },
      { id: 'annad', label: `Annað botnfall, með ${kaliumB.cation.formula} í.` },
    ],
    outcome: sameSolidOutcome(),
    explanation: `${silfurSolid.cation.formula} og ${silfurSolid.anion.formula} hittust aftur og mynduðu sama fasta efnið. Það skiptir ekki máli hvort ${silfurB.cation.formula} eða ${kaliumB.cation.formula} fylgdi ${silfurSolid.anion.formula} í glasinu.`,
  },
  {
    id: 'ekkert',
    glass: 'ekkert',
    setup: `Nú eru lausnirnar ${ekkertA.formula} og ${ekkertB.formula}. Jónirnar eru ${ionList(ekkert)}.`,
    question: 'Hvað gerist þegar þeim er hellt saman?',
    options: CLOUDY_OR_CLEAR,
    outcome: cloudyOrClear(ekkert),
    explanation: `Ef jónirnar pöruðust á nýjan hátt yrðu til ${ekkertNew.map((p) => p.salt.formula).join(' og ')}. Bæði voru uppleyst í glösunum á undan, svo ekkert botnfall myndast. Jónirnar fjórar eru áfram hver fyrir sig í lausninni.`,
  },
  {
    id: 'bly',
    glass: 'bly',
    setup: `Nýjar jónir: í öðru glasinu er lausn af ${blyA.formula} og í hinu lausn af ${blyB.formula}.`,
    question: 'Hvað gerist þegar þessum lausnum er hellt saman?',
    options: [
      { id: CLEAR, label: CLEAR_LABEL },
      ...pairingsOf(bly)
        .filter((p) => !p.fromBottle)
        .map((p) => ({ id: p.id, label: `Botnfall myndast: ${p.salt.formula}.` })),
    ],
    outcome: bly.reaction.formsPrecipitate ? blySolid.formula : CLEAR,
    explanation: `${blyRest.salt.formula} gat það ekki verið: ${blyRest.ions} voru saman í tærri lausn áðan. En hvort ${blySolid.cation.formula} og ${blySolid.anion.formula} mynda fast efni sást ekki af fyrri glösunum. Það þarf að prófa, eða kunna reglurnar sem koma í næsta áfanga.`,
  },
];

/** What the mixed glass shows, in the words the pouring bench uses. */
export function mixedLine(g: Glass, name: boolean): string {
  if (!g.reaction.formsPrecipitate) return 'Ekkert botnfall. Lausnin er áfram tær.';
  const colour = g.solidColour ?? 'Fast';
  if (!name) return `${colour} fast efni myndast og sest á botninn. Það heitir botnfall.`;
  return `${g.solidColour ? `${g.solidColour} botnfall` : 'Botnfall'} myndast: ${solidOf(g).formula}`;
}
