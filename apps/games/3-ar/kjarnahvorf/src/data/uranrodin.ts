import type { PredictionCard } from '@shared/components';
import { after, nuclide, type Nuclide } from '@shared/engine/nuclei';

/**
 * Úranröðin: from uranium-238 to lead-206, one decay at a time in any order the student likes.
 * The end can be reached in only one way, eight alpha and six beta decays, and the student sees
 * why: nothing but an alpha decay lowers the mass number. The order nature takes is drawn after.
 */
export const URANRODIN_TITLE = 'Úranröðin';

export type Step = 'alfa' | 'beta';

export const START = nuclide('U-238');
export const GOAL = nuclide('Pb-206');

/** The order in nature (m68854), read from the table of decays by `uranrodin.test.ts`. */
export const NATURE: readonly Step[] = [
  'alfa',
  'beta',
  'beta',
  'alfa',
  'alfa',
  'alfa',
  'alfa',
  'alfa',
  'beta',
  'beta',
  'alfa',
  'beta',
  'beta',
  'alfa',
];

/** Every nucleus on the way, the first one included. */
export const pathOf = (steps: readonly Step[]): Nuclide[] =>
  steps.reduce<Nuclide[]>((path, step) => [...path, after(path.at(-1)!, step)], [START]);

/** What the chart shows. Every order that leads to lead fits in it. */
export const VIEW = { protons: [75, 98], neutrons: [114, 148] } as const;

/** A step can be taken: to no lighter nucleus than the lead at the end, and not off the chart. */
export const canTake = (at: Nuclide, step: Step): boolean => {
  const { z, a } = after(at, step);
  return a >= GOAL.a && z <= VIEW.protons[1] && a - z >= VIEW.neutrons[0];
};

export const arrived = (at: Nuclide): boolean => at.a === GOAL.a && at.z === GOAL.z;

export const LEID = {
  heading: 'Hvaða leið liggur frá úrani til blýs?',
  body: 'Úran-238 er óstöðugt og verður að lokum að blýi-206. Veldu eina sundrun í einu þar til þú kemur þangað.',
  found:
    'Átta alfasundranir og sex betasundranir, í hvaða röð sem er. Aðeins alfasundrun lækkar massatöluna, svo massatalan segir til um fjölda alfasundrana. Betasundranirnar bæta svo upp róteindirnar.',
};

/** What a student who has the mass number right, but not the protons, is told. */
export const protonsOff = (at: Nuclide): string =>
  at.z < GOAL.z
    ? `Massatalan stemmir, en róteindirnar eru ${at.z} og eiga að vera ${GOAL.z}.`
    : `Massatalan stemmir, en róteindirnar eru orðnar ${at.z}. Taktu skref til baka.`;

export const ENDASTOD: PredictionCard = {
  setup:
    'Örvarnar sýna leiðina í náttúrunni. Blý-208 er líka stöðugur kjarni og er merkt á kortið.',
  question: 'Getur röðin endað á blýi-208?',
  options: [
    { id: 'faerri', label: 'Já, með einni alfasundrun færri' },
    { id: 'nei', label: 'Nei, aldrei' },
    { id: 'hagt', label: 'Já, en það tekur lengri tíma' },
  ],
  outcome: 'nei',
  explanation:
    'Massatalan lækkar um fjóra í hverri alfasundrun: 238, 234, 230 og þannig áfram niður í 210 og 206. Hún lendir aldrei á 208. Þar endar önnur röð, sú sem byrjar á þóríum-232.',
};

export const URANRODIN_SUMMARY =
  'Massatalan segir hve margar alfasundranirnar eru. Sætistalan segir svo hve margar betasundranir þarf með.';
