/**
 * "Sýrur, basar og pH": every word and every number of the practice that stands
 * before Ka.
 *
 * Chapter 14 of the book runs róteindir and samoka pör, water's own ions and
 * Kw, the pH scale, strong acids and bases, and only then Ka. The four phases
 * of this game begin at Ka, and no other game practises what comes before it.
 * This file is that first part: two predictions, four short teaching pages and
 * seventeen counted items, in the chapter's order.
 *
 * Three rules hold throughout and `grunnur.test.ts` asserts them:
 *
 *  - **No number is typed twice.** A problem states what is given; its answer,
 *    its worked solution and the pH printed on an option all come from
 *    `engine/grunnur.ts` and `engine/ka.ts`.
 *  - **A first wrong try is never told the answer.** A choice is asked about
 *    the option it picked (`look`), a typed number is told the slip it is, if
 *    it is a known one, and otherwise the method.
 *  - **The right option does not keep one place.** Nothing here is shuffled, so
 *    the data varies it.
 *
 * H⁺ is written throughout, as everywhere on the platform, and the worksheet's
 * word for a samoka basi is named once, on the first teaching page.
 */

import type { ReactNode } from 'react';

import { formatDecimal, formatScientific } from '@shared/utils';

import { PH_TOLERANCE, referencePH } from '../engine/grade';
import {
  NEUTRAL_H,
  P_KW,
  baseVolumeToNeutralise,
  concentrationFromP,
  otherIon,
  otherP,
  pOf,
  strongAcidH,
  strongAcidPH,
  strongBasePH,
  timesMoreH,
} from '../engine/grunnur';
import { KW, solveWeakAcid } from '../engine/ka';
import { PH_SLIP_TEXT, type Slip } from '../engine/slips';
import { WEAK_ACIDS, type WeakAcid } from './acids';

export const GRUNNUR_TITLE = 'Sýrur, basar og pH';

/** The menu card's line under the title. */
export const GRUNNUR_SUBTITLE =
  'Undirstaðan fyrir Ka: róteindir og samoka pör, Kw, pH-kvarðinn og sterkar sýrur.';

export type TaskNumber = 1 | 2 | 3 | 4;

/** The four parts, in the chapter's order. Each opens with its teaching page. */
export const TASK_NAMES: Record<TaskNumber, string> = {
  1: 'Sýra gefur róteind, basi tekur við',
  2: 'Vatn gefur sjálft H⁺ og OH⁻',
  3: 'pH-kvarðinn',
  4: 'Sterkar sýrur og sterkir basar',
};

const sci = (value: number, figures = 2) => formatScientific(value, figures);
const dec = formatDecimal;

function acid(id: string): WeakAcid {
  const found = WEAK_ACIDS.find((entry) => entry.id === id);
  if (!found) throw new Error(`grunnur: no acid with the id ${id}.`);
  return found;
}

const EDIKSYRA = acid('ediksyra');

const KW_TEXT = sci(KW);
const P_KW_TEXT = dec(P_KW, 2);
const NEUTRAL_TEXT = sci(NEUTRAL_H);

// ───────────────────────────── the two predictions ─────────────────────────────

export interface PredictionOption {
  id: string;
  label: string;
}

/** One row of what the dilution prediction shows: the acid thinned tenfold `times` times. */
export interface DilutionRow {
  times: number;
  concentration: number;
  pH: number;
}

/** Saltsýra at pH 4,00, the strength the first prediction starts from. */
export const DILUTION_START = 1.0e-4;

/** The acid thinned tenfold five times over, with water's own H⁺ counted. */
export const DILUTION_ROWS: DilutionRow[] = [0, 1, 2, 3, 4, 5].map((times) => {
  const concentration = DILUTION_START / Math.pow(10, times);
  return { times, concentration, pH: pOf(strongAcidH(concentration)) };
});

export const DILUTION_PREDICTION = {
  id: 'thynning',
  question: `Saltsýra með pH ${dec(DILUTION_ROWS[0].pH, 2)} er þynnt tífalt með hreinu vatni, aftur og aftur. Hvað verður um pH?`,
  options: [
    {
      id: 'yfir',
      label:
        'Það hækkar um einn við hverja þynningu og fer upp fyrir 7, svo lausnin verður basísk.',
    },
    { id: 'ad-sjo', label: 'Það hækkar í átt að 7 en fer ekki yfir.' },
    { id: 'obreytt', label: 'Það breytist ekki, því sýran er sú sama.' },
  ] satisfies PredictionOption[],
  outcome: 'ad-sjo',
  shows: 'pH eftir hverja þynningu:',
  columns: { times: 'Fjöldi tífaldra þynninga', concentration: 'Mólstyrkur sýru (M)', pH: 'pH' },
  explanation: `Fyrstu tvær þynningarnar hækka pH um einn hvor, en svo hægir á. Hreint vatn gefur sjálft frá sér H⁺: í því er [H⁺] = ${NEUTRAL_TEXT} M. Þegar sýran er orðin þynnri en það ræður vatnið og pH stefnir á ${dec(pOf(NEUTRAL_H), 2)} án þess að fara yfir. Sýra verður því aldrei að basa við þynningu. Hvaðan H⁺ vatnsins kemur sérðu hér á eftir.`,
};

/** The two acids of the second prediction, at one mólstyrkur and one volume. */
export const TITRATION_CONCENTRATION = 0.1;
export const TITRATION_VOLUME_ML = 25.0;
export const TITRATION_BASE = 0.1;

