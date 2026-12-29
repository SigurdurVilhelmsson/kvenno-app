import type { PredictionCard } from '@shared/components';
import { nernst } from '@shared/engine/cell';

import { ecell2 } from '../engine/ker';

/**
 * Hvenær stöðvast kerið?: the voltage while a cell runs down, and what concentration does to it
 * on its own. The search is a styrksker, where E°cell is zero and only the concentration is left,
 * so the size of the second term of the Nernst equation is all the meter shows. Nothing here is
 * counted, and the equation is named once its rule is found.
 */
export const STODVAST_TITLE = 'Hvenær stöðvast kerið?';

const ZN_CU = ecell2({ anode: 'Zn', cathode: 'Cu' });

/** The voltage of a sink-kopar cell that began at 1 M in both, when a share of Cu²⁺ is gone. */
export const voltageAfter = (gone: number): number => nernst(ZN_CU, 2, (1 + gone) / (1 - gone));

export const HALFWAY: PredictionCard = {
  setup:
    'Í keri úr sinki og kopar eru báðar lausnir {1 M} í upphafi og mælirinn sýnir {1,10 V}. Kerið gengur þar til helmingur Cu²⁺ er farinn úr lausninni.',
  question: 'Hvað sýnir mælirinn þá?',
  options: [
    { id: 'helmingur', label: 'Um 0,55 V, helming af því sem var' },
    { id: 'svipad', label: 'Um 1,09 V, næstum það sama' },
    { id: 'null', label: '0 V, því kerið er hálfnað' },
  ],
  outcome: 'svipad',
  explanation:
    'Spennan helst nær óbreytt þar til næstum allt Cu²⁺ er farið. Þá fellur hún hratt. Styrkurinn skiptir máli, en litlu þar til hann hefur breyst mikið.',
};

export type Metal = 'Cu' | 'Ag';
export const METALS: readonly { id: Metal; text: string; n: number }[] = [
  { id: 'Cu', text: 'Kopar', n: 2 },
  { id: 'Ag', text: 'Silfur', n: 1 },
];

export const DILUTIONS: readonly { id: string; molar: number; text: string }[] = [
  { id: '0', molar: 1, text: '1,0' },
  { id: '1', molar: 0.1, text: '0,10' },
  { id: '2', molar: 0.01, text: '0,010' },
  { id: '3', molar: 0.001, text: '0,0010' },
];

/** What the meter shows for a styrksker with the other solution at 1,0 M. */
export const styrkskerReads = (metal: Metal, molar: number): number =>
  nernst(0, METALS.find((m) => m.id === metal)!.n, molar);

/** Two readings with one metal show the step, and one with the other that it depends on n. */
export function ruleSeen(readings: ReadonlySet<string>): boolean {
  const count = (metal: Metal) =>
    DILUTIONS.filter((d) => d.molar < 1 && readings.has(`${metal}-${d.id}`)).length;
  return count('Cu') + count('Ag') >= 3 && count('Cu') > 0 && count('Ag') > 0;
}

export const DILUTE = {
  heading: 'Hvað gerir styrkurinn einn?',
  body: 'Hér eru bæði raftroðin úr sama málmi, svo aðeins styrkurinn er ólíkur. Þynntu lausnina vinstra megin og finndu reglu. Er hún eins fyrir báða málma?',
  found:
    'Hver tíföld þynning bætir alltaf jafnmiklu við: {0,0592 V} deilt með fjölda rafeinda, n. Þetta er innihald Nernst-jöfnunnar: {E = E°cell − (0,0592 V / n) · log Q}.',
};

export const EMPTY: PredictionCard = {
  setup: 'Ker úr sinki og kopar hefur gengið lengi. Mælirinn sýnir nú {0 V}, en enn er til sink.',
  question: 'Hvernig er lausnin við koparinn þá?',
  options: [
    { id: 'jafnt', label: 'Styrkur Cu²⁺ er jafn styrk Zn²⁺ í hinni lausninni' },
    { id: 'orlitid', label: 'Örlítið er eftir af Cu²⁺ og það breytist ekki meira' },
    { id: 'ekkert', label: 'Hver einasta Cu²⁺-jón er farin' },
  ],
  outcome: 'orlitid',
  explanation:
    'Hvarfið er komið í jafnvægi, svo Q er orðinn jafn K. Fyrir þetta hvarf er K um 10³⁷, svo styrkur Cu²⁺ er ómælanlega lítill en ekki núll. Kerið er tómt þegar {Q = K}.',
};

export const STODVAST_SUMMARY =
  'Spennan segir hve langt hvarfið á eftir að jafnvægi. Hún breytist lítið á meðan Q er langt frá K og er núll þegar {Q = K}.';
