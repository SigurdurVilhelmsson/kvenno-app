import type { PredictionCard } from '@shared/components';

import { shareLeft, tHalf } from '../engine/sundrun';

/**
 * Kanna: a sample whose nuclei decay by chance, the time it takes to halve wherever one starts on
 * the curve, and whether a nucleus grows old. The sample is drawn by lot on the student's own
 * screen, so no two students see the same nuclei decay, and everybody sees half of them go.
 */
export const KANNA_TITLE = 'Kanna';

export const RADON = tHalf('Rn-220');

export const SAMPLE = 400;
/** Seconds that pass at each press: half a half-life. */
export const STEP = 28;
export const STEPS = 4;
export const STEP_SHARE = 1 - shareLeft(STEP, RADON);

/** Nuclei in a row of the grid. */
export const COLUMNS = 25;

/** Three nuclei of the sample that the student follows, by their place in the grid. */
export const FOLLOWED = [
  { id: 'A', at: 79 },
  { id: 'B', at: 212 },
  { id: 'C', at: 320 },
] as const;
export type Followed = (typeof FOLLOWED)[number]['id'];

export const TILVILJUN = {
  heading: 'Hver þeirra sundrast fyrst?',
  body: 'Í sýninu eru 400 kjarnar af radoni-220. Þrír þeirra eru merktir. Veldu þann sem þú heldur að sundrist fyrst, láttu tímann líða og endurtaktu svo með nýju sýni.',
  found:
    'Enginn getur sagt hvenær tiltekinn kjarni sundrast. Samt var um helmingur sýnisins eftir þegar {56 sekúndur} voru liðnar og um fjórðungur eftir aðrar {56}. Þessi tími heitir helmingunartími.',
};

/** Where on the curve the student starts, in seconds. */
export const STARTS = [0, 28, 84] as const;
export const CURVE_END = 200;
/** The slider: the time since the start, in steps of four seconds. */
export const PASSED_END = 100;
export const PASSED_STEP = 4;
export const nucleiAt = (time: number): number => Math.round(SAMPLE * shareLeft(time, RADON));

/** The step of the slider where half of what was there at the start is left. */
export const isHalf = (passed: number): boolean => passed === 2 * STEP;

export const FERILL = {
  heading: 'Hvar á ferlinum er helmingunartíminn stystur?',
  body: 'Ferillinn sýnir hve margir radonkjarnar eru eftir. Veldu byrjun og dragðu sleðann þangað til helmingurinn af þeim er eftir. Prófaðu allar þrjár byrjanirnar.',
  found:
    'Það tekur alltaf {56 sekúndur}, hvort sem byrjað er á 400 kjörnum eða 140. Hver geislavirk samsæta hefur sinn helmingunartíma. Hjá úrani-238 er hann {4,5 milljarðar} ára.',
};

export const ALDUR: PredictionCard = {
  setup:
    'Hér eru 20 radonkjarnar sem hafa allir enst í {10 mínútur}. Það eru meira en tíu helmingunartímar.',
  question: 'Hve margir eru eftir þegar 56 sekúndur eru liðnar í viðbót?',
  options: [
    { id: 'enginn', label: 'Enginn, því þeir eru orðnir gamlir' },
    { id: 'tiu', label: 'Um 10, eins og hjá nýjum kjörnum' },
    { id: 'tuttugu', label: 'Um 20, því þeir eru þeir sterkustu' },
  ],
  outcome: 'tiu',
  explanation:
    'Kjarni eldist ekki. Líkurnar á að hann sundrist á næstu sekúndu eru alltaf þær sömu, hve lengi sem hann hefur enst. Þess vegna er helmingunartíminn sá sami hvar sem byrjað er.',
};
/** Which of the twenty are left, once the outcome shows. */
export const VETERANS = 20;
export const VETERANS_LEFT: readonly number[] = [0, 3, 4, 7, 9, 10, 13, 14, 17, 18];

export const KANNA_SUMMARY =
  'Sundrun eins kjarna er tilviljun, en af mörgum kjörnum sundrast alltaf helmingurinn á jafnlöngum tíma. Sá tími er helmingunartíminn.';
