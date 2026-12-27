export interface QuantumNumberPuzzle {
  id: number;
  n: number;
  description_is: string;
  options: { l: number; ml: number; ms: number; isValid: boolean }[];
  explanation_is: string;
}

export const puzzles: QuantumNumberPuzzle[] = [
  {
    id: 1,
    n: 1,
    description_is: 'Hvaða samsetningar eru gildar þegar n = 1?',
    options: [
      { l: 0, ml: 0, ms: 0.5, isValid: true },
      { l: 0, ml: 0, ms: -0.5, isValid: true },
      { l: 1, ml: 0, ms: 0.5, isValid: false }, // l cannot equal n
      { l: 0, ml: 1, ms: 0.5, isValid: false }, // ml out of range
    ],
    explanation_is:
      'Þegar n = 1 er l alltaf 0, og það er 1s-svigrúmið. Þá er mₗ = 0. Tvær rafeindir rúmast þar: önnur með mₛ = +½ og hin með mₛ = −½.',
  },
  {
    id: 2,
    n: 2,
    description_is: 'Hvaða samsetningar eru gildar þegar n = 2?',
    options: [
      { l: 0, ml: 0, ms: 0.5, isValid: true }, // 2s
      { l: 1, ml: -1, ms: -0.5, isValid: true }, // 2p
      { l: 1, ml: 0, ms: 0.5, isValid: true }, // 2p
      { l: 2, ml: 0, ms: 0.5, isValid: false }, // l=2 invalid for n=2
      { l: 1, ml: 2, ms: 0.5, isValid: false }, // ml > l
    ],
    explanation_is:
      'Þegar n = 2 er l annaðhvort 0 (2s) eða 1 (2p). Í 2s er mₗ = 0, en í 2p er mₗ −1, 0 eða +1.',
  },
  {
    id: 3,
    n: 2,
    description_is: 'Hvaða samsetningar eru gildar fyrir 2p-svigrúmin (l = 1)?',
    options: [
      { l: 1, ml: 1, ms: 0.5, isValid: true },
      { l: 1, ml: 0, ms: -0.5, isValid: true },
      { l: 1, ml: -1, ms: 0.5, isValid: true },
      { l: 1, ml: -2, ms: 0.5, isValid: false }, // ml < -l
      { l: 1, ml: 1, ms: 0, isValid: false }, // ms must be ±½
    ],
    explanation_is:
      'Í p-undirhvolfi er l = 1. Þá er mₗ −1, 0 eða +1, eitt gildi fyrir hvert svigrúmanna þriggja. mₛ er +½ eða −½.',
  },
  {
    id: 4,
    n: 3,
    description_is: 'Hvaða samsetningar eru gildar þegar n = 3?',
    options: [
      { l: 0, ml: 0, ms: -0.5, isValid: true }, // 3s
      { l: 2, ml: -2, ms: 0.5, isValid: true }, // 3d
      { l: 2, ml: 1, ms: -0.5, isValid: true }, // 3d
      { l: 3, ml: 0, ms: 0.5, isValid: false }, // l=3 invalid for n=3
      { l: 2, ml: 3, ms: 0.5, isValid: false }, // ml > l
    ],
    explanation_is: 'Þegar n = 3 er l 0 (3s), 1 (3p) eða 2 (3d). Í 3d er mₗ frá −2 til +2.',
  },
  {
    id: 5,
    n: 3,
    description_is: 'Hvaða samsetningar eru gildar fyrir 3d-svigrúmin (l = 2)?',
    options: [
      { l: 2, ml: -2, ms: 0.5, isValid: true },
      { l: 2, ml: 0, ms: -0.5, isValid: true },
      { l: 2, ml: 2, ms: 0.5, isValid: true },
      { l: 2, ml: -3, ms: 0.5, isValid: false }, // ml < -l
      { l: 3, ml: 0, ms: 0.5, isValid: false }, // wrong l for n=3
    ],
    explanation_is: 'Í d-undirhvolfi er l = 2. Þá er mₗ frá −2 til +2: fimm gildi og fimm svigrúm.',
  },
  {
    id: 6,
    n: 4,
    description_is: 'Hvaða samsetningar eru gildar þegar n = 4?',
    options: [
      { l: 0, ml: 0, ms: 0.5, isValid: true }, // 4s
      { l: 3, ml: -3, ms: -0.5, isValid: true }, // 4f
      { l: 2, ml: 1, ms: 0.5, isValid: true }, // 4d
      { l: 4, ml: 0, ms: 0.5, isValid: false }, // l cannot equal n
      { l: 3, ml: 4, ms: 0.5, isValid: false }, // ml > l
    ],
    explanation_is: 'Þegar n = 4 er l 0 (4s), 1 (4p), 2 (4d) eða 3 (4f). Það nær aldrei upp í 4.',
  },
  {
    id: 7,
    n: 1,
    description_is: 'Hvaða gildi getur mₛ haft? Veldu gildu samsetningarnar.',
    options: [
      { l: 0, ml: 0, ms: 0.5, isValid: true },
      { l: 0, ml: 0, ms: -0.5, isValid: true },
      { l: 0, ml: 0, ms: 1, isValid: false }, // ms must be ±½
      { l: 0, ml: 0, ms: 0, isValid: false }, // ms cannot be 0
    ],
    explanation_is:
      'mₛ er spunaskammtatalan. Hún er aðeins +½ eða −½, því að spuni rafeindar hefur bara tvær stefnur.',
  },
  {
    id: 8,
    n: 4,
    description_is: 'Hvaða samsetningar eru gildar fyrir 4f-svigrúmin (l = 3)?',
    options: [
      { l: 3, ml: -3, ms: 0.5, isValid: true },
      { l: 3, ml: 0, ms: -0.5, isValid: true },
      { l: 3, ml: 3, ms: 0.5, isValid: true },
      { l: 3, ml: -4, ms: 0.5, isValid: false }, // ml < -l
      { l: 4, ml: 0, ms: 0.5, isValid: false }, // l=4 invalid for n=4
    ],
    explanation_is:
      'Í f-undirhvolfi er l = 3. Þá er mₗ frá −3 til +3: sjö gildi og sjö svigrúm, sem rúma 14 rafeindir.',
  },
];
