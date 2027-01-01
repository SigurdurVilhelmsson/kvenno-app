/**
 * The problems Jafnvægisfastinn serves.
 *
 * **No answer is written down.** A problem names a reaction and the numbers a
 * student would be handed; the engine derives the expression, the quotient,
 * the extent and every ICE row. The same discipline as `1-ar/reynsluformulur`
 * and `3-ar/leysnijafnvaegi`, and for the same reason: `buffer-recipe-creator`
 * stored its Level 2 answers beside the data they came from and 13 of 29
 * disagreed with themselves, marking correct students wrong on three of the
 * six problems it served.
 */

import {
  CELSIUS_OFFSET,
  canConvertToKp,
  deltaNGas,
  directionFromQ,
  iceTable,
  kcExpression,
  kcToKp,
  kpExpression,
  R_GAS,
  reactionQuotient,
  totalPressure,
  type Amounts,
  type Direction,
  type IceResult,
  type Reaction,
} from '@shared/engine/equilibrium';

import { REACTIONS, reactionBy } from './reactions';

export type Difficulty = 'ledd' | 'mid' | 'thung';

/** "Write the expression for this reaction." */
export interface ExpressionProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  /** What the student should notice — the reason this one is in the set. */
  point: string;
}

export const EXPRESSION_PROBLEMS: ExpressionProblem[] = [
  {
    id: 'ozon',
    reaction: reactionBy('ozon'),
    difficulty: 'ledd',
    point: 'Stuðlarnir 3 og 2 verða veldisvísar.',
  },
  {
    id: 'ammoniak',
    reaction: reactionBy('ammoniak'),
    difficulty: 'ledd',
    point: 'Hvarfefnin eru tvö, svo nefnarinn er margfeldi en ekki summa.',
  },
  {
    id: 'ammoniakbruni',
    reaction: reactionBy('ammoniakbruni'),
    difficulty: 'mid',
    point: 'Efnin eru fjögur og stuðlarnir stærri, en reglan er sú sama.',
  },
  {
    id: 'kalksteinn',
    reaction: reactionBy('kalksteinn'),
    difficulty: 'thung',
    point: 'Bæði föstu efnin detta út. Eftir stendur styrkur CO₂ í nefnara og talan 1 í teljara.',
  },
  {
    id: 'kolefnistvisulfid-fast',
    reaction: reactionBy('kolefnistvisulfid-fast'),
    difficulty: 'thung',
    point: 'Kolefnið er fast efni og dettur út. Brennisteinninn er gas og er með.',
  },
  {
    id: 'brom',
    reaction: reactionBy('brom'),
    difficulty: 'thung',
    point:
      'Sama efnið er beggja vegna, sem vökvi og sem gas. Vökvinn dettur út, svo K er styrkur gassins. Skrifað með þrýstingi er það gufunarþrýstingurinn.',
  },
  {
    id: 'blyklorid',
    reaction: reactionBy('blyklorid'),
    difficulty: 'thung',
    point:
      'Saltið er fast og dettur út, svo K er margfeldi jónastyrkjanna. Fyrir torleyst sölt heitir það leysnimargfeldi og um það er viðfangsefnið Leysnijafnvægi.',
  },
];

/** "Here is a mixture and here is K — which way does it run?" */
export interface DirectionProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  amounts: Amounts;
  context: string;
  /** Derived. */
  q: number;
  k: number;
  direction: Direction;
}

/** The same problem with other amounts, for the next run. Left out, the problem stands as it was. */
interface Again {
  amounts: Amounts;
  /** Where the sentence about the first amounts is not true of these. */
  context?: string;
}

/** What round `round` poses of a list: the first run the amounts as written, the second the others. */
const posed = <T extends { context: string; again?: Again }>(p: T, round: number) =>
  round === 0 || !p.again
    ? null
    : { amounts: p.again.amounts, context: p.again.context ?? p.context };

