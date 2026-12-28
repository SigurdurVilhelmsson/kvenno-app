/**
 * Ljós frá örvuðum rafeindum: why a heated atom gives off light of its own colour, before the
 * class sees it in a flame. Nothing here is counted.
 *
 * Natríum's yellow is the one flame colour named. The others are the lab's to show, so the last
 * prediction is about a gap and a metal that has no name.
 */
export const LJOS_TITLE = 'Ljós frá örvuðum rafeindum';

/** The two gaps of the second prediction, and the unnamed metal's, in 10⁻¹⁹ J. */
export const GAP_A = 3.37;
export const GAP_B = 4.6;
export const GAP_UNNAMED = 4.3;

export const FALL = {
  setup:
    'Ysta rafeindin í natríumatómi fær orku úr loga og fer úr 3s upp í 3p. Atómið er þá í örvuðu ástandi.',
  question: 'Hvað gerist þegar rafeindin fellur aftur niður í 3s?',
  options: [
    { id: 'gleypir', label: 'Atómið tekur til sín ljós' },
    { id: 'sendir', label: 'Atómið sendir frá sér ljós' },
    { id: 'losnar', label: 'Rafeindin losnar frá atóminu' },
  ],
  outcome: 'sendir',
  explanation:
    'Orkan sem rafeindin missir fer út sem ein ljóseind. Orka hennar er jöfn orkumuninum á 3p og 3s.',
};

export const GAPS = {
  setup: 'Í atómi B er orkumunurinn stærri en í atómi A. Rafeind fellur niður í þeim báðum.',
  question: 'Hvernig er bylgjulengd ljóssins frá B miðað við ljósið frá A?',
  options: [
    { id: 'lengri', label: 'Lengri' },
    { id: 'styttri', label: 'Styttri' },
    { id: 'eins', label: 'Jafnlöng' },
  ],
  outcome: 'styttri',
  explanation:
    'Orka ljóseindar og bylgjulengd eru í öfugu hlutfalli: því meiri orka, því styttri bylgjulengd.',
};

export const SEARCH_GAP = {
  heading: 'Hver er orkumunurinn í natríum?',
  body: 'Natríum í loga gefur gult ljós með bylgjulengdina {589 nm}. Breyttu orkumuninum þar til ljósið er eins.',
  found:
    'Orkumunurinn á 3p og 3s í natríum er {3,37 × 10⁻¹⁹ J}. Hann reiknast líka beint: {E = hc/λ}, þar sem h er fasti Plancks og c hraði ljóssins.',
};

export const UNNAMED = {
  setup: 'Annar málmur er settur í loga. Þar er orkumunurinn {4,30 × 10⁻¹⁹ J}.',
  question: 'Hvernig er ljósið frá honum á litinn?',
  options: [
    { id: 'rautt', label: 'Rautt' },
    { id: 'gult', label: 'Gult, eins og frá natríum' },
    { id: 'blatt', label: 'Blátt' },
  ],
  outcome: 'blatt',
  explanation:
    'Orkumunurinn er stærri en í natríum, svo bylgjulengdin er styttri en {589 nm}. Hún er {462 nm}.',
};

export const LJOS_SUMMARY =
  'Hiti lyftir rafeind upp á hærra orkustig. Þegar hún fellur niður fer orkan út sem ljóseind. Hvert frumefni hefur sín orkustig og því sína liti, og þess vegna má þekkja málm á litnum sem hann gefur loga.';
