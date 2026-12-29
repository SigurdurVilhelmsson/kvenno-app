/**
 * Keðjuhvarfið: how much fuel it takes before a chain reaction keeps going, and how the rods hold
 * it steady. A simplified picture with round numbers of its own: ten neutrons from four fissions,
 * and the student sees how many of them split a nucleus.
 */
export const KEDJA_TITLE = 'Keðjuhvarfið';

/** Neutrons drawn, from this many fissions: 2,5 from each, as uranium-235 gives on average. */
export const NEUTRONS = 10;
export const FISSIONS = 4;

/** How many of the ten split a new nucleus, by the amount of fuel, 1 to 5. */
const HITS = [2, 3, 4, 5, 6] as const;
export const AMOUNTS = HITS.length;
export const hitsAt = (amount: number): number => HITS[amount - 1];

/** Fissions caused by each fission. */
export const growth = (hits: number): number => hits / FISSIONS;

export const ROUNDS = 5;
export const START = 100;
/** Fissions in each round, the first one 100. */
export const roundsAt = (hits: number): number[] =>
  Array.from({ length: ROUNDS }, (_, i) => Math.round(START * growth(hits) ** i));

export type Fate = 'deyr' | 'jafnt' | 'vex';
export const fateOf = (hits: number): Fate =>
  hits < FISSIONS ? 'deyr' : hits === FISSIONS ? 'jafnt' : 'vex';
export const FATES: Readonly<Record<Fate, string>> = {
  deyr: 'Deyr út',
  jafnt: 'Helst jafnt',
  vex: 'Vex',
};

export const MAGN = {
  heading: 'Hve mikið þarf til að hvarfið haldi áfram?',
  body: 'Nifteindir úr klofnun kljúfa nýja kjarna eða sleppa út. Breyttu magninu af úrani-235 og finndu hvenær hvarfið deyr út, hvenær það helst jafnt og hvenær það vex.',
  found:
    'Í litlum mola sleppa flestar nifteindirnar út. Minnsta magn sem heldur keðjuhvarfinu gangandi heitir markmassi. Minna magn er undirmarkmassi og meira magn yfirmarkmassi.',
};

/** The reactor of the second page: fuel enough for growth, and rods that each take one neutron. */
export const RODS = 4;
export const REACTOR_HITS = 6;
export const START_RODS = 2;
export const START_POWER = 100;
export const GOAL = 200;
/** Above this the safety system pushes every rod in. */
export const LIMIT = 500;
/** Steps in a row at the same power that count as steady. */
export const STEADY_FOR = 3;
export const nextPower = (power: number, rods: number): number =>
  Math.round(power * growth(REACTOR_HITS - rods));
/** How many of the last steps left the power as it was. */
export function steadyFor(powers: readonly number[]): number {
  let steps = 0;
  while (steps + 1 < powers.length && powers.at(-1 - steps) === powers.at(-2 - steps)) steps += 1;
  return steps;
}
export const isSteady = (powers: readonly number[]): boolean =>
  powers.at(-1)! >= GOAL && steadyFor(powers) >= STEADY_FOR;

export const STYRING = {
  heading: 'Tvöfaldaðu aflið og haltu því jöfnu',
  body: 'Aflið er {100 MW}. Komdu því yfir {200 MW} og haltu því svo jöfnu í þrjú skref. Hver stöng sem er inni gleypir nifteindir.',
  found:
    'Aflið er jafnt þegar hver klofnun veldur einni nýrri, hvort sem aflið er mikið eða lítið. Til að auka það eru stangirnar dregnar út um stund og þeim svo ýtt aftur á sama stað.',
};

export const KEDJA_SUMMARY =
  'Hver klofnun gefur nýjar nifteindir. Ef að meðaltali ein þeirra veldur nýrri klofnun helst hvarfið jafnt. Magn eldsneytisins og hemilstangirnar ráða því hvort það deyr út, helst eða vex.';
