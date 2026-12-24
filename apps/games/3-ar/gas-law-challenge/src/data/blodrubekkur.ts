/**
 * Blöðrutilraunin: what the bench asks, in the order the class works through the worksheet
 * of "Tilraun 3: Hlutleysing sýru með gasmyndun" (EFNA3JL05).
 *
 * Every number on the screen is worked out in `engine/blodrubekkur.ts`, and so is every
 * worked answer and every slip a first verdict can name. A first verdict says what is wrong
 * with the student's own number and never prints the answer; an entry the bench cannot read,
 * or one rounded too far to mark, is asked again without spending a try.
 *
 * The bench uses the governed words and names the worksheet's once: kjörgaslögmálið
 * (gaslíkingin) and prósentuheimtur (nýtni).
 *
 * Left out, and listed for Siggi in the review queue: the worksheet's pH readings before and
 * after the reaction, and its questions on the conjugate pair.
 */
import { formatDecimal, molarMassOf, parseStudentNumber } from '@shared/utils';

import {
  ACID,
  DECIMALS,
  HPA_PER_ATM,
  READINGS,
  SODA,
  STEP,
  WORKSHEET,
  acidGrams,
  acidMoles,
  atomsOf,
  balloonCm3,
  balloonLitres,
  balloonLitresRaw,
  co2Moles,
  co2MolesRaw,
  limiting,
  litresOf,
  molesOf,
  mostLitres,
  mostLitresRaw,
  mostMoles,
  pressureAtm,
  pressureAtmRaw,
  radiusCm,
  radiusCmRaw,
  relativeStep,
  roomKelvin,
  rounded,
  sodaGrams,
  sodaGramsRaw,
  sodaMolarMass,
  sodaMoles,
  sphereLitres,
  volumeStep,
  yieldPercent,
  yieldPercentRaw,
} from '../engine/blodrubekkur';
import { R } from '../types';

export const BLODRUBEKKUR_TITLE = 'Blöðrutilraunin';

// ------------------------------------------------------------------ printing

/** A number as the bench prints it: the value, its decimals and the text. */
export interface Printed {
  value: number;
  decimals: number;
  text: string;
}
const fixed = (value: number, decimals: number): Printed => ({
  value,
  decimals,
  text: formatDecimal(value, decimals),
});
const d = formatDecimal;

/** Everything the bench prints, each worked out once. */
export const SHOWN = {
  molarMass: fixed(sodaMolarMass(), DECIMALS.molarMass),
  grams: fixed(sodaGrams(), DECIMALS.grams),
  sodaMoles: fixed(sodaMoles(), DECIMALS.moles),
  acidMoles: fixed(acidMoles(), DECIMALS.acidMoles),
  most: fixed(mostMoles(), DECIMALS.moles),
  atm: fixed(pressureAtm(), DECIMALS.atm),
  mostLitres: fixed(mostLitres(), DECIMALS.litres),
  radius: fixed(radiusCm(), DECIMALS.radius),
  litres: fixed(balloonLitres(), DECIMALS.litres),
  co2: fixed(co2Moles(), DECIMALS.moles),
  percent: fixed(yieldPercent(), DECIMALS.percent),
} as const;

const R_TEXT = `${d(R)} L·atm/(mól·K)`;
const HPA_TEXT = d(HPA_PER_ATM, 2);
const CIRCUMFERENCE = d(READINGS.circumferenceCm, 1);
const SODA_MOL = d(WORKSHEET.sodaMol);
const KELVIN = roomKelvin();
/** The acid's molar mass, for the worked answer. */
const ACID_MOLAR = d(molarMassOf(ACID), 2);

// --------------------------------------------------------------------- types

export type ItemId =
  'grom' | 'takmarkandi' | 'atm' | 'mest' | 'blodran' | 'mol' | 'heimtur' | 'ovissa';
export type LabId = 'undirbua' | 'maela';
/** The lines of the Mæliblað. */
export type LineId = 'm' | 'mest' | 'P' | 't' | 'C' | 'Vb' | 'n' | 'pct';