const DIRECTION_ORDER: {
  reactionId: string;
  difficulty: Difficulty;
  amounts: Amounts;
  context: string;
  again?: Again;
}[] = [
  // The book's own three experiments on the water-gas shift, kept as a set:
  // one mixture well below K, one well above, and one close enough that
  // reading the numbers off is not enough.
  {
    reactionId: 'vatnsgas',
    difficulty: 'ledd',
    amounts: { CO: 0.02, 'H₂O': 0.02, 'CO₂': 0.004, 'H₂': 0.004 },
    context: 'Q er minna en K: of lítið er af myndefnum, svo meira myndast af þeim.',
    again: {
      amounts: { CO: 0.01, 'H₂O': 0.005, 'CO₂': 0.04, 'H₂': 0.03 },
      context: 'Q er miklu stærra en K: of mikið er af myndefnum, svo þau hvarfast til baka.',
    },
  },
  {
    reactionId: 'vatnsgas',
    difficulty: 'ledd',
    amounts: { CO: 0.011, 'H₂O': 0.0011, 'CO₂': 0.037, 'H₂': 0.046 },
    again: {
      amounts: { CO: 0.03, 'H₂O': 0.05, 'CO₂': 0.006, 'H₂': 0.005 },
      context: 'Q er minna en K: of lítið er af myndefnum, svo meira myndast af þeim.',
    },
    context: 'Q er miklu stærra en K: of mikið er af myndefnum, svo þau hvarfast til baka.',
  },
  {
    reactionId: 'vatnsgas',
    difficulty: 'mid',
    amounts: { CO: 0.0094, 'H₂O': 0.0025, 'CO₂': 0.0015, 'H₂': 0.0076 },
    again: {
      amounts: { CO: 0.008, 'H₂O': 0.004, 'CO₂': 0.003, 'H₂': 0.008 },
      context:
        'Áttin sést ekki á styrkjunum einum, það verður að reikna Q. Það er lítið eitt stærra en K.',
    },
    context:
      'Áttin sést ekki á styrkjunum einum, það verður að reikna Q. Það er lítið eitt minna en K.',
  },
  {
    reactionId: 'no2-n2o4',
    difficulty: 'ledd',
    amounts: { 'NO₂': 0.1, 'N₂O₄': 0 },
    again: {
      amounts: { 'NO₂': 0.05, 'N₂O₄': 0.6 },
      context:
        '[NO₂] fer í annað veldi í nefnaranum. Þar stendur því mjög lág tala og Q er stærra en K.',
    },
    context:
      'Ekkert myndefni er í blöndunni, svo Q er núll. Það er minna en hvaða K sem er, svo hvarfið hlýtur að ganga áfram.',
  },
  {
    reactionId: 'ammoniak',
    difficulty: 'mid',
    amounts: { 'N₂': 0.5, 'H₂': 0.5, 'NH₃': 0.5 },
    again: {
      amounts: { 'N₂': 1.0, 'H₂': 1.0, 'NH₃': 0.5 },
      context: 'Stuðlarnir verða veldisvísar, svo [NH₃] fer í annað veldi. Q er minna en K.',
    },
    context:
      'Styrkirnir eru allir jafnir, en Q er samt ekki 1: stuðlarnir verða veldisvísar og [H₂] fer í þriðja veldi. Q er stærra en K.',
  },
  {
    reactionId: 'vetnisjodid',
    difficulty: 'mid',
    amounts: { 'H₂': 0.1, 'I₂': 0.1, HI: 2.0 },
    again: {
      amounts: { 'H₂': 0.1, 'I₂': 0.1, HI: 0.5 },
      context: 'Meira er af HI en af hvarfefnunum, en K er stórt og Q er samt minna en K.',
    },
    context: 'Mikið er af HI og styrkur þess fer í annað veldi. Q er því stærra en K.',
  },
];

