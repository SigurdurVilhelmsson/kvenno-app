import type { PredictionOption } from '@shared/components';

import type { Groups } from '../engine/tetra';

export const KANNA_TITLE = 'Sameind og spegilmynd';

/** The atoms a ball can be, in the order a press goes through them. */
export const ATOMS = ['H', 'F', 'Cl', 'Br'] as const;

export interface PairPrediction {
  id: string;
  /** The molecule. Its mirror image is worked out. */
  groups: Groups;
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
}

export const ALIKE: PairPrediction = {
  id: 'eins',
  groups: ['H', 'Cl', 'Br', 'H'],
  setup:
    'Hægri og vinstri hönd eru spegilmyndir en falla ekki saman, hvernig sem þú snýrð þeim. Hér er sameindin CH₂BrCl og spegilmynd hennar.',
  question: 'Er hægt að snúa spegilmyndinni þannig að hún falli saman við sameindina?',
  options: [
    { id: 'ja', label: 'Já' },
    { id: 'nei', label: 'Nei' },
  ],
  outcome: 'ja',
  explanation:
    'Þegar spegilmyndinni er snúið rétt eru allar kúlurnar á sama stað í báðum. Þetta er ein og sama sameindin.',
};

export const UNLIKE: PairPrediction = {
  id: 'olikir',
  groups: ['H', 'Cl', 'Br', 'F'],
  setup: 'Í þessari sameind er flúor komið í stað annars vetnisins. Hún er CHBrClF.',
  question: 'Er hægt að snúa þessari spegilmynd þannig að hún falli saman við sameindina?',
  options: ALIKE.options,
  outcome: 'nei',
  explanation:
    'Spegilmyndin getur verið í 12 stöðum og engin þeirra passar. Mest eru 2 kúlur af 4 á sama stað. Þetta eru tvær ólíkar sameindir, eins og hægri og vinstri hönd.',
};

export const SEARCH = {
  heading: 'Hvaða sameindir falla saman við spegilmynd sína?',
  body: 'Ýttu á kúlu til að skipta um atóm. Reyndu svo að snúa spegilmyndinni þannig að hún falli saman við sameindina. Prófaðu að minnsta kosti tvær nýjar sameindir.',
  question: 'Hvenær fellur sameindin aldrei saman við spegilmynd sína?',
  options: [
    {
      id: 'fjorir',
      text: 'Þegar kúlurnar fjórar eru allar ólíkar',
      reply: null,
    },
    {
      id: 'thrjar',
      text: 'Þegar þrjár tegundir af kúlum eru á kolefninu',
      reply: 'Í CH₂BrCl eru þrjár tegundir, H, Br og Cl. Hún fellur samt saman við spegilmyndina.',
    },
    {
      id: 'vetni',
      text: 'Þegar í mesta lagi eitt vetni er á kolefninu',
      reply: 'Í CHBrCl₂ er bara eitt vetni. Prófaðu hana og sjáðu hvað gerist.',
    },
  ],
  found:
    'Ef tvær kúlur eru eins er alltaf hægt að snúa spegilmyndinni á réttan stað. Ef allar fjórar eru ólíkar er það aldrei hægt. Slík sameind er {hendin} og kolefnið með fjóra ólíka hópa heitir {hendnimiðja}. Sameindin og spegilmyndin eru {handhverfur}.',
} as const;

export const SUMMARY =
  'Sameind er hendin ef hún fellur ekki saman við spegilmynd sína. Ein hendnimiðja, kolefni með fjóra ólíka hópa, nægir til þess. Næst finnur þú slík kolefni í stærri sameindum.';
