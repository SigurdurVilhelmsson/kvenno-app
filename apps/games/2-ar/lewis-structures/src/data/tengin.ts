/**
 * Kanna: what measurements say about bonds, as three predictions before part 3 explains vok.
 *
 * Every number is the book's (Efnafræði 2e, kafli 7, „Styrkur jóna- og samgildra tengja“, m68741,
 * the table of average bond lengths and bond energies), and so is the observation the third
 * prediction ends on: „Aftur sýna tilraunir að öll þrjú C–O tengin eru nákvæmlega eins“ (m68740).
 * The book gives no measured length for the carbonate ion's bonds, so none is printed.
 *
 * Which option is what happens is worked out from the table wherever the table decides it.
 */

import { formatDecimal } from '@shared/utils';

import type { LewisDrawing } from '../utils/lewisLayout';

export interface Bond {
  /** The bond as it is written: C–C, C=C, C≡C. */
  sign: string;
  /** Shared electron pairs. */
  pairs: 1 | 2 | 3;
  /** Average bond length in ångström. */
  length: number;
  /** Average bond energy in kJ/mól. */
  energy: number;
}

export const CC_BONDS: Bond[] = [
  { sign: 'C–C', pairs: 1, length: 1.54, energy: 345 },
  { sign: 'C=C', pairs: 2, length: 1.34, energy: 611 },
  { sign: 'C≡C', pairs: 3, length: 1.2, energy: 837 },
];

export const CO_BONDS: Bond[] = [
  { sign: 'C–O', pairs: 1, length: 1.43, energy: 350 },
  { sign: 'C=O', pairs: 2, length: 1.23, energy: 741 },
];

/** A length as it is printed: two decimals, with a comma. */
export const angstrom = (length: number) => `${formatDecimal(length, 2)} Å`;

const [SINGLE, DOUBLE, TRIPLE] = CC_BONDS;
const [CO_SINGLE, CO_DOUBLE] = CO_BONDS;

/** Twice the single bond's energy: what a double bond would take if a second pair added as much. */
export const TWICE_SINGLE = 2 * SINGLE.energy;

/** One Lewis formula of the carbonate ion: a double bond to one oxygen, single bonds to two. */
export const CARBONATE: LewisDrawing = {
  central: { symbol: 'C', lonePairs: 0 },
  outer: [
    { symbol: 'O', lonePairs: 3, bond: 'single' },
    { symbol: 'O', lonePairs: 3, bond: 'single' },
    { symbol: 'O', lonePairs: 2, bond: 'double' },
  ],
  ionCharge: -2,
};

/** The three lengths that formula would give, from the table: one short bond and two long. */
export const CARBONATE_EXPECTED = CARBONATE.outer
  .map((o) => (o.bond === 'double' ? CO_DOUBLE : CO_SINGLE))
  .sort((a, b) => a.length - b.length);

export interface TenginOption {
  id: string;
  label: string;
}

export interface TenginStep {
  id: 'lengd' | 'orka' | 'karbonat';
  /** What the student is told before the question. Braces keep a bond on one line. */
  setup: string;
  question: string;
  options: TenginOption[];
  /** The option that is what the measurements show. */
  outcome: string;
  explanation: string;
}

const PAIR_ID: Record<Bond['pairs'], string> = { 1: 'ein', 2: 'tvi', 3: 'thri' };

/** Where the double bond's energy falls beside the single bond's and twice it. */
function energyBand(energy: number): string {
  if (energy < SINGLE.energy) return 'minni';
  if (energy < TWICE_SINGLE) return 'milli';
  return energy === TWICE_SINGLE ? 'tvofold' : 'meiri';
}

