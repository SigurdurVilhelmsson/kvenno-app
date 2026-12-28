import type { PredictionCard } from '@shared/components';

import { shareLeft, tHalf } from '../engine/sundrun';

/**
 * Klukkan í berginu: the student lets time pass over a crystal of 64 uranium atoms until it looks
 * like each of three real ones, and finds that the lead tells the age. Uranium-235 is used, since
 * its half-life lets three whole half-lives go by within the age of the Earth.
 */
export const KLUKKAN_TITLE = 'Klukkan í berginu';

export const ATOMS = 64;
/** In thousand million years. */
export const HALF = tHalf('U-235') / 1e9;
export const TIME_END = 3;
export const TIME_STEP = 0.1;

export const uraniumAt = (time: number): number => Math.round(ATOMS * shareLeft(time, HALF));

/** Lead atoms for each uranium atom, as measured in three crystals. */
export const CRYSTALS = [
  { id: 'A', ratio: 1, words: 'eitt blýatóm' },
  { id: 'B', ratio: 3, words: 'þrjú blýatóm' },
  { id: 'C', ratio: 7, words: 'sjö blýatóm' },
] as const;
export type CrystalId = (typeof CRYSTALS)[number]['id'];

export const matches = (time: number, ratio: number): boolean => {
  const uranium = uraniumAt(time);
  return ATOMS - uranium === ratio * uranium;
};

export const LEIT = {
  heading: 'Hve gamlir eru kristallarnir?',
  body: 'Í kristallinum var aðeins úran-235 þegar hann myndaðist. Það verður að blýi-207. Láttu tímann líða þar til hlutfallið er eins og í kristöllunum þremur.',
  found:
    'Jafnmikið blý og úran þýðir að einn helmingunartími er liðinn. Þrefalt meira blý þýðir tvo og sjöfalt meira þrjá. Það sem var í upphafi er úranið sem er eftir og blýið sem hefur myndast, samanlagt.',
};

export const UPPHAFSBLY: PredictionCard = {
  setup:
    'Í þessum kristalli voru nokkur blýatóm strax í upphafi, en jarðfræðingurinn veit það ekki.',
  question: 'Hvernig verður aldurinn sem jarðfræðingurinn reiknar?',
  options: [
    { id: 'har', label: 'Of hár' },
    { id: 'rettur', label: 'Réttur' },
    { id: 'lagur', label: 'Of lágur' },
  ],
  outcome: 'har',
  explanation:
    'Allt blýið er talið með eins og það hafi orðið til úr úraninu, svo meiri tími virðist liðinn. Þess vegna er líka leitað að blýi-204, sem verður ekki til við sundrun. Ef það finnst var blý í berginu frá byrjun.',
};
/** What the crystal of the prediction holds: at the start, and now. */
export const EARLY_LEAD = 12;
export const NOW_URANIUM = 26;

export const KLUKKAN_SUMMARY =
  'Aldur bergs má lesa úr því hve mikið hefur myndast af lokaefninu. Upphaflega magnið er það sem er eftir og það sem hefur myndast, samanlagt.';
