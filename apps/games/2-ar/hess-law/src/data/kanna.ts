import { printDecimal } from '@shared/utils';

import { C_WATER } from './varmabekkur';

/**
 * Kanna: five predictions on system, surroundings and the sign of heat, asked before
 * part 1 starts at ΔH. The course's first three weeks are the book's chapter 5 from its
 * beginning (kerfi og umhverfi, varmi og vinna, innri orka), and the game used to start
 * after that. The words are the book's (m68724, m68726, m68727).
 *
 * Nothing here is counted. The two steps with numbers are worked out from the
 * worksheet's specific heat for water, so they agree with Varmatilraunin.
 */

/** Two cups given the same heat: what the thermometer does is not the heat. */
export const SAME_HEAT = {
  heatJ: 4180,
  startC: 20.0,
  /** Grams of water in the two cups. */
  small: 100,
  large: 200,
} as const;

/** How far `grams` of water warm when they take up the heat, °C. */
export const riseIn = (grams: number): number => SAME_HEAT.heatJ / (C_WATER * grams);

/** The ledger: water in an insulated cup warmed by a reaction. */
export const LEDGER = { waterG: 100, deltaT: 5.0 } as const;
/** What the water took up, J. */
export const ledgerHeatJ = C_WATER * LEDGER.waterG * LEDGER.deltaT;

const kJ = (joules: number, signed = false): string => {
  const value = joules / 1000;
  return `${signed && value > 0 ? '+' : ''}${printDecimal(value, 2)} kJ`;
};
const celsius = (value: number): string => `${printDecimal(value, 1)} °C`;

export interface KannaOption {
  id: string;
  label: string;
}

export interface KannaStep {
  id: 'handhitari' | 'bakstur' | 'tvo-glos' | 'bokhald' | 'vir';
  /** What the student is told before the question. */
  setup: string;
  /** What the picture says too, in the names on it. A phone leaves it to a screen reader. */
  named?: string;
  question: string;
  options: KannaOption[];
  /** The option that is what happens. */
  outcome: string;
  explanation: string;
}