const directionProblems = (round: number): DirectionProblem[] =>
  DIRECTION_ORDER.map((p, i) => {
    const { amounts, context } = posed(p, round) ?? p;
    const reaction = reactionBy(p.reactionId);
    const k = reaction.constant?.value;
    if (k === undefined) throw new RangeError(`${p.reactionId} has no constant to compare against`);
    const q = reactionQuotient(reaction, amounts);
    return {
      id: `${p.reactionId}-${i}`,
      reaction,
      difficulty: p.difficulty,
      amounts,
      context,
      q,
      k,
      direction: directionFromQ(q, k),
    };
  });

/** The amounts of each run; the first run has those the phone tests play. */
export const DIRECTION_ROUNDS = [0, 1].map(directionProblems);
export const DIRECTION_PROBLEMS = DIRECTION_ROUNDS[0];

/** "Kc is this — what is Kp?" */
export interface KpProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  /** Derived. */
  deltaN: number;
  kc: number;
  kp: number;
  temperatureC: number;
  expression: string;
}

export const KP_PROBLEMS: KpProblem[] = REACTIONS.filter(canConvertToKp).map((reaction) => {
  const constant = reaction.constant!;
  const deltaN = deltaNGas(reaction);
  const temperatureC = constant.temperatureC!;
  return {
    id: `kp-${reaction.id}`,
    reaction,
    difficulty: deltaN === 0 ? 'ledd' : Math.abs(deltaN) === 1 ? 'mid' : 'thung',
    deltaN,
    kc: constant.value,
    kp: kcToKp(constant.value, deltaN, temperatureC),
    temperatureC,
    expression: kpExpression(reaction)!,
  };
});

/**
 * The two slips a Kc→Kp conversion invites, each of which lands on a value that can be
 * computed exactly: Δn taken the wrong way round (reactants minus products), and the
 * temperature left in °C inside R·T. Returns which one a student's answer matches, or null.
 *
 * The `veldisvisir` message used to name both of these as the cause of right digits with the
 * wrong power of ten. Neither produces that: each changes the digits as well, so they graded
 * `baedi` and got only "Hvorugt stemmir". They are diagnosed from the value instead.
 */
export type KpSlip = 'formerki' | 'celsius';

export function kpSlip(problem: KpProblem, value: number, tolerance = 0.02): KpSlip | null {
  if (problem.deltaN === 0 || !(value > 0)) return null;
  const near = (target: number) =>
    Number.isFinite(target) && target > 0 && Math.abs(value - target) / target <= tolerance;
  if (near(problem.kp)) return null;
  const t = problem.temperatureC + CELSIUS_OFFSET;
  if (near(problem.kc * Math.pow(R_GAS * t, -problem.deltaN))) return 'formerki';
  if (
    problem.temperatureC > 0 &&
    near(problem.kc * Math.pow(R_GAS * problem.temperatureC, problem.deltaN))
  )
    return 'celsius';
  return null;
}

/** "Start from this mixture — where does it end up?" */
export interface IceProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  initial: Amounts;
  context: string;
  /** Derived, all of it. */
  result: IceResult;
}