const STRONG_PH = strongAcidPH(TITRATION_CONCENTRATION);
const WEAK_PH = referencePH(EDIKSYRA.ka, TITRATION_CONCENTRATION);
const WEAK_SOLVED = solveWeakAcid(EDIKSYRA.ka, TITRATION_CONCENTRATION);
/** How many times less H⁺ the ediksýra holds than the saltsýra at the same mólstyrkur. */
export const TIMES_LESS_H = TITRATION_CONCENTRATION / WEAK_SOLVED.hApprox;
const ACID_MOLES = (TITRATION_CONCENTRATION * TITRATION_VOLUME_ML) / 1000;
export const BASE_ML = baseVolumeToNeutralise(
  TITRATION_CONCENTRATION,
  TITRATION_VOLUME_ML,
  TITRATION_BASE
);

const C_TEXT = dec(TITRATION_CONCENTRATION, 2);
const V_TEXT = dec(TITRATION_VOLUME_ML, 1);
const BASE_ML_TEXT = dec(BASE_ML, 1);

export interface TitrationRow {
  solution: string;
  pH: string;
  moles: string;
  base: string;
}

export const TITRATION_PREDICTION = {
  id: 'titrun',
  /** What the two glasses have in common, over their picture. */
  held: `Í hvoru glasi eru ${V_TEXT} mL af ${C_TEXT} M sýru.`,
  /** The two glasses in words: what a screen reader hears in place of the picture. */
  setup: `Í tveimur glösum eru ${V_TEXT} mL af ${C_TEXT} M saltsýru, með pH ${dec(STRONG_PH, 2)}, og ${V_TEXT} mL af ${C_TEXT} M ediksýru, með pH ${dec(WEAK_PH, 2)}. Í ediksýrunni er um ${dec(TIMES_LESS_H, 0)} sinnum minna af H⁺.`,
  question: `${dec(TITRATION_BASE, 2)} M NaOH er bætt í hvort glas þar til öll sýran hefur hvarfast. Hvort glasið þarf meira af NaOH?`,
  options: [
    { id: 'saltsyra', label: 'Saltsýran, því í henni er miklu meira af H⁺.' },
    { id: 'ediksyra', label: 'Ediksýran, því hún er veik og hvarfast treglega.' },
    { id: 'jafnt', label: 'Þau þurfa jafnmikið.' },
  ] satisfies PredictionOption[],
  outcome: 'jafnt',
  shows: 'NaOH sem hvort glas þarf:',
  columns: {
    solution: 'Lausn',
    pH: 'pH í byrjun',
    moles: 'Sýra í glasinu',
    base: `${dec(TITRATION_BASE, 2)} M NaOH`,
  },
  rows: [
    {
      solution: `${C_TEXT} M saltsýra`,
      pH: dec(STRONG_PH, 2),
      moles: `${dec(ACID_MOLES, 4)} mól`,
      base: `${BASE_ML_TEXT} mL`,
    },
    {
      solution: `${C_TEXT} M ediksýra`,
      pH: dec(WEAK_PH, 2),
      moles: `${dec(ACID_MOLES, 4)} mól`,
      base: `${BASE_ML_TEXT} mL`,
    },
  ] satisfies TitrationRow[],
  explanation: `Í hvoru glasi eru ${dec(ACID_MOLES, 4)} mól af sýru, svo bæði þurfa ${BASE_ML_TEXT} mL af NaOH. Í ediksýrunni er aðeins lítill hluti klofinn hverju sinni, en um leið og NaOH eyðir H⁺ klofnar meira, þar til öll sýran er búin. Hve mikinn basa sýra þarf ræðst af því hve mörg mól af henni eru í glasinu. Hve súr lausnin er ræðst líka af því hve sterk sýran er.`,
};

/** [H⁺] from pH, written with the power raised. */
const BACK_FROM_PH: ReactNode = (
  <>
    [H⁺] = 10<sup>−pH</sup>
  </>
);

// ───────────────────────────── the teaching pages ─────────────────────────────