export interface Lab {
  /** The button's words, one per act, in order. */
  actions: string[];
  /** What the group is doing, shown where the question will stand. */
  task: string;
  /** What the bench reports after so many acts; nothing before the first. */
  status: (string | null)[];
}

export interface Field {
  key: string;
  label: string;
  unit: string;
}

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  /** What to look at after a first wrong try with this option. */
  look?: string;
}

export interface BenchItem {
  id: ItemId;
  prompt: string;
  fields?: Field[];
  options?: Option[];
  /** What to look at after a first wrong choice, where the option has no line of its own. */
  look?: string;
  /** The worked answer, shown once the item is settled. */
  answer: string;
  /** The acts that come before the question. */
  lab?: LabId;
  /** The line of the Mæliblað the item is about. */
  line: LineId;
}

export type Typed = Record<string, string>;

export interface Verdict {
  right: boolean;
  hint: string;
  /** Asked again without a try: the entry could not be read, or was rounded too far. */
  ask?: boolean;
}
const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });

// ---------------------------------------------------------------------- labs

export const LABS: Record<LabId, Lab> = {
  undirbua: {
    actions: ['Hella edikinu í flöskuna', 'Vigta matarsódann', 'Setja blöðruna á stútinn'],
    task: 'Gerðu tilraunina tilbúna: edikið í flöskuna, matarsódinn vigtaður og settur í blöðruna.',
    status: [
      null,
      `${WORKSHEET.vinegarMl} mL af borðediki eru komnir í ${WORKSHEET.bottleMl} mL gosflösku.`,
      `Vogin sýnir ${SHOWN.grams.text} g af matarsóda.`,
      'Matarsódinn er í blöðrunni og blaðran er á stútnum. Ekkert hefur enn farið ofan í edikið.',
    ],
  },
  maela: {
    actions: ['Mæla ummál blöðrunnar'],
    task: 'Loftbólurnar eru hættar að myndast. Mældu ummál blöðrunnar þar sem hún er breiðust.',
    status: [null, `Málbandið sýnir ${CIRCUMFERENCE} cm.`],
  },
};

// --------------------------------------------------------------------- items

/** The reaction without its meðjón, Na⁺. */
export const EQUATION = 'CH₃COOH + HCO₃⁻ → CH₃COO⁻ + H₂O + CO₂';

/** The sum that gives matarsódi's molar mass, as it is written out. */
function molarSum(): string {
  return atomsOf(SODA)
    .map((atom) => {
      const mass = d(atom.mass, atom.mass < 10 ? 3 : 2);
      return atom.count > 1 ? `${atom.count} × ${mass}` : mass;
    })
    .join(' + ');
}

const pct = (value: number, decimals: number): string => `${d(value, decimals)} %`;