const ICE_ORDER: {
  reactionId: string;
  difficulty: Difficulty;
  initial: Amounts;
  context: string;
  again?: Again;
}[] = [
  {
    reactionId: 'pcl5',
    difficulty: 'ledd',
    initial: { 'PCl₅': 1.0, 'PCl₃': 0, 'Cl₂': 0 },
    again: {
      amounts: { 'PCl₅': 0.5, 'PCl₃': 0, 'Cl₂': 0 },
    },
    context:
      'x stendur tvisvar í teljaranum, svo jafnan er annars stigs. K er ekki nógu lítið til að sleppa megi x.',
  },
  {
    reactionId: 'blasyra',
    difficulty: 'ledd',
    initial: { HCN: 0.15, 'H⁺': 0, 'CN⁻': 0 },
    again: {
      amounts: { HCN: 0.4, 'H⁺': 0, 'CN⁻': 0 },
      context:
        'K er örsmátt, svo x er hverfandi á móti 0,40 M. HCN er veik sýra og K fyrir klofnun sýru heitir sýrufasti. Um hann er viðfangsefnið Sýrufastinn.',
    },
    context:
      'K er örsmátt, svo x er hverfandi á móti 0,15 M. HCN er veik sýra og K fyrir klofnun sýru heitir sýrufasti. Um hann er viðfangsefnið Sýrufastinn.',
  },
  {
    reactionId: 'nituroxid',
    difficulty: 'mid',
    initial: { 'N₂': 0.781, 'O₂': 0.21, NO: 0 },
    again: {
      amounts: { 'N₂': 1.562, 'O₂': 0.42, NO: 0 },
    },
    context:
      'Styrkirnir eru í sama hlutfalli og nitur og súrefni í andrúmsloftinu. K er svo lítið að aðeins örlítið myndast af NO, jafnvel við 2000 °C. Þess vegna myndast það helst þar sem mjög heitt er, eins og í bílvélum og eldingum.',
  },
  {
    reactionId: 'vetnisjodid',
    difficulty: 'mid',
    initial: { 'H₂': 1.0, 'I₂': 2.0, HI: 0 },
    again: {
      amounts: { 'H₂': 0.8, 'I₂': 0.5, HI: 0 },
    },
    context:
      'K er stórt, svo x er stór hluti af upphafsstyrknum og ekki má sleppa því. Jafnan er annars stigs.',
  },
  // The one problem that runs backwards (mobile-pass decision 96 (b)). Every
  // other problem starts with no products, so Q = 0 and the direction step's
  // answer was always forward. This is the book's own Tilraun 2 (ch13/m68798,
  // the worked example on predicting the direction, which says it runs
  // backwards), the same mixture part 2's direction task serves second.
  {
    reactionId: 'vatnsgas',
    difficulty: 'mid',
    initial: { CO: 0.011, 'H₂O': 0.0011, 'CO₂': 0.037, 'H₂': 0.046 },
    again: {
      amounts: { CO: 0.01, 'H₂O': 0.005, 'CO₂': 0.04, 'H₂': 0.03 },
      context:
        'Q er langt yfir K, svo hvarfið gengur afturábak: myndefnin minnka um x og hvarfefnin aukast um x.',
    },
    context:
      'Tilraun 2 úr kennslubókinni. Q er langt yfir K, svo hvarfið gengur afturábak: myndefnin minnka um x og hvarfefnin aukast um x.',
  },
  {
    reactionId: 'no2-n2o4',
    difficulty: 'thung',
    initial: { 'NO₂': 0.1, 'N₂O₄': 0 },
    again: {
      amounts: { 'NO₂': 0.2, 'N₂O₄': 0 },
    },
    context:
      'Stuðullinn 2 kemur tvisvar fyrir: breytingin er 2x og hún fer í annað veldi í nefnaranum. Jafnan er annars stigs.',
  },
  {
    reactionId: 'ammoniak',
    difficulty: 'thung',
    initial: { 'N₂': 1.0, 'H₂': 3.0, 'NH₃': 0 },
    again: {
      amounts: { 'N₂': 2.0, 'H₂': 6.0, 'NH₃': 0 },
      context:
        'Blandan er í hlutföllunum 1 : 3, eins og í jöfnunni, svo nefnarinn verður (2 − x) · (6 − 3x)³ = 27 · (2 − x)⁴. Þá má taka kvaðratrót beggja vegna og eftir stendur annars stigs jafna.',
    },
    context:
      'Blandan er í hlutföllunum 1 : 3, eins og í jöfnunni, svo nefnarinn verður 27 · (1 − x)⁴. Þá má taka kvaðratrót beggja vegna og eftir stendur annars stigs jafna.',
  },
];

const iceProblems = (round: number): IceProblem[] =>
  ICE_ORDER.map((p, i) => {
    const again = posed(p, round);
    const initial = again?.amounts ?? p.initial;
    const reaction = reactionBy(p.reactionId);
    const k = reaction.constant?.value;
    if (k === undefined) throw new RangeError(`${p.reactionId} has no constant`);
    return {
      id: `ice-${p.reactionId}-${i}`,
      reaction,
      difficulty: p.difficulty,
      initial,
      context: again?.context ?? p.context,
      result: iceTable(reaction, initial, k),
    };
  });

