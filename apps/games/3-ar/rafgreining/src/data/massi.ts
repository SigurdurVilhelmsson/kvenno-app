import type { PredictionCard } from '@shared/components';

import { charge, gramsDeposited } from '../engine/rafgreining';

/**
 * Hvað ræður massanum?: a spoon is silver-plated at three currents for three lengths of time.
 * The student looks for what the mass follows, and hears the word for it, the charge, only once
 * two runs with different currents have given the same mass.
 */
export const MASSI_TITLE = 'Hvað ræður massanum?';

export const CURRENTS = [1, 2, 4] as const;
export const MINUTES = [10, 20, 40] as const;
export type Current = (typeof CURRENTS)[number];
export type Minutes = (typeof MINUTES)[number];

/** Grams of silver on the spoon after a run. */
export const silver = (amps: Current, minutes: Minutes): number =>
  gramsDeposited('Ag', charge(amps, minutes * 60));

export const runId = (amps: Current, minutes: Minutes) => `${amps}-${minutes}`;

/** Two runs with the same mass that differ in current: the rule shows itself in them. */
export function sameMassSeen(seen: ReadonlySet<string>): boolean {
  const products = [...seen].map((id) => {
    const [amps, minutes] = id.split('-').map(Number);
    return amps * minutes;
  });
  return products.some((product, i) => products.indexOf(product) !== i);
}

export const SILFRUN = {
  heading: 'Hvað ræður því hve mikið silfur sest á skeiðina?',
  body: 'Skeið er silfruð í lausn með Ag⁺. Prófaðu ólíkan straum og ólíkan tíma. Finndu tvær leiðir að sama massa.',
  found:
    'Massinn fer eftir straumi sinnum tíma. Tvöfaldur straumur í helmingi styttri tíma gefur það sama, því jafnmargar rafeindir fara þá um kerið. Margfeldið heitir hleðsla: {Q = I · t}.',
};

export const SERIES: PredictionCard = {
  setup:
    'Tvö ker eru tengd í röð, svo sami straumur fer um bæði. Í öðru er Ag⁺ og í hinu Cu²⁺. Þegar slökkt er hafa {0,10 mól} af silfri sest á aðra katóðuna.',
  question: 'Hve mikið af kopar hefur sest á hina?',
  options: [
    { id: 'jafnt', label: '0,10 mól, því straumurinn er sá sami' },
    { id: 'helmingur', label: '0,05 mól' },
    { id: 'tvofalt', label: '0,20 mól' },
  ],
  outcome: 'helmingur',
  explanation:
    'Jafnmargar rafeindir fóru um bæði kerin, {0,10 mól}. Hver Ag⁺ þarf eina en hver Cu²⁺ tvær, svo helmingi færri koparatóm verða til.',
};

export const MASSI_SUMMARY =
  'Hleðslan, {Q = I · t}, segir hve margar rafeindir fóru um kerið. Hleðsla jónarinnar segir hve margar hvert atóm þarf.';