export const items: BenchItem[] = [
  {
    id: 'grom',
    line: 'm',
    prompt: `Á verkseðlinum á að vigta ${SODA_MOL} mól af matarsóda, ${SODA}. Hve mörg grömm eru það?`,
    fields: [{ key: 'm', label: 'Massi matarsóda', unit: 'g' }],
    answer: `M(${SODA}) = ${molarSum()} = ${SHOWN.molarMass.text} g/mól. ${SODA_MOL} mól × ${SHOWN.molarMass.text} g/mól = ${SHOWN.grams.text} g.`,
  },
  {
    id: 'takmarkandi',
    line: 'mest',
    lab: 'undirbua',
    prompt: 'Hvort hvarfefnið klárast fyrst, og hve mikið CO₂ getur þá mest myndast?',
    options: [
      {
        id: 'sodi',
        text: `Matarsódinn, svo mest myndast ${SHOWN.sodaMoles.text} mól`,
        correct: limiting() === 'soda',
      },
      {
        id: 'syra',
        text: `Ediksýran, svo mest myndast ${SHOWN.acidMoles.text} mól`,
        correct: limiting() === 'acid',
        look: 'Berðu mólin saman. Af hvoru efninu er minna?',
      },
      {
        id: 'baedi',
        text: `Hvorugt, svo mest myndast ${d(sodaMoles() + acidMoles(), 3)} mól`,
        correct: false,
        look: 'Hvert mól af CO₂ þarf eitt mól af hvoru hvarfefni, svo mólin leggjast ekki saman.',
      },
    ],
    answer: `Hvarfið er eitt á móti einu og minna er af matarsódanum: ${SHOWN.sodaMoles.text} mól á móti ${SHOWN.acidMoles.text} mólum af ediksýru (um ${d(acidGrams())} g í ${WORKSHEET.vinegarMl} mL af ${WORKSHEET.acidGramsPer100Ml} % ediki, ${ACID_MOLAR} g/mól). Matarsódinn er því takmarkandi hvarfefni og mest geta myndast ${SHOWN.most.text} mól af CO₂. Na⁺ er meðjón og er sleppt úr jöfnunni.`,
  },
  {
    id: 'atm',
    line: 'P',
    prompt: `Á vef Veðurstofunnar stendur að loftþrýstingurinn sé ${READINGS.pressureHpa} hPa. Hver er hann í atm?`,
    fields: [{ key: 'P', label: 'Loftþrýstingur', unit: 'atm' }],
    answer: `${READINGS.pressureHpa} hPa / ${HPA_TEXT} hPa/atm = ${SHOWN.atm.text} atm.`,
  },
  {
    id: 'mest',
    line: 't',
    prompt: `Hve mikið rúmmál tækju ${SHOWN.most.text} mól af CO₂ í stofunni? Á verkseðlinum heitir kjörgaslögmálið gaslíkingin.`,
    fields: [{ key: 'V', label: 'Rúmmál', unit: 'L' }],
    answer: `T = ${READINGS.celsius} + 273 = ${KELVIN} K. V = nRT/P = ${SHOWN.most.text} × ${d(R)} × ${KELVIN} / ${SHOWN.atm.text} = ${SHOWN.mostLitres.text} L.`,
  },
  {
    id: 'blodran',
    line: 'Vb',
    lab: 'maela',
    prompt: 'Gerðu ráð fyrir að blaðran sé kúla. Hver er radíus hennar og rúmmál?',
    fields: [
      { key: 'r', label: 'Radíus', unit: 'cm' },
      { key: 'Vb', label: 'Rúmmál', unit: 'L' },
    ],
    answer: `r = ${CIRCUMFERENCE} cm / (2π) = ${SHOWN.radius.text} cm. V = 4π × (${SHOWN.radius.text} cm)³ / 3 = ${balloonCm3()} cm³ = ${SHOWN.litres.text} L.`,
  },
  {
    id: 'mol',
    line: 'n',
    prompt:
      'Loftið yfir edikinu var í flöskunni fyrir hvarfið og er þar enn, svo aðeins rúmmál blöðrunnar telst. Hve mörg mól af CO₂ mynduðust?',
    fields: [{ key: 'n', label: 'CO₂ sem myndaðist', unit: 'mól' }],
    answer: `n = PV/(RT) = ${SHOWN.atm.text} × ${SHOWN.litres.text} / (${d(R)} × ${KELVIN}) = ${SHOWN.co2.text} mól. Loftið yfir edikinu er ekki talið með, því það var í flöskunni fyrir hvarfið.`,
  },
  {
    id: 'heimtur',
    line: 'pct',
    prompt: 'Hverjar eru prósentuheimturnar í hvarfinu? Á verkseðlinum heita þær nýtni.',
    fields: [{ key: 'pct', label: 'Prósentuheimtur', unit: '%' }],
    answer: `${SHOWN.co2.text} mól / ${SHOWN.most.text} mól × 100 % = ${pct(SHOWN.percent.value, DECIMALS.percent)}. Hluti koldíoxíðsins varð eftir uppleystur í vökvanum, eins og í gosi, og blaðran er ekki nákvæm kúla.`,
  },
  {
    id: 'ovissa',
    line: 'C',
    prompt: 'Hvar er mesta óvissan í þessum mælingum?',
    look: 'Hve stór hluti af hverri mælingu er óvissan? Og hvaða mæling er sett í þriðja veldi?',
    options: [
      { id: 'massi', text: 'Í massa matarsódans', correct: false },
      { id: 'ummal', text: 'Í ummáli blöðrunnar', correct: true },
      { id: 'thrystingur', text: 'Í loftþrýstingnum', correct: false },
    ],
    answer: `Málbandið les á ${d(STEP.tapeCm)} cm af ${CIRCUMFERENCE} cm, um ${pct(relativeStep.tape(), 1)}. Í rúmmáli kúlu er radíusinn í þriðja veldi, svo sú óvissa þrefaldast í um ${pct(volumeStep(), 0)}, og blaðran er heldur ekki nákvæm kúla. Vogin les á ${pct(relativeStep.balance(), 1)} af massanum og loftþrýstingurinn er gefinn á ${pct(relativeStep.pressure(), 1)}.`,
  },
];