export type TeachBlock =
  | { kind: 'text'; text: string }
  | { kind: 'equation'; lines: ReactNode[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'scale' };

export const TEACHING: Record<TaskNumber, TeachBlock[]> = {
  1: [
    {
      kind: 'text',
      text: 'Sýra er efni sem gefur frá sér róteind, H⁺. Basi er efni sem tekur við róteind. Þetta er skilgreining Brønsteds og Lowrys.',
    },
    { kind: 'equation', lines: ['HCl + NH₃ → NH₄⁺ + Cl⁻'] },
    {
      kind: 'text',
      text: 'Hér gefur HCl róteind, svo HCl er sýran. NH₃ tekur við henni, svo NH₃ er basinn.',
    },
    {
      kind: 'text',
      text: 'Þegar sýra hefur gefið frá sér róteind stendur samoka basi hennar eftir: Cl⁻ er samoka basi HCl. Þegar basi hefur tekið við róteind er orðin til samoka sýra hans: NH₄⁺ er samoka sýra NH₃.',
    },
    {
      kind: 'text',
      text: 'Á sýru og samoka basa hennar munar nákvæmlega einni róteind. Saman eru þau samoka sýru-basa par. Á vinnuseðli Tilraunar 3 heitir samoka basi „tilsvarandi basi“.',
    },
  ],
  2: [
    {
      kind: 'text',
      text: 'Örlítill hluti vatnssameinda klofnar í jónir. Það heitir sjálfjónun vatns:',
    },
    { kind: 'equation', lines: ['H₂O ⇌ H⁺ + OH⁻'] },
    { kind: 'text', text: 'Jafnvægisfasti þessa hvarfs er klofningsfasti vatns, Kw:' },
    { kind: 'equation', lines: [`Kw = [H⁺][OH⁻] = ${KW_TEXT} við 25 °C`] },
    {
      kind: 'text',
      text: 'Margfeldið er það sama í hreinu vatni og í hvaða vatnslausn sem er. Ef [H⁺] vex minnkar [OH⁻] að sama skapi, en hvorugt verður núll.',
    },
    {
      kind: 'list',
      items: [
        `Hlutlaus lausn: [H⁺] = [OH⁻] = ${NEUTRAL_TEXT} M`,
        'Súr lausn: [H⁺] er meiri en [OH⁻]',
        'Basísk lausn: [H⁺] er minni en [OH⁻]',
      ],
    },
  ],
  3: [
    {
      kind: 'text',
      text: '[H⁺] í vatnslausnum er oftast á bilinu frá 1 M niður í 10⁻¹⁴ M. Þess vegna er notaður lograkvarði, þar sem log er tugalogrinn, log-takkinn á reiknivélinni:',
    },
    { kind: 'equation', lines: ['pH = −log[H⁺]', 'pOH = −log[OH⁻]'] },
    {
      kind: 'text',
      text: 'Hver heil eining á pH-kvarðanum er tíföld breyting á [H⁺] og lægra pH þýðir meira af H⁺.',
    },
    { kind: 'scale' },
    {
      kind: 'text',
      text: `Af því að [H⁺][OH⁻] = ${KW_TEXT} gildir við 25 °C:`,
    },
    { kind: 'equation', lines: [`pH + pOH = ${P_KW_TEXT}`] },
    { kind: 'text', text: 'Til baka úr pH í styrk er farið með tíuveldi:' },
    { kind: 'equation', lines: [BACK_FROM_PH] },
    {
      kind: 'text',
      text: 'pH er gefið með tveimur aukastöfum þegar styrkurinn hefur tvo markverða stafi.',
    },
  ],
  4: [
    {
      kind: 'text',
      text: `Sterk sýra klofnar að fullu í vatni. Í ${C_TEXT} M saltsýru er því [H⁺] = ${C_TEXT} M: styrkur H⁺ er sá sami og mólstyrkur sýrunnar.`,
    },
    {
      kind: 'text',
      text: `Sterkur basi klofnar líka að fullu: í ${C_TEXT} M NaOH er [OH⁻] = ${C_TEXT} M.`,
    },
    { kind: 'text', text: 'Sterku sýrurnar eru fáar og þess virði að kunna. Þær helstu eru:' },
    {
      kind: 'list',
      items: [
        'HCl, saltsýra',
        'HBr, brómvetnissýra',
        'HI, joðvetnissýra',
        'HNO₃, saltpéturssýra',
        'H₂SO₄, brennisteinssýra',
        'HClO₄, perklórsýra',
      ],
    },
    {
      kind: 'text',
      text: 'Brennisteinssýra getur gefið tvær róteindir. Aðeins sú fyrri fer að fullu, sú seinni að hluta.',
    },
    {
      kind: 'text',
      text: 'Sterku basarnir eru hýdroxíð málmanna í flokki 1 og þyngri málmanna í flokki 2: LiOH, NaOH, KOH, Ca(OH)₂, Sr(OH)₂ og Ba(OH)₂. Í þremur síðustu eru tvær OH⁻ á móti hverri málmjón.',
    },
    {
      kind: 'text',
      text: 'Aðrar sýrur eru veikar: aðeins hluti þeirra klofnar, oftast lítill. Sýrufastinn Ka segir til um hve stór sá hluti er og um Ka er fjallað í hlutum 1 til 3 á valmyndinni.',
    },
    {
      kind: 'text',
      text: 'Sterk sýra er ekki það sama og súr lausn. Þunn lausn af sterkri sýru getur haft hærra pH en lausn af veikri sýru með háan mólstyrk.',
    },
  ],
};

const PH_LINES: ReactNode[] = [
  'pH = −log[H⁺]',
  'pOH = −log[OH⁻]',
  `pH + pOH = ${P_KW_TEXT}`,
  BACK_FROM_PH,
];

/** The formulas that stay above the items of a part. Part 1 has none. */
export const REFERENCE: Record<TaskNumber, ReactNode[]> = {
  1: [],
  2: [`Kw = [H⁺][OH⁻] = ${KW_TEXT}`],
  3: PH_LINES,
  4: PH_LINES,
};

// ───────────────────────────────── the items ─────────────────────────────────

interface ItemBase {
  id: string;
  task: TaskNumber;
  /** A line that sets the scene, above the equation. */
  lead?: string;
  equation?: string;
  /** What is asked. It names the group of options or stands above the field. */
  question: string;
  /** Why the answer is the answer: shown once the item is right or its answer is printed. */
  why: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  /** What a first wrong try that picked this option is asked. The right option has none. */
  look?: string;
}

export interface ChoiceItem extends ItemBase {
  kind: 'choice';
  options: ChoiceOption[];
  right: string;
  /** Short options stand two to a row. */
  columns?: boolean;
  /** The pH scale stands with the item. */
  scale?: boolean;
}

export interface MultiItem extends ItemBase {
  kind: 'multi';
  options: { id: string; label: string }[];
  right: string[];
  /** Said to a first wrong try: which way the marks are off, never which marks. */
  tooFew: string;
  tooMany: string;
  mixed: string;
}

export interface TypedItem extends ItemBase {
  kind: 'typed';
  /** The field's label, and the unit printed after it. */
  label: string;
  unit: string;
  /** The answer is typed with `e` for the power of ten. */
  scientific: boolean;
  answer: number;
  grading: { mode: 'absolute' | 'relative'; tolerance: number };
  answerText: string;
  /** How the answer is to be written, under the field. */
  answerHint: string;
  /** What a wrong try gets when no slip can be read off it. */
  method: string;
  slips: Slip[];
}

export type GrunnurItem = ChoiceItem | MultiItem | TypedItem;

const PH_HINT = 'Tveir aukastafir.';
const SCIENTIFIC_HINT = 'Skrifaðu tíuveldið með e, t.d. 1,8e-5 fyrir 1,8 × 10⁻⁵.';

const EXPONENT_SIGN =
  'Formerkið á veldisvísinum hefur snúist við. Styrkurinn sem spurt er um er örsmá tala.';

/** The power of ten a number is written with: −4 for 3,0 × 10⁻⁴. */
const powerOf = (value: number) => Math.floor(Math.log10(value));

/** A number with the sign of its power of ten turned: 5,0 × 10¹² for 5,0 × 10⁻¹². */
const signFlipped = (value: number) => value * Math.pow(10, -2 * powerOf(value));

/** The three slips a pH read from [H⁺] = `h` invites: no minus, no logarithm, the wrong one. */
function phSlips(h: number): Slip[] {
  return [
    { value: Math.log10(h), mode: 'absolute', text: PH_SLIP_TEXT.minus },
    { value: h, mode: 'relative', text: PH_SLIP_TEXT.styrkur },
    { value: -Math.log(h), mode: 'absolute', text: PH_SLIP_TEXT.ln },
  ];
}

// What the typed items are given. Everything else about them is worked out.
const GIVEN_H = 2.0e-3;
const GIVEN_OH = 2.5e-6;
const SCALE_H = 3.0e-4;
const GIVEN_PH = 2.4;
const PAPER_PH = 6;
const STRONG_ACID_C = 0.01;
const STRONG_BASE_C = 0.0125;
const LOW_PH = 3;
const HIGH_PH = 5;

const OH_FROM_H = otherIon(GIVEN_H);
const H_FROM_OH = otherIon(GIVEN_OH);
const SCALE_PH = pOf(SCALE_H);
const H_FROM_PH = concentrationFromP(GIVEN_PH);
const PAPER_POH = otherP(PAPER_PH);
const PAPER_OH = concentrationFromP(PAPER_POH);
const PAPER_H = concentrationFromP(PAPER_PH);
const STRONG_ACID_PH = strongAcidPH(STRONG_ACID_C);
const STRONG_BASE_POH = pOf(STRONG_BASE_C);
const STRONG_BASE_PH = strongBasePH(STRONG_BASE_C);

/** The four solutions of the last multi-select: an acid, its mólstyrkur and the pH that gives. */
interface Bottle {
  id: string;
  name: string;
  concentration: number;
  decimals: number;
  strong: boolean;
  pH: number;
}

const bottle = (
  id: string,
  name: string,
  concentration: number,
  decimals: number,
  strong: boolean
): Bottle => ({
  id,
  name,
  concentration,
  decimals,
  strong,
  pH: strong ? strongAcidPH(concentration) : referencePH(EDIKSYRA.ka, concentration),
});

export const BOTTLES: Bottle[] = [
  bottle('saltsyra-thunn', 'saltsýra', 0.001, 4, true),
  bottle('ediksyra-megn', 'ediksýra', 1.0, 1, false),
  bottle('hno3', 'saltpéturssýra', 0.1, 2, true),
  bottle('ediksyra', 'ediksýra', 0.1, 2, false),
];

const bottleLabel = (b: Bottle) =>
  `${dec(b.concentration, b.decimals)} M ${b.name}, pH ${dec(b.pH, 2)}`;

const WEAK_H_TEXT = sci(WEAK_SOLVED.hApprox);
const WEAK_PERCENT_TEXT = dec((WEAK_SOLVED.hApprox / TITRATION_CONCENTRATION) * 100, 1);

export const ITEMS: GrunnurItem[] = [
  // ── 1. Róteindir og samoka pör ──
  {
    kind: 'choice',
    id: 'bikarbonat',
    task: 1,
    lead: 'Í Tilraun 3 hvarfast ediksýra við bíkarbónatjónir matarsódans:',
    equation: 'CH₃COOH + HCO₃⁻ → CH₃COO⁻ + H₂CO₃',
    question: 'Hvað gerir bíkarbónatjónin, HCO₃⁻, í hvarfinu?',
    options: [
      {
        id: 'gefur',
        label: 'Hún gefur frá sér róteind og er því sýran.',
        look: 'Berðu HCO₃⁻ saman við það sem hún verður að hægra megin. Hefur vetnisatómunum fækkað eða fjölgað?',
      },
      { id: 'tekur', label: 'Hún tekur við róteind og er því basinn.' },
      {
        id: 'medjon',
        label: 'Hún er meðjón og tekur ekki þátt í hvarfinu.',
        look: 'Meðjón er eins báðum megin við örina. Er HCO₃⁻ það?',
      },
    ],
    right: 'tekur',
    why: 'HCO₃⁻ verður að H₂CO₃: hún hefur tekið við róteind frá ediksýrunni og er því basinn í hvarfinu. Kolsýran brotnar svo strax niður í H₂O og CO₂, gasið sem blæs upp blöðruna í tilrauninni.',
  },
  {
    kind: 'choice',
    id: 'samoka-basi',
    task: 1,
    question: 'Hver er samoka basi ediksýru, CH₃COOH?',
    options: [
      {
        id: 'plus',
        label: 'CH₃COOH₂⁺',
        look: 'Þessi eind hefur einni róteind fleira en ediksýran. Hvort gefur sýra róteind eða tekur við henni?',
      },
      {
        id: 'oh',
        label: 'OH⁻',
        look: 'OH⁻ er basi, en samoka basi sýru er það sem stendur eftir af sýrunni sjálfri. Hvað stendur eftir af CH₃COOH?',
      },
      { id: 'asetat', label: EDIKSYRA.conjugateBase },
      {
        id: 'kolsyra',
        label: 'H₂CO₃',
        look: 'H₂CO₃ er önnur sýra. Samoka basinn er það sem stendur eftir af ediksýrunni þegar hún hefur gefið róteind.',
      },
    ],
    right: 'asetat',
    columns: true,
    why: `Ediksýran gefur eina róteind og eftir stendur ${EDIKSYRA.conjugateBaseName}, ${EDIKSYRA.conjugateBase}. Á þeim munar nákvæmlega einni róteind.`,
  },
  {
    kind: 'choice',
    id: 'samoka-syra',
    task: 1,
    question: 'Hver er samoka sýra bíkarbónatjónarinnar, HCO₃⁻?',
    options: [
      {
        id: 'karbonat',
        label: 'CO₃²⁻',
        look: 'CO₃²⁻ hefur einni róteind færra en HCO₃⁻. Hvort er það samoka sýran eða samoka basinn?',
      },
      { id: 'kolsyra', label: 'H₂CO₃' },
      {
        id: 'koldioxid',
        label: 'CO₂',
        look: 'Í CO₂ er ekkert vetni. Hvernig breytist basi þegar hann tekur við róteind?',
      },
      {
        id: 'vatn',
        label: 'H₂O',
        look: 'Samoka sýra er basinn sjálfur að viðbættri einni róteind. Er H₂O það?',
      },
    ],
    right: 'kolsyra',
    columns: true,
    why: 'HCO₃⁻ að viðbættri einni róteind er H₂CO₃, kolsýra.',
  },
  {
    kind: 'choice',
    id: 'vatn-syra',
    task: 1,
    equation: 'NH₃ + H₂O ⇌ NH₄⁺ + OH⁻',
    question: 'Hvað gerir vatnið í þessu hvarfi?',
    options: [
      { id: 'gefur', label: 'Það gefur frá sér róteind og er því sýran.' },
      {
        id: 'leysir',
        label: 'Það er aðeins leysir og tekur ekki þátt.',
        look: 'Berðu H₂O saman við OH⁻ hægra megin. Er vatnið óbreytt?',
      },
      {
        id: 'tekur',
        label: 'Það tekur við róteind og er því basinn.',
        look: 'Berðu H₂O saman við OH⁻ hægra megin. Hefur vetnisatómunum fækkað eða fjölgað?',
      },
    ],
    right: 'gefur',
    why: 'H₂O verður að OH⁻: vatnið hefur gefið ammóníakinu róteind og er því sýran hér. Vatn getur líka tekið við róteind, frá sýru. Það getur hvort tveggja.',
  },
  {
    kind: 'multi',
    id: 'por',
    task: 1,
    question: 'Merktu við öll pörin sem eru samoka sýru-basa pör.',
    options: [
      { id: 'hf', label: 'HF og F⁻' },
      { id: 'h2so4', label: 'H₂SO₄ og SO₄²⁻' },
      { id: 'nh4', label: 'NH₄⁺ og NH₃' },
      { id: 'hcl-naoh', label: 'HCl og NaOH' },
      { id: 'vatn', label: 'H₂O og OH⁻' },
    ],
    right: ['hf', 'nh4', 'vatn'],
    tooFew: 'Þig vantar par. Á hvaða pörum munar nákvæmlega einni róteind?',
    tooMany:
      'Þú merktir við par sem er ekki samoka. Teldu hve mörgum róteindum munar í hverju pari sem þú merktir við.',
    mixed:
      'Þig vantar par og þú merktir við par sem er ekki samoka. Á samoka pari munar nákvæmlega einni róteind.',
    why: 'Á HF og F⁻, á NH₄⁺ og NH₃ og á H₂O og OH⁻ munar einni róteind. Á H₂SO₄ og SO₄²⁻ munar tveimur og HCl og NaOH eru sýra og basi, en hvorugt verður að hinu við að gefa róteind eða taka við henni.',
  },

  // ── 2. Vatnið og Kw ──
  {
    kind: 'choice',
    id: 'oh-i-syru',
    task: 2,
    question: 'Sýru er bætt út í hreint vatn. Hvað verður um [OH⁻]?',
    options: [
      {
        id: 'null',
        label: '[OH⁻] verður núll, því sýran eyðir öllu OH⁻.',
        look: 'Ef [OH⁻] væri núll, hvert væri þá margfeldið [H⁺][OH⁻]?',
      },
      { id: 'minnkar', label: '[OH⁻] minnkar en verður aldrei núll.' },
      {
        id: 'obreytt',
        label: '[OH⁻] breytist ekki, því sýran gefur aðeins H⁺.',
        look: 'Margfeldið [H⁺][OH⁻] er fast. Hvað þarf þá að gerast þegar [H⁺] vex?',
      },
    ],
    right: 'minnkar',
    why: `[H⁺][OH⁻] er alltaf ${KW_TEXT}. Þegar [H⁺] vex minnkar [OH⁻] svo að margfeldið haldist, en [OH⁻] verður aldrei núll.`,
  },
  {
    kind: 'typed',
    id: 'oh-ur-h',
    task: 2,
    question: `Í lausn er [H⁺] = ${sci(GIVEN_H)} M. Hver er [OH⁻]?`,
    label: '[OH⁻]',
    unit: 'M',
    scientific: true,
    answer: OH_FROM_H,
    grading: { mode: 'relative', tolerance: 0.02 },
    answerText: `${sci(OH_FROM_H)} M`,
    answerHint: SCIENTIFIC_HINT,
    method: 'Margfeldið [H⁺][OH⁻] er Kw. Hvernig fæst þá [OH⁻] úr [H⁺]?',
    slips: [
      { value: GIVEN_H, mode: 'relative', text: 'Þetta er [H⁺] sjálft. Spurt er um [OH⁻].' },
      {
        value: KW * GIVEN_H,
        mode: 'relative',
        text: 'Hér hefur Kw verið margfaldað með [H⁺]. Kw er margfeldið [H⁺][OH⁻], svo það þarf að deila.',
      },
      {
        value: GIVEN_H / KW,
        mode: 'relative',
        text: 'Hér hefur [H⁺] verið deilt með Kw. Það á að vera á hinn veginn.',
      },
      {
        value: NEUTRAL_H / GIVEN_H,
        mode: 'relative',
        text: `Hér hefur ${NEUTRAL_TEXT} verið deilt með [H⁺]. Talan sem á að deila er Kw.`,
      },
      { value: signFlipped(OH_FROM_H), mode: 'relative', text: EXPONENT_SIGN },
    ],
    why: `[OH⁻] = Kw / [H⁺] = ${KW_TEXT} / ${sci(GIVEN_H)} = ${sci(OH_FROM_H)} M.`,
  },
  {
    kind: 'choice',
    id: 'sur-eda-basisk',
    task: 2,
    question: `Í lausn er [OH⁻] = ${sci(GIVEN_OH)} M. Er lausnin súr, hlutlaus eða basísk?`,
    options: [
      {
        id: 'sur',
        label: 'Súr',
        look: 'Finndu [H⁺] úr Kw og berðu hann saman við [OH⁻]. Hvor er meiri?',
      },
      {
        id: 'hlutlaus',
        label: 'Hlutlaus',
        look: `Í hlutlausri lausn er [OH⁻] = ${NEUTRAL_TEXT} M. Er ${sci(GIVEN_OH)} stærri eða minni tala?`,
      },
      { id: 'basisk', label: 'Basísk' },
    ],
    right: 'basisk',
    why: `[H⁺] = Kw / [OH⁻] = ${sci(H_FROM_OH)} M, sem er minni en [OH⁻]. Lausnin er því basísk.`,
  },

  // ── 3. pH-kvarðinn ──
  {
    kind: 'choice',
    id: 'a-milli',
    task: 3,
    question: `Í lausn er [H⁺] = ${sci(SCALE_H)} M. Á milli hvaða heilla pH-gilda er pH hennar? Svaraðu án reiknivélar.`,
    options: [
      {
        id: '2-3',
        label: '2 og 3',
        look: `10⁻² og 10⁻³ eru báðar stærri tölur en ${sci(SCALE_H)}. Á milli hvaða tíuvelda er talan?`,
      },
      { id: '3-4', label: '3 og 4' },
      {
        id: '4-5',
        label: '4 og 5',
        look: `10⁻⁴ gefur pH 4. Er ${sci(SCALE_H)} stærri eða minni tala en 10⁻⁴ og hvort hækkar pH eða lækkar þegar [H⁺] vex?`,
      },
      {
        id: 'minus',
        label: '−4 og −3',
        look: 'Mínusinn í pH = −log[H⁺] gerir pH jákvætt þegar [H⁺] er minni en 1.',
      },
    ],
    right: '3-4',
    columns: true,
    scale: true,
    why: `${sci(SCALE_H)} er á milli 10⁻⁴, sem gefur pH 4, og 10⁻³, sem gefur pH 3. pH er því á milli 3 og 4.`,
  },
  {
    kind: 'typed',
    id: 'ph-ur-h',
    task: 3,
    question: `Hvert er pH lausnar með [H⁺] = ${sci(SCALE_H)} M?`,
    label: 'pH',
    unit: '',
    scientific: false,
    answer: SCALE_PH,
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerText: dec(SCALE_PH, 2),
    answerHint: PH_HINT,
    method: 'pH er −log af [H⁺]. Notaðu log-takkann á reiknivélinni.',
    slips: [
      ...phSlips(SCALE_H),
      {
        value: otherP(SCALE_PH),
        mode: 'absolute',
        text: 'Þetta er pOH lausnarinnar. Spurt er um pH.',
      },
      {
        value: -powerOf(SCALE_H) + Math.log10(SCALE_H / Math.pow(10, powerOf(SCALE_H))),
        mode: 'absolute',
        text: 'Hér hefur logrinn af tölunni framan við tíuveldið verið lagður við. Meira H⁺ gefur lægra pH, svo hann dregst frá.',
      },
    ],
    why: `pH = −log(${sci(SCALE_H)}) = ${dec(SCALE_PH, 2)}, sem er á milli 3 og 4 eins og matið á undan sagði.`,
  },
  {
    kind: 'typed',
    id: 'h-ur-ph',
    task: 3,
    question: `Lausn hefur pH ${dec(GIVEN_PH, 2)}. Hver er [H⁺]?`,
    label: '[H⁺]',
    unit: 'M',
    scientific: true,
    answer: H_FROM_PH,
    grading: { mode: 'relative', tolerance: 0.03 },
    answerText: `${sci(H_FROM_PH)} M`,
    answerHint: SCIENTIFIC_HINT,
    method: 'Til baka úr pH er farið með tíuveldi: [H⁺] = 10^{−pH}.',
    slips: [
      {
        value: Math.pow(10, GIVEN_PH),
        mode: 'relative',
        text: 'Þetta er 10^{+pH}. Mínusinn vantar í veldisvísinn.',
      },
      {
        value: Math.log10(GIVEN_PH),
        mode: 'relative',
        text: 'Þetta er log af pH-gildinu. Til baka úr pH er farið hina leiðina, með tíuveldi.',
      },
      {
        value: otherIon(H_FROM_PH),
        mode: 'relative',
        text: 'Þetta er [OH⁻] lausnarinnar. Spurt er um [H⁺].',
      },
      {
        value: Math.exp(-GIVEN_PH),
        mode: 'relative',
        text: 'Þetta er e^{−pH}. pH notar tugalogrann, svo til baka er farið með 10^{−pH}.',
      },
    ],
    why: `[H⁺] = 10^{−${dec(GIVEN_PH, 2)}} = {${sci(H_FROM_PH)} M}.`,
  },
  {
    kind: 'typed',
    id: 'oh-ur-ph',
    task: 3,
    question: `Segjum að pH-pappír sýni pH ${dec(PAPER_PH, 0)} í lausninni eftir hvarfið í Tilraun 3. Hver er þá [OH⁻]?`,
    label: '[OH⁻]',
    unit: 'M',
    scientific: true,
    answer: PAPER_OH,
    grading: { mode: 'relative', tolerance: 0.05 },
    answerText: `${sci(PAPER_OH, 1)} M`,
    answerHint: SCIENTIFIC_HINT,
    method:
      'Tvær leiðir eru færar: finndu [H⁺] úr pH og notaðu Kw eða finndu pOH og svo [OH⁻] úr því.',
    slips: [
      { value: PAPER_H, mode: 'relative', text: 'Þetta er [H⁺] lausnarinnar. Spurt er um [OH⁻].' },
      { value: signFlipped(PAPER_OH), mode: 'relative', text: EXPONENT_SIGN },
      {
        value: PAPER_POH,
        mode: 'relative',
        text: 'Þetta er pOH lausnarinnar. Þaðan er eitt skref eftir í [OH⁻].',
      },
    ],
    why: `pOH = ${P_KW_TEXT} − ${dec(PAPER_PH, 0)} = ${dec(PAPER_POH, 0)}, svo [OH⁻] = 10^{−${dec(PAPER_POH, 0)}} = {${sci(PAPER_OH, 1)} M}. Lausnin er örlítið súr: [H⁺] er ${dec(PAPER_H / PAPER_OH, 0)} sinnum meiri en [OH⁻].`,
  },
  {
    kind: 'choice',
    id: 'hundradfalt',
    task: 3,
    question: `Lausn A hefur pH ${dec(LOW_PH, 0)} og lausn B hefur pH ${dec(HIGH_PH, 0)}. Hvað er rétt um [H⁺] í þeim?`,
    options: [
      {
        id: 'a-meira',
        label: `[H⁺] er ${dec(timesMoreH(LOW_PH, HIGH_PH), 0)} sinnum meiri í A en í B.`,
      },
      {
        id: 'tvofalt',
        label: `[H⁺] er ${dec(HIGH_PH - LOW_PH, 0)} sinnum meiri í A en í B.`,
        look: 'Hverju svarar hver eining á lograkvarða?',
      },
      {
        id: 'b-meira',
        label: `[H⁺] er ${dec(timesMoreH(LOW_PH, HIGH_PH), 0)} sinnum meiri í B en í A.`,
        look: 'Hvor lausnin er súrari, sú með lægra pH eða sú með hærra?',
      },
    ],
    right: 'a-meira',
    why: `Hver eining á pH-kvarðanum er tíföld breyting, svo á ${dec(HIGH_PH - LOW_PH, 0)} einingum er munurinn ${dec(timesMoreH(LOW_PH, HIGH_PH), 0)}-faldur. Lægra pH þýðir meira af H⁺.`,
  },

  // ── 4. Sterkar sýrur og basar ──
  {
    kind: 'typed',
    id: 'ph-saltsyru',
    task: 4,
    question: `Hvert er pH ${dec(STRONG_ACID_C, 3)} M saltsýru?`,
    label: 'pH',
    unit: '',
    scientific: false,
    answer: STRONG_ACID_PH,
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerText: dec(STRONG_ACID_PH, 2),
    answerHint: PH_HINT,
    method: 'Saltsýra er sterk sýra. Hvað segir það um [H⁺] í lausninni?',
    slips: [
      ...phSlips(STRONG_ACID_C),
      {
        value: otherP(STRONG_ACID_PH),
        mode: 'absolute',
        text: 'Þetta er pOH lausnarinnar. Spurt er um pH.',
      },
    ],
    why: `Saltsýra er sterk sýra og klofnar að fullu, svo [H⁺] = ${dec(STRONG_ACID_C, 3)} M og pH = −log(${dec(STRONG_ACID_C, 3)}) = ${dec(STRONG_ACID_PH, 2)}.`,
  },
  {
    kind: 'typed',
    id: 'ph-koh',
    task: 4,
    question: `Hvert er pH ${dec(STRONG_BASE_C, 4)} M KOH-lausnar?`,
    label: 'pH',
    unit: '',
    scientific: false,
    answer: STRONG_BASE_PH,
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerText: dec(STRONG_BASE_PH, 2),
    answerHint: PH_HINT,
    method: 'KOH er sterkur basi. Hvað segir það um [OH⁻] og hvernig fæst pH úr pOH?',
    slips: [
      {
        value: STRONG_BASE_POH,
        mode: 'absolute',
        text: 'Þetta er pOH lausnarinnar: KOH er basi, svo mólstyrkurinn er [OH⁻]. Þaðan er eitt skref eftir í pH.',
      },
      {
        value: -STRONG_BASE_POH,
        mode: 'absolute',
        text: 'Svarið er neikvætt, svo mínusinn gleymdist í pOH = −log[OH⁻]. Þaðan er svo eitt skref eftir í pH.',
      },
      {
        value: P_KW + STRONG_BASE_POH,
        mode: 'absolute',
        text: 'Svona þunn lausn fer ekki yfir pH 14. Athugaðu formerkið á pOH.',
      },
      {
        value: STRONG_BASE_C,
        mode: 'relative',
        text: 'Þetta er mólstyrkurinn, sem er [OH⁻]. Spurt er um pH.',
      },
    ],
    why: `KOH er sterkur basi, svo [OH⁻] = ${dec(STRONG_BASE_C, 4)} M. pOH = −log(${dec(STRONG_BASE_C, 4)}) = ${dec(STRONG_BASE_POH, 2)} og pH = ${P_KW_TEXT} − ${dec(STRONG_BASE_POH, 2)} = ${dec(STRONG_BASE_PH, 2)}.`,
  },
  {
    kind: 'multi',
    id: 'sterkar',
    task: 4,
    question: 'Hér eru fjórar lausnir og pH þeirra. Merktu við þær þar sem sýran er sterk.',
    options: BOTTLES.map((b) => ({ id: b.id, label: bottleLabel(b) })),
    right: BOTTLES.filter((b) => b.strong).map((b) => b.id),
    tooFew: 'Þig vantar lausn. Í lausn af sterkri sýru er [H⁺] jafn mólstyrk sýrunnar.',
    tooMany:
      'Þú merktir við lausn af veikri sýru. Berðu pH hverrar lausnar saman við það sem mólstyrkurinn gæfi ef sýran klofnaði að fullu.',
    mixed:
      'Þig vantar lausn og þú merktir við lausn af veikri sýru. Berðu pH hverrar lausnar saman við það sem mólstyrkurinn gæfi ef sýran klofnaði að fullu.',
    why: `Saltsýra og saltpéturssýra eru sterkar: pH þeirra er −log af mólstyrknum. Ediksýrulausnirnar hafa hærra pH en mólstyrkurinn gæfi, því aðeins lítill hluti sýrunnar klofnar. Taktu eftir að ${dec(BOTTLES[1].concentration, 1)} M ediksýra er súrari en ${dec(BOTTLES[0].concentration, 4)} M saltsýra þótt ediksýran sé veik.`,
  },
  {
    kind: 'choice',
    id: 'munurinn',
    task: 4,
    question: `${C_TEXT} M saltsýra hefur pH ${dec(STRONG_PH, 2)} en ${C_TEXT} M ediksýra pH ${dec(WEAK_PH, 2)}. Hvað segir munurinn?`,
    options: [
      {
        id: 'faerri',
        label: 'Að í ediksýrulausninni séu færri sýrusameindir.',
        look: 'Mólstyrkurinn er sá sami í báðum lausnunum. Hvað annað getur skýrt að [H⁺] sé minni?',
      },
      {
        id: 'tvaer',
        label: 'Að ediksýra gefi tvær róteindir en saltsýra eina.',
        look: 'Fleiri róteindir gæfu meira af H⁺ og lægra pH. Hvor lausnin hefur hærra pH?',
      },
      { id: 'hluti', label: 'Að aðeins lítill hluti ediksýrunnar hafi klofnað.' },
    ],
    right: 'hluti',
    why: `Í ediksýrulausninni er [H⁺] = ${WEAK_H_TEXT} M, um ${WEAK_PERCENT_TEXT} % af ${C_TEXT} M. Hinar sameindirnar eru enn óklofnar. Hve stór hluti klofnar ræðst af sýrufastanum Ka og um hann er fjallað í hlutum 1 til 3.`,
  },
];

// ─────────────────────────────── the marking ───────────────────────────────

/** Whether a typed number is the item's answer, within its tolerance. */
export function gradeTyped(item: TypedItem, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const { mode, tolerance } = item.grading;
  return mode === 'absolute'
    ? Math.abs(value - item.answer) <= tolerance
    : Math.abs(value - item.answer) <= Math.abs(item.answer) * tolerance;
}

/** What a set of marks is told on a first wrong try: `null` when it is right. */
export function multiVerdict(item: MultiItem, picked: ReadonlySet<string>): string | null {
  const missing = item.right.some((id) => !picked.has(id));
  const extra = [...picked].some((id) => !item.right.includes(id));
  if (missing && extra) return item.mixed;
  if (missing) return item.tooFew;
  if (extra) return item.tooMany;
  return null;
}

/** A label as the end of the sentence `Rétt svar: …`. */
export function asSentence(label: string): string {
  return /[.!?]$/.test(label) ? label : `${label}.`;
}

/** The right answer of an item in words, for `Rétt svar: …`. */
export function answerOf(item: GrunnurItem): string {
  if (item.kind === 'typed') return asSentence(item.answerText);
  if (item.kind === 'choice') {
    const right = item.options.find((option) => option.id === item.right);
    if (!right) throw new Error(`grunnur: ${item.id} has no option ${item.right}.`);
    return asSentence(right.label);
  }
  const labels = item.options.filter((o) => item.right.includes(o.id)).map((o) => o.label);
  return asSentence(labels.join('; '));
}

/** The first item of each part: its teaching page stands before it. */
export const FIRST_OF_TASK: Record<TaskNumber, number> = {
  1: ITEMS.findIndex((item) => item.task === 1),
  2: ITEMS.findIndex((item) => item.task === 2),
  3: ITEMS.findIndex((item) => item.task === 3),
  4: ITEMS.findIndex((item) => item.task === 4),
};

/** What a reader of the field is told when the entry is empty or no number. */
export const ENTRY_EMPTY = 'Sláðu svarið inn í reitinn áður en þú athugar.';
export const ENTRY_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu svarið með tölustöfum, t.d. 2,87.';
export const ENTRY_UNREADABLE_SCIENTIFIC =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu svarið með e fyrir tíuveldið, t.d. 1,8e-5 fyrir 1,8 × 10⁻⁵.';

/** The pH scale's words. */
export const SCALE_WORDS = {
  label: 'pH-kvarðinn frá 0 til 14, með [H⁺] í M fyrir ofan',
  acidic: 'súr',
  neutral: 'hlutlaus',
  basic: 'basísk',
  concentration: '[H⁺] (M)',
  pH: 'pH',
};

/** What the result screen says under the count. */
export const CLOSING =
  'Í Kanna og hlutum 1 til 3 á valmyndinni kemstu að því hvers vegna aðeins hluti veikrar sýru klofnar og hve stór hann er.';