export const ICE_ROUNDS = [0, 1].map(iceProblems);
export const ICE_PROBLEMS = ICE_ROUNDS[0];

/** Problems where the shortcut holds, and where it does not. */
export const APPROXIMATION_HOLDS = ICE_PROBLEMS.filter((p) => p.result.approximationSafe);
export const APPROXIMATION_FAILS = ICE_PROBLEMS.filter((p) => !p.result.approximationSafe);

/**
 * ICE in partial pressures.
 *
 * **Not the concentration problems with the units relabelled.** The algebra is
 * identical — which is the point, and the engine is unit-agnostic for exactly
 * that reason — but three things are genuinely different, and each of the
 * problems below exists for one of them:
 *
 * 1. **The constant is a Kp the book states as a Kp.** Nothing is converted.
 * 2. **A heterogeneous system loses its solid from K entirely**, so the two
 *    gases the ammonium chloride releases are all there is, and they come out
 *    equal because the equation makes them 1 : 1.
 * 3. **Total pressure is an observable.** Where Δn ≠ 0 a manometer reads the
 *    extent directly. Where Δn = 0 it reads nothing at all, however far the
 *    reaction has run, and that is worth meeting once.
 */
export interface PressureProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  /** Partial pressures in atm. */
  initial: Amounts;
  context: string;
  /** The equation in x is of the third degree, and nothing in it may be dropped. */
  cubic?: true;
  /** Derived. */
  result: IceResult;
  initialTotal: number;
  /** Total pressure once it settles — `null` where Δn = 0 and it cannot move. */
  equilibriumTotal: number | null;
}

const PRESSURE_ORDER: {
  reactionId: string;
  difficulty: Difficulty;
  initial: Amounts;
  context: string;
  again?: Again;
  cubic?: true;
}[] = [
  {
    reactionId: 'brennisteinsvetni',
    difficulty: 'ledd',
    initial: { 'H₂S': 0.824, 'H₂': 0, 'S₂': 0 },
    again: {
      amounts: { 'H₂S': 0.55, 'H₂': 0, 'S₂': 0 },
      context:
        'Kp er örsmátt, svo breytingin er lítil á móti 0,550 atm. Aðferðin er sú sama og með styrk, aðeins einingin er önnur.',
    },
    context:
      'Kp er örsmátt, svo breytingin er lítil á móti 0,824 atm. Aðferðin er sú sama og með styrk, aðeins einingin er önnur.',
  },
  {
    reactionId: 'bromklorid',
    difficulty: 'mid',
    initial: { 'Cl₂': 0.6, 'Br₂': 0.9, BrCl: 0 },
    again: {
      amounts: { 'Cl₂': 0.8, 'Br₂': 0.5, BrCl: 0 },
    },
    context: 'Kp er lítið en ekki nógu lítið til að sleppa megi x. Jafnan er annars stigs.',
  },
  {
    reactionId: 'ammoniumklorid',
    difficulty: 'mid',
    // The solid gets a nominal amount because the type wants one; it is not
    // in K, gets no ICE row, and cannot move the answer — which a test checks.
    initial: { 'NH₄Cl': 1, 'NH₃': 0, HCl: 0 },
    context:
      'Fasta saltið er ekki í Kp, svo stæðan er margfeldi hlutþrýstings NH₃ og HCl. Þrýstingur þeirra er jafn, því jafnmikið myndast af báðum, svo hlutþrýstingur hvors þeirra er kvaðratrótin af Kp.',
  },
  {
    reactionId: 'nituroxidklorid',
    difficulty: 'thung',
    initial: { NO: 1.0, 'Cl₂': 1.0, NOCl: 0 },
    again: {
      amounts: { NO: 0.8, 'Cl₂': 1.2, NOCl: 0 },
    },
    cubic: true,
    context: 'Kp er stórt, svo nánast allt NO hvarfast og ekki má sleppa x.',
  },
];