export const KANNA_STEPS: KannaStep[] = [
  {
    id: 'handhitari',
    setup: 'Þú heldur á handhitara. Í pokanum verður efnahvarf og höndin hitnar.',
    named: 'Efnin í pokanum eru kerfið. Höndin og loftið í kring eru umhverfið.',
    question:
      'Hvarfinu er lokið og pokinn hefur kólnað aftur niður í stofuhita. Hve mikla orku hefur kerfið nú?',
    options: [
      { id: 'meiri', label: 'Meiri orku en fyrir hvarfið' },
      { id: 'minni', label: 'Minni orku en fyrir hvarfið' },
      { id: 'jafna', label: 'Jafn mikla orku og fyrir hvarfið' },
    ],
    outcome: 'minni',
    explanation:
      'Orkan sem hitaði höndina kom úr kerfinu: efnaorka breyttist í varma og varminn fór út í umhverfið. Kerfið hefur því minni orku eftir hvarfið en fyrir það. Varmi sem fer úr kerfi er neikvæður, q < 0, og ferlið er útvermið.',
  },
  {
    id: 'bakstur',
    setup:
      'Kaldur bakstur (kælipoki) er lagður á tognaðan ökkla. Í pokanum leysist salt upp í vatni og pokinn verður ískaldur.',
    named: 'Saltið og vatnið eru kerfið. Ökklinn er hluti af umhverfinu.',
    question: 'Hvað flyst á milli pokans og ökklans?',
    options: [
      { id: 'kuldi', label: 'Kuldi, úr pokanum í ökklann' },
      { id: 'varmi-ut', label: 'Varmi, úr pokanum í ökklann' },
      { id: 'varmi-inn', label: 'Varmi, úr ökklanum í pokann' },
    ],
    outcome: 'varmi-inn',
    explanation:
      'Kuldi er ekki eitthvað sem flyst. Varmi flyst alltaf frá heitari hlut til kaldari, hér úr ökklanum í pokann, og þess vegna kólnar ökklinn. Kerfið tekur til sín varma, q > 0, og ferlið er innvermið.',
  },
  {
    id: 'tvo-glos',
    setup: `Í tveimur einangruðum glösum er vatn við ${celsius(SAME_HEAT.startC)}: ${SAME_HEAT.small} g í öðru og ${SAME_HEAT.large} g í hinu. Í hvoru glasi verður sama efnahvarfið með jafn miklu af efnum, og það gefur frá sér ${kJ(SAME_HEAT.heatJ)} af varma.`,
    question: 'Í hvoru glasinu hækkar hitastigið meira?',
    options: [
      { id: 'minna', label: `Í glasinu með ${SAME_HEAT.small} g af vatni` },
      { id: 'meira', label: `Í glasinu með ${SAME_HEAT.large} g af vatni` },
      { id: 'jafnt', label: 'Það hækkar jafn mikið í báðum' },
    ],
    outcome: 'minna',
    explanation: `Sami varmi dreifist á helmingi minna vatn, svo að hitastigið hækkar tvöfalt meira: um ${celsius(riseIn(SAME_HEAT.small))} á móti ${celsius(riseIn(SAME_HEAT.large))}. Varmi og hitastig eru því ekki það sama. Varmi er orka sem flyst, og hve mikið hitastigið breytist fer líka eftir massanum: q = c × m × ΔT.`,
  },
  {
    id: 'bokhald',
    setup: `Efnahvarf verður í ${LEDGER.waterG} g af vatni í einangruðu glasi og vatnið hitnar um ${celsius(LEDGER.deltaT)}. Vatnið tók því til sín q = ${printDecimal(C_WATER, 2)} J/(g·°C) × ${LEDGER.waterG} g × ${celsius(LEDGER.deltaT)} = ${printDecimal(ledgerHeatJ, 0)} J, eða ${kJ(ledgerHeatJ)}. Efnahvarfið er kerfið og vatnið er umhverfið.`,
    question: 'Hvert er q fyrir kerfið, efnahvarfið sjálft?',
    options: [
      { id: 'plus', label: kJ(ledgerHeatJ, true) },
      { id: 'minus', label: kJ(-ledgerHeatJ, true) },
      { id: 'null', label: '0 kJ' },
    ],
    outcome: 'minus',
    explanation:
      'Orka verður hvorki til né eyðist. Allur varminn sem vatnið tók til sín kom frá efnahvarfinu, svo að q(kerfi) = −q(umhverfi), og samtals breytist orkan ekkert.',
  },
  {
    id: 'vir',
    setup:
      'Þú beygir málmvír hratt fram og til baka mörgum sinnum. Ekkert heitt kemur nálægt vírnum.',
    named: 'Vírinn er kerfið.',
    question: 'Hvað gerist með hitastig vírsins þar sem hann bognar?',
    options: [
      { id: 'haekkar', label: 'Það hækkar' },
      { id: 'laekkar', label: 'Það lækkar' },
      { id: 'obreytt', label: 'Það breytist ekki' },
    ],
    outcome: 'haekkar',
    explanation:
      'Þú vannst vinnu á vírnum og við það jókst innri orka hans, þótt enginn varmi kæmi til. Orka fer inn í kerfi og út úr því á tvo vegu, sem varmi (q) og sem vinna (w): ΔU = q + w. Þetta er fyrsta lögmál varmafræðinnar.',
  },
];

/** The ledger's rows, as the outcome of `bokhald` prints them. */
export const LEDGER_ROWS: { who: string; heat: string }[] = [
  { who: 'Umhverfi (vatnið)', heat: kJ(ledgerHeatJ, true) },
  { who: 'Kerfi (efnahvarfið)', heat: kJ(-ledgerHeatJ, true) },
  { who: 'Samtals', heat: '0 kJ' },
];

/** The two cups before and after, as their thermometers read. */
export const CUPS = [SAME_HEAT.small, SAME_HEAT.large].map((grams) => ({
  grams,
  before: celsius(SAME_HEAT.startC),
  after: celsius(SAME_HEAT.startC + riseIn(grams)),
}));

export const KANNA_SUMMARY =
  'Kerfið er efnin sem breytast og umhverfið er allt annað. Varmi sem kerfið gefur frá sér er neikvæður (útvermið ferli) og varmi sem það tekur til sín er jákvæður (innvermið ferli). Verði hvarfið við stöðugan þrýsting, til dæmis í opnu glasi, heitir þessi varmi vermibreyting, ΔH. Um hana er fyrsti hlutinn, Formerki ΔH og reglurnar tvær.';