/** Where each item stands in the run. */
export const AT = Object.fromEntries(items.map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

// --------------------------------------------------------- what stands beside

/** The numbers an item is worked out from: a caption and its rows. */
export interface FactSheet {
  caption: string;
  rows: [string, string][];
  /** A line under the rows, such as the equation. */
  note?: string;
}

export const FACTS: Partial<Record<ItemId, FactSheet>> = {
  grom: {
    caption: 'Atómmassar (g/mól)',
    rows: atomsOf(SODA).map((atom) => [atom.symbol, d(atom.mass, atom.mass < 10 ? 3 : 2)]),
  },
  takmarkandi: {
    caption: 'Hvarfefnin',
    rows: [
      ['Matarsódi í blöðrunni', `${SHOWN.sodaMoles.text} mól`],
      [`Ediksýra í ${WORKSHEET.vinegarMl} mL af ediki`, `${SHOWN.acidMoles.text} mól`],
    ],
    note: EQUATION,
  },
  atm: {
    caption: 'Gögn',
    rows: [
      ['Loftþrýstingur í dag', `${READINGS.pressureHpa} hPa`],
      ['1 atm', `${HPA_TEXT} hPa`],
    ],
  },
  mest: {
    caption: 'Kjörgaslögmálið, PV = nRT',
    rows: [
      ['Mest mögulegt CO₂, n', `${SHOWN.most.text} mól`],
      ['Loftþrýstingur, P', `${SHOWN.atm.text} atm`],
      ['Hitamælirinn í stofunni', `${READINGS.celsius} °C`],
      ['R', R_TEXT],
    ],
  },
  blodran: {
    // The tape's reading stands in the line above the fields, so it is not repeated here.
    caption: 'Formúlur',
    rows: [
      ['Ummál hrings', '2πr'],
      ['Rúmmál kúlu', '4πr³/3'],
      ['1 L', '1000 cm³'],
    ],
  },
  mol: {
    caption: 'Af mæliblaðinu',
    rows: [
      ['Rúmmál blöðrunnar, V', `${SHOWN.litres.text} L`],
      ['Loftþrýstingur, P', `${SHOWN.atm.text} atm`],
      ['Hitastig í stofunni', `${READINGS.celsius} °C`],
      ['R', R_TEXT],
    ],
  },
  heimtur: {
    caption: 'Af mæliblaðinu',
    rows: [
      ['CO₂ sem myndaðist', `${SHOWN.co2.text} mól`],
      ['Mest mögulegt CO₂', `${SHOWN.most.text} mól`],
    ],
  },
  ovissa: {
    caption: 'Hve nákvæmt les hvert tæki?',
    rows: [
      ['Vogin', `${d(STEP.balanceG, 2)} g af ${SHOWN.grams.text} g`],
      ['Málbandið', `${d(STEP.tapeCm)} cm af ${CIRCUMFERENCE} cm`],
      ['Loftþrýstingur', `${STEP.pressureHpa} hPa af ${READINGS.pressureHpa} hPa`],
    ],
  },
};

/** What each drawing of the bottle shows, read out in its place. */
export const PICTURE = {
  empty: `Tóm ${WORKSHEET.bottleMl} mL gosflaska.`,
  vinegar: `${WORKSHEET.bottleMl} mL gosflaska með ${WORKSHEET.vinegarMl} mL af ediki.`,
  limp: 'Flaskan með edikinu. Blaðran er á stútnum og hangir niður með matarsódann í sér.',
  full: 'Flaskan með edikinu. Blaðran á stútnum er blásin út.',
  predicted: `Blaðran á stútnum er blásin út. Brotin lína utan um hana sýnir kúlu sem tekur ${SHOWN.mostLitres.text} L.`,
  tape: 'Blaðran á stútnum er blásin út og málband liggur utan um hana þar sem hún er breiðust.',
};

/** The lines of the Mæliblað, in the worksheet's order, each with what it holds once written. */
export const RECORD: { key: LineId; label: string; value: string }[] = [
  { key: 'm', label: 'Matarsódi sem við vigtuðum (g)', value: SHOWN.grams.text },
  { key: 'mest', label: 'Mest mögulegt CO₂ (mól)', value: SHOWN.most.text },
  { key: 'P', label: 'Loftþrýstingur (atm)', value: SHOWN.atm.text },
  { key: 't', label: 'Hitastig í stofunni (°C)', value: String(READINGS.celsius) },
  { key: 'C', label: 'Ummál blöðru (cm)', value: CIRCUMFERENCE },
  { key: 'Vb', label: 'Rúmmál blöðru (L)', value: SHOWN.litres.text },
  { key: 'n', label: 'CO₂ sem myndaðist (mól)', value: SHOWN.co2.text },
  { key: 'pct', label: 'Prósentuheimtur (%)', value: SHOWN.percent.text },
];

// ---------------------------------------------------------------- prediction

export interface Prediction {
  /** The item it stands before. */
  before: number;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  /** What is seen when the matarsódi goes in. */
  seen: string;
  explanation: string;
}

/** The volume a student who adds the bottle's air would expect, in L. */
export const withAirLitres = mostLitres() + WORKSHEET.airMl / 1000;

export const PREDICTION: Prediction = {
  before: AT.blodran,
  setup: `Blaðran er á stútnum og matarsódinn enn í henni. Yfir edikinu í flöskunni eru um ${WORKSHEET.airMl} mL af lofti.`,
  question: `Mest geta myndast ${SHOWN.mostLitres.text} L af CO₂. Hve stór verður blaðran þegar matarsódinn fer ofan í edikið?`,
  options: [
    { id: 'meira', label: `Um ${d(withAirLitres, 2)} L: loftið í flöskunni bætist við` },
    { id: 'jafnt', label: `Um ${SHOWN.mostLitres.text} L: allt CO₂ fer í blöðruna` },
    { id: 'minna', label: `Eitthvað minni en ${SHOWN.mostLitres.text} L` },
  ],
  outcome: 'minna',
  seen: `Það freyðir í flöskunni og blaðran blæs út. Brotna línan sýnir kúlu sem tekur ${SHOWN.mostLitres.text} L.`,
  explanation: `Blaðran varð minni en ${SHOWN.mostLitres.text} L. Loftið yfir edikinu var í flöskunni fyrir hvarfið og er þar enn, svo blaðran stækkar aðeins um gasið sem bættist við. Hluti koldíoxíðsins verður líka eftir uppleystur í vökvanum, eins og í gosi.`,
};

/** Counted items and the prediction, for the bar's position. */
export const STEPS = items.length + 1;

// -------------------------------------------------------------------- judges

export const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.';
export const COMMA = 'Tölustafirnir eru réttir en komman er ekki á réttum stað.';
export const TEMP_SLIP =
  'Hitastigið var notað í °C. Í PV = nRT er T alltaf í kelvinum: K = °C + 273.';
export const PRESSURE_SLIP = `Þrýstingurinn var notaður í hPa. Með R = ${R_TEXT} á hann að vera í atm.`;
const COARSE = 'Þetta er of gróft námundað til að meta það.';

/** How far from the worked value a typed number may be, as a share of it. */
export const TOLERANCE = {
  grams: 0.005,
  atm: 0.005,
  litres: 0.015,
  radius: 0.01,
  moles: 0.015,
} as const;
/** Prósentuheimtur are marked to the percentage point. */
export const PERCENT_POINTS = 1;
/** A slip is recognised within half a percent of the value it gives. */
const SLIP_TOLERANCE = 0.005;

const near = (value: number, target: number, tolerance: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
const same = (value: number, printed: Printed): boolean =>
  Number.isFinite(value) && Math.abs(value - printed.value) <= 0.5 * 10 ** -printed.decimals + 1e-9;
const shifted = (value: number, target: number, tolerance: number): boolean =>
  [-2, -1, 1, 2].some((power) => near(value * 10 ** power, target, tolerance));

/** The decimals of a plain number as typed, or null where it is written another way. */
function typedDecimals(typed: string): number | null {
  const match = typed.trim().match(/^[-+−]?\d+(?:[.,](\d+))?$/);
  return match ? (match[1] ?? '').length : null;
}
/** A right value rounded further than the bench can mark. */
function coarse(typed: string, value: number, raw: number, printed: Printed): boolean {
  const decimals = typedDecimals(typed);
  if (decimals === null || decimals >= printed.decimals) return false;
  return value !== 0 && rounded(raw, decimals) === value;
}

export interface Slip {
  /** The value a student who made this mistake would get. */
  value: number;
  /** What the student's number is, said without the answer. */
  text: string;
}

interface Target {
  /** The worked value before it is rounded for the Mæliblað. */
  raw: number;
  printed: Printed;
  /** Whether a typed value is the worked value. */
  accepts: (value: number) => boolean;
  /** Asked again with this when the value is right but rounded too far. */
  coarse: string;
  slips: Slip[];
  /** The hint when the bench cannot say what went wrong. */
  general: string;
}

const share =
  (raw: number, printed: Printed, tolerance: number) =>
  (value: number): boolean =>
    near(value, raw, tolerance) || same(value, printed);

const atomOnce = atomsOf(SODA).reduce((sum, atom) => sum + atom.mass, 0);

export const TARGETS = {
  m: {
    raw: sodaGramsRaw(),
    printed: SHOWN.grams,
    accepts: share(sodaGramsRaw(), SHOWN.grams, TOLERANCE.grams),
    coarse: `${COARSE} Vogin sýnir ${d(STEP.balanceG, 2)} g, svo skráðu massann með tveimur aukastöfum.`,
    slips: [
      {
        value: sodaMolarMass(),
        text: 'Þetta er mólmassinn, massi eins móls. Á verkseðlinum er beðið um minna en eitt mól.',
      },
      {
        value: WORKSHEET.sodaMol * atomOnce,
        text: `Litla talan á eftir O í ${SODA} segir hve mörg O-atómin eru. Teldu atómmassa O jafn oft.`,
      },
      {
        value: WORKSHEET.sodaMol / sodaMolarMass(),
        text: 'Þú deildir. Skoðaðu einingarnar: hvaða aðgerð á mól og g/mól gefur grömm?',
      },
      {
        value: sodaMolarMass() / WORKSHEET.sodaMol,
        text: 'Þú deildir. Skoðaðu einingarnar: hvaða aðgerð á mól og g/mól gefur grömm?',
      },
    ],
    general: `Finndu fyrst mólmassa ${SODA} úr atómmössunum. Massinn er svo mólfjöldinn sinnum mólmassinn.`,
  },
  P: {
    raw: pressureAtmRaw(),
    printed: SHOWN.atm,
    accepts: share(pressureAtmRaw(), SHOWN.atm, TOLERANCE.atm),
    coarse: `${COARSE} Skráðu þrýstinginn með þremur aukastöfum.`,
    slips: [
      { value: READINGS.pressureHpa, text: 'Þetta er þrýstingurinn í hPa. Hér er spurt um atm.' },
      {
        value: READINGS.pressureHpa / 10,
        text: 'Þetta er þrýstingurinn í kPa. Hér er spurt um atm.',
      },
      {
        value: HPA_PER_ATM / READINGS.pressureHpa,
        text: 'Þú deildir í öfuga átt. Í dag er þrýstingurinn lægri en 1 atm, svo talan á að vera undir 1.',
      },
      {
        value: READINGS.pressureHpa * HPA_PER_ATM,
        text: 'Þú margfaldaðir. Loftþrýstingur er alltaf nálægt 1 atm, svo talan á að vera nálægt 1.',
      },
    ],
    general: 'Skoðaðu gögnin: hve mörg hPa eru í einu atm?',
  },
  V: {
    raw: mostLitresRaw(),
    printed: SHOWN.mostLitres,
    accepts: share(mostLitresRaw(), SHOWN.mostLitres, TOLERANCE.litres),
    coarse: `${COARSE} Skráðu rúmmálið með tveimur aukastöfum.`,
    slips: [
      { value: litresOf(mostMoles(), READINGS.celsius, pressureAtm()), text: TEMP_SLIP },
      { value: litresOf(mostMoles(), KELVIN, READINGS.pressureHpa), text: PRESSURE_SLIP },
      {
        value: mostLitresRaw() * 1000,
        text: 'Þetta er rúmmálið í mL. Hér er spurt um lítra.',
      },
      {
        value: mostMoles() * R * KELVIN * pressureAtm(),
        text: 'Þú margfaldaðir með þrýstingnum. Leystu PV = nRT fyrir V.',
      },
    ],
    general: 'Leystu PV = nRT fyrir V. Hitastigið á að vera í kelvinum og þrýstingurinn í atm.',
  },
  r: {
    raw: radiusCmRaw(),
    printed: SHOWN.radius,
    accepts: share(radiusCmRaw(), SHOWN.radius, TOLERANCE.radius),
    coarse: `${COARSE} Skráðu radíusinn með tveimur aukastöfum.`,
    slips: [
      {
        value: READINGS.circumferenceCm,
        text: 'Þetta er ummálið. Radíusinn er vegalengdin frá miðju kúlunnar út að brún.',
      },
      {
        value: 2 * radiusCmRaw(),
        text: 'Þetta er þvermálið. Radíusinn er helmingurinn af því.',
      },
      {
        value: READINGS.circumferenceCm / 2,
        text: 'Þú deildir aðeins með 2. Í ummáli hrings er π líka.',
      },
      {
        value: READINGS.circumferenceCm * 2 * Math.PI,
        text: 'Þú margfaldaðir með 2π. Radíusinn er minni en ummálið.',
      },
    ],
    general: 'Ummál hrings er 2πr. Leystu fyrir r.',
  },
  Vb: {
    raw: balloonLitresRaw(),
    printed: SHOWN.litres,
    accepts: share(balloonLitresRaw(), SHOWN.litres, TOLERANCE.litres),
    coarse: `${COARSE} Skráðu rúmmálið með tveimur aukastöfum.`,
    slips: [
      {
        value: balloonLitresRaw() * 1000,
        text: 'Þetta er rúmmálið í cm³. Hér er spurt um lítra.',
      },
      {
        value: sphereLitres(2 * radiusCm()),
        text: 'Þú settir þvermálið inn fyrir r. Í jöfnunni er r radíusinn.',
      },
      {
        value: sphereLitres(READINGS.circumferenceCm),
        text: 'Þú settir ummálið inn fyrir r. Í jöfnunni er r radíusinn.',
      },
      { value: 3 * balloonLitresRaw(), text: 'Það vantar að deila með 3.' },
    ],
    general: 'Rúmmál kúlu er 4πr³/3. Með r í cm kemur það í cm³, og 1000 cm³ eru 1 L.',
  },
  n: {
    raw: co2MolesRaw(),
    printed: SHOWN.co2,
    accepts: share(co2MolesRaw(), SHOWN.co2, TOLERANCE.moles),
    coarse: `${COARSE} Skráðu mólin með þremur markverðum stöfum.`,
    slips: [
      { value: molesOf(pressureAtm(), balloonLitres(), READINGS.celsius), text: TEMP_SLIP },
      { value: molesOf(READINGS.pressureHpa, balloonLitres(), KELVIN), text: PRESSURE_SLIP },
      {
        value: molesOf(pressureAtm(), balloonLitres() * 1000, KELVIN),
        text: 'Rúmmálið var notað í mL. Í PV = nRT á það að vera í lítrum.',
      },
      {
        value: molesOf(pressureAtm(), balloonLitres() + WORKSHEET.airMl / 1000, KELVIN),
        text: 'Þú bættir loftinu í flöskunni við rúmmálið. Það loft var þar fyrir hvarfið, svo blaðran ein sýnir hve mikið gas bættist við.',
      },
      {
        value: mostMoles(),
        text: 'Þetta er mesta mögulega magnið. Hér er spurt um það sem myndaðist í raun: notaðu rúmmál blöðrunnar.',
      },
      {
        value: (R * KELVIN) / (pressureAtm() * balloonLitres()),
        text: 'Þú deildir í öfuga átt. Leystu PV = nRT fyrir n.',
      },
    ],
    general:
      'Leystu PV = nRT fyrir n. Rúmmálið er rúmmál blöðrunnar í lítrum og hitastigið á að vera í kelvinum.',
  },
  pct: {
    raw: yieldPercentRaw(),
    printed: SHOWN.percent,
    accepts: (value: number) =>
      Number.isFinite(value) && Math.abs(value - yieldPercentRaw()) <= PERCENT_POINTS + 1e-9,
    coarse: `${COARSE} Skráðu prósenturnar með einum aukastaf.`,
    slips: [
      {
        value: (100 * mostMoles()) / co2Moles(),
        text: 'Þú deildir í öfuga átt. Prósentuheimtur verða ekki hærri en 100 %.',
      },
      {
        value: co2Moles() / mostMoles(),
        text: 'Þetta er hlutfallið sem brot. Hér er spurt um prósentur.',
      },
      {
        value: 100 - yieldPercentRaw(),
        text: 'Þetta er hlutinn sem vantar upp á. Prósentuheimtur segja hve stór hluti myndaðist.',
      },
    ],
    general:
      'Prósentuheimtur eru það sem myndaðist sem hluti af því sem mest gat myndast, í prósentum.',
  },
} satisfies Record<string, Target>;

export type FieldKey = keyof typeof TARGETS;

/** The verdict on one typed number. */
export function judgeField(key: FieldKey, entry: string): Verdict {
  const target: Target = TARGETS[key];
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  if (target.accepts(value)) return RIGHT;
  if (coarse(entry, value, target.raw, target.printed)) return ask(target.coarse);
  const slip = target.slips.find((candidate) => near(value, candidate.value, SLIP_TOLERANCE));
  if (slip) return wrong(slip.text);
  if (shifted(value, target.raw, SLIP_TOLERANCE)) return wrong(COMMA);
  return wrong(target.general);
}

/**
 * The verdict on a typed item. An item of two fields is right when both are; the first field
 * that is not right gives the verdict, and where one of them is asked again nothing is spent.
 */
export function judge(item: BenchItem, typed: Typed): Verdict {
  if (!item.fields) throw new Error(`${item.id} is not a typed item`);
  const verdicts = item.fields.map((field) =>
    judgeField(field.key as FieldKey, typed[field.key] ?? '')
  );
  const asked = verdicts.find((verdict) => verdict.ask);
  if (asked) return asked;
  return verdicts.find((verdict) => !verdict.right) ?? RIGHT;
}

/**
 * The reason under a choice item's verdict. A first wrong try says what to look at; a right
 * answer, or the second wrong try, gets the explanation.
 */
export function choiceReason(item: BenchItem, picked: string, showAnswer: boolean): string {
  const option = item.options?.find((candidate) => candidate.id === picked);
  if (!option) return '';
  if (option.correct || showAnswer) return item.answer;
  return option.look ?? item.look ?? '';
}

// ---------------------------------------------------------------- the result

export const RESULT_NOTE = 'Spáin telst ekki með.';
/** What the group found, on the result screen. */
export const RESULT_LINE = `Úr ${SHOWN.grams.text} g af matarsóda mynduðust ${SHOWN.co2.text} mól af CO₂ í blöðrunni, ${pct(SHOWN.percent.value, DECIMALS.percent)} af því sem mest gat myndast.`;
/** The half of the worksheet the bench leaves to the lesson. */
export const RESULT_REST =
  'Í tímanum mælið þið líka pH ediksins fyrir og eftir hvarfið og skoðið samoka sýru-basa parið.';