const pressureProblems = (round: number): PressureProblem[] =>
  PRESSURE_ORDER.map((p, i) => {
    const again = posed(p, round);
    const initial = again?.amounts ?? p.initial;
    const reaction = reactionBy(p.reactionId);
    const k = reaction.constant?.value;
    if (k === undefined) throw new RangeError(`${p.reactionId} has no constant`);
    const result = iceTable(reaction, initial, k);
    const settled = Object.fromEntries(result.rows.map((r) => [r.formula, r.equilibrium]));
    // Not guarded: every gas is in K, so every gas has a row, so this cannot
    // throw for want of a pressure. Catching it would turn a data defect into a
    // silent `null` and the screen would quietly stop showing a reading.
    return {
      difficulty: p.difficulty,
      cubic: p.cubic,
      initial,
      context: again?.context ?? p.context,
      id: `p-${p.reactionId}-${i}`,
      reaction,
      result,
      initialTotal: totalPressure(reaction, initial),
      // Δn = 0 and the reading does not move, however far the reaction runs.
      equilibriumTotal: deltaNGas(reaction) === 0 ? null : totalPressure(reaction, settled),
    };
  });

export const PRESSURE_ROUNDS = [0, 1].map(pressureProblems);
export const PRESSURE_PROBLEMS = PRESSURE_ROUNDS[0];

/**
 * What part 3 actually serves: the concentration problems, then the
 * pressure ones.
 *
 * **One list, one screen, one method.** The algebra does not change when the
 * units do, and putting the pressure problems behind a separate screen would
 * teach the opposite — that ICE in atm is a second technique to learn rather
 * than the same one with a manometer instead of a flask. What the screen has
 * to know is only what differs: the unit its columns are labelled in, the
 * symbol beside the constant, and whether a total-pressure reading exists.
 */
export interface BeitaProblem {
  id: string;
  reaction: Reaction;
  difficulty: Difficulty;
  initial: Amounts;
  context: string;
  result: IceResult;
  /** `M` for concentrations, `atm` for partial pressures. */
  unit: 'M' | 'atm';
  /** No pen-and-paper way to x: the step says that a calculator solves this one. */
  cubic?: true;
  /** What the student is handed — `K` or `Kp`. */
  constantSymbol: 'K' | 'Kp';
  /** The expression, written in whichever of the two the problem uses. */
  expression: string;
  /**
   * The manometer, where there is one. `equilibrium` is `null` where Δn = 0:
   * the reading does not move however far the reaction runs, and saying so is
   * the whole point of that problem.
   */
  totals: { initial: number; equilibrium: number | null } | null;
}

const beitaProblems = (round: number): BeitaProblem[] => [
  ...ICE_ROUNDS[round].map((p): BeitaProblem => ({
    ...p,
    unit: 'M',
    constantSymbol: 'K',
    // Named as the line under it names its value: `K = 0,0211`, not `Kc` over `K`.
    expression: kcExpression(p.reaction).replace('Kc', 'K'),
    totals: null,
  })),
  ...PRESSURE_ROUNDS[round].map((p): BeitaProblem => {
    const expression = kpExpression(p.reaction);
    if (expression === null) {
      throw new RangeError(`${p.id} is served in atm but has no Kp expression`);
    }
    return {
      id: p.id,
      reaction: p.reaction,
      difficulty: p.difficulty,
      initial: p.initial,
      context: p.context,
      cubic: p.cubic,
      result: p.result,
      unit: 'atm',
      constantSymbol: 'Kp',
      expression,
      totals: { initial: p.initialTotal, equilibrium: p.equilibriumTotal },
    };
  }),
];

/** The same problems with other starting amounts on the second run, and so on round again. */
export const BEITA_ROUNDS = [0, 1].map(beitaProblems);
export const BEITA_PROBLEMS = BEITA_ROUNDS[0];
