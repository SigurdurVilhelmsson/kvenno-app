/**
 * Kanna: three predictions before part 1. A formula on paper is flat and the molecule is not;
 * lone pairs take room; and the shape decides whether a molecule of polar bonds is polar.
 *
 * Each outcome is the book's (Efnafræði 2e, kafli 7, „Sameindabygging og skautun“, m68742):
 * metan is a ferflötungur with 109,5° between its bonds; vatn is bent „með horn sem er aðeins
 * minna en 109,5°. Reyndar er tengihornið 104,5°“, because „ótengd rafeindapör taka stærri svæði
 * en tengirafeindir“; and skautaðar sameindir „raða sér upp þegar þær eru settar í rafsvið“.
 * The tetrahedral angle and which of the two molecules is polar are worked out, the first from
 * the shape's corners and the second by adding the bond moments.
 */
import { formatDecimal } from '@shared/utils';

import { SHAPE_SITES, magnitude, polarity, type Vec3 } from '../utils/dipoles';
import { CO2, H2O } from './skautun';

export const KANNA_TITLE = 'Kanna';

const degreesBetween = (a: Vec3, b: Vec3) =>
  (Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (magnitude(a) * magnitude(b))) * 180) /
  Math.PI;

/** An angle as it is printed: one decimal at most, with a comma. */
export const degrees = (angle: number) =>
  `${formatDecimal(angle, Number.isInteger(angle) ? 0 : 1)}°`;

/** The angle between two corners of a ferflötungur, 109,47…°: the book's 109,5°. */
export const TETRAHEDRAL_ANGLE =
  Math.round(degreesBetween(...firstTwo(SHAPE_SITES.tetrahedral)) * 10) / 10;

function firstTwo(sites: readonly Vec3[]): [Vec3, Vec3] {
  return [sites[0], sites[1]];
}

/** The measured H–O–H angle of water, from the book. */
export const WATER_ANGLE = 104.5;

/** Methane as its Lewis formula is written: the four bonds at right angles on the paper. */
export const FLAT_CROSS: readonly Vec3[] = [
  [0, 1, 0],
  [-1, 0, 0],
  [1, 0, 0],
  [0, -1, 0],
];
export const PAPER_ANGLE = degreesBetween(FLAT_CROSS[0], FLAT_CROSS[2]);

/** Water's two bonds at the measured angle, in the page. */
export const WATER_SITES: readonly Vec3[] = (() => {
  const half = ((WATER_ANGLE / 2) * Math.PI) / 180;
  return [
    [-Math.sin(half), -Math.cos(half), 0],
    [Math.sin(half), -Math.cos(half), 0],
  ];
})();

export interface KannaStep {
  id: 'metan' | 'vatn' | 'svid';
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: string;
}

/** Which of the two turns in a field: the one whose bond moments do not cancel. */
const TURNS = (() => {
  const [co2, h2o] = [polarity(CO2).polar, polarity(H2O).polar];
  if (co2 && h2o) return 'baedar';
  if (co2) return 'co2';
  return h2o ? 'h2o' : 'hvorug';
})();

export const KANNA_STEPS: KannaStep[] = [
  {
    id: 'metan',
    setup: `Lewis-mynd metans, CH₄, er teiknuð á blað. Á blaðinu eru ${degrees(PAPER_ANGLE)} á milli tengjanna.`,
    question: 'Hvert er H–C–H-hornið í sameindinni sjálfri?',
    options: [
      { id: 'blad', label: `${degrees(PAPER_ANGLE)}, eins og á blaðinu` },
      { id: 'ferflotungur', label: degrees(TETRAHEDRAL_ANGLE) },
      { id: 'flatt', label: degrees(120) },
    ],
    outcome: 'ferflotungur',
    explanation: `Blaðið er flatt en sameindin ekki. Rafeindapörin fjögur um kolefnið hrinda hvert öðru frá sér og komast lengst hvert frá öðru í hornum ferflötungs, með ${degrees(TETRAHEDRAL_ANGLE)} á milli tengja. Fleygurinn á myndinni vísar að þér og strikalínan frá þér.`,
  },
  {
    id: 'vatn',
    setup:
      'Um súrefnið í vatni, H₂O, eru líka fjögur svæði rafeindaþéttleika, eins og um kolefnið í metani. Tvö þeirra eru tengi og tvö eru ótengd rafeindapör.',
    question: 'Hvert er H–O–H-hornið?',
    options: [
      { id: 'linuleg', label: `${degrees(180)}: sameindin er línuleg` },
      { id: 'eins', label: `${degrees(TETRAHEDRAL_ANGLE)}, eins og í metani` },
      { id: 'minna', label: `Aðeins minna en ${degrees(TETRAHEDRAL_ANGLE)}` },
      { id: 'meira', label: `Aðeins meira en ${degrees(TETRAHEDRAL_ANGLE)}` },
    ],
    outcome: WATER_ANGLE < TETRAHEDRAL_ANGLE ? 'minna' : 'meira',
    explanation: `Svæðin fjögur raðast í ferflötung, svo sameindin er bogin en ekki línuleg. Ótengd rafeindapör taka meira rými en tengi og þrýsta tengjunum tveimur saman: hornið mælist ${degrees(WATER_ANGLE)}, aðeins minna en ${degrees(TETRAHEDRAL_ANGLE)}.`,
  },
  {
    id: 'svid',
    setup:
      'Í koldíoxíði og vatni eru tvö skautuð tengi: í hvoru tengi dregur súrefnið rafeindirnar fastar að sér. Sameind með neikvæðan enda og jákvæðan snýr sér í rafsviði.',
    question: 'Hvor sameindin snýr sér í rafsviði?',
    options: [
      { id: 'baedar', label: 'Báðar' },
      { id: 'co2', label: 'Aðeins koldíoxíð' },
      { id: 'h2o', label: 'Aðeins vatn' },
      { id: 'hvorug', label: 'Hvorug' },
    ],
    outcome: TURNS,
    explanation:
      'Hvert skautað tengi hefur tvískautsvægi, sem er teiknað sem ör að rafneikvæðara atóminu. Í línulegu koldíoxíði vísa örvarnar tvær í gagnstæðar áttir og jafnast út: sameindin er óskautuð. Vatn er bogið, svo örvarnar leggjast saman og sameindin er skautuð, með neikvæða endann við O-atómið.',
  },
];

export const KANNA_SUMMARY =
  'Lewis-mynd sýnir hvaða atóm tengjast en ekki lögunina. Lögunin ræðst af því að svæði rafeindaþéttleika um miðatómið halda sig sem lengst hvert frá öðru og ótengd rafeindapör taka meira rými en tengi. Lögunin ræður svo hvort sameind með skautuð tengi er skautuð. Í 1. hluta, VSEPR-kenning, er farið yfir lögunina skref fyrir skref.';