export const TENGIN_STEPS: TenginStep[] = [
  {
    id: 'lengd',
    setup:
      'Tvö kolefnisatóm geta deilt einu, tveimur eða þremur rafeindapörum: eintengi, tvítengi eða þrítengi. Tengilengd er fjarlægðin milli kjarna atómanna tveggja. Hún er mæld í angströmum: 1 Å er 10⁻¹⁰ m.',
    question: 'Hvert tengjanna er styst?',
    options: [
      { id: PAIR_ID[1], label: 'Eintengið, C–C' },
      { id: PAIR_ID[2], label: 'Tvítengið, C=C' },
      { id: PAIR_ID[3], label: 'Þrítengið, C≡C' },
      { id: 'eins', label: 'Þau eru öll jafnlöng' },
    ],
    outcome: PAIR_ID[[...CC_BONDS].sort((a, b) => a.length - b.length)[0].pairs],
    explanation: `Því fleiri rafeindapörum sem atómin deila, því styttra er tengið: C–C er ${angstrom(SINGLE.length)}, C=C ${angstrom(DOUBLE.length)} og C≡C ${angstrom(TRIPLE.length)}.`,
  },
  {
    id: 'orka',
    setup: `Tengjaorka er orkan sem þarf til að rjúfa eitt mól af tilteknu tengi. Fyrir {C–C} eintengi er hún {${SINGLE.energy} kJ/mól}. Í {C=C} tvítengi deila atómin tveimur rafeindapörum.`,
    question: 'Hver er tengjaorka C=C-tvítengis?',
    options: [
      { id: 'minni', label: `Minni en ${SINGLE.energy} kJ/mól` },
      { id: 'milli', label: `Milli ${SINGLE.energy} og ${TWICE_SINGLE} kJ/mól` },
      { id: 'tvofold', label: `Nákvæmlega ${TWICE_SINGLE} kJ/mól, tvöfalt meiri` },
      { id: 'meiri', label: `Meiri en ${TWICE_SINGLE} kJ/mól` },
    ],
    outcome: energyBand(DOUBLE.energy),
    explanation: `Tengjaorka C=C er ${DOUBLE.energy} kJ/mól. Tvítengið er sterkara en eintengið, en ekki tvöfalt sterkara: 2 × ${SINGLE.energy} = ${TWICE_SINGLE}. Þrítengið C≡C er ${TRIPLE.energy} kJ/mól. Tengi með fleiri rafeindapörum eru bæði styttri og sterkari.`,
  },
  {
    id: 'karbonat',
    setup: `Lewis-mynd karbónatjónarinnar, CO₃²⁻, sýnir eitt {C=O} tvítengi og tvö {C–O} eintengi. Í öðrum efnum er {C=O} tvítengi að meðaltali {${angstrom(CO_DOUBLE.length)}} og {C–O} eintengi {${angstrom(CO_SINGLE.length)}}.`,
    question: 'Hvað sýna mælingar á tengjunum þremur í karbónatjóninni?',
    options: [
      { id: 'eitt-stutt', label: 'Eitt tengið er styttra en hin tvö' },
      { id: 'jofn', label: 'Öll þrjú tengin eru jafnlöng' },
      { id: 'mislong', label: 'Öll þrjú tengin eru mislöng' },
    ],
    // The book's observation, not something the table decides.
    outcome: 'jofn',
    explanation:
      'Tilraunir sýna að öll þrjú C–O-tengin í karbónatjóninni eru nákvæmlega eins, styttri en eintengi og lengri en tvítengi. Ein Lewis-mynd með einu tvítengi og tveimur eintengjum lýsir því ekki. Í ítarefninu í 3. hluta sérðu hvernig slík jón er teiknuð, með vokmyndum.',
  },
];

export const TENGIN_SUMMARY =
  'Tengi með fleiri rafeindapörum eru styttri og sterkari og það má mæla. Í karbónatjóninni reynast öll þrjú tengin eins, þótt Lewis-myndin sýni eitt tvítengi og tvö eintengi. Í ítarefninu í 3. hluta, Formleg hleðsla og vokmyndir, er fjallað um hvernig slíkum jónum er lýst.';
