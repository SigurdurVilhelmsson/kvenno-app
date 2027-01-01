import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { APPENDIX_D1_ACIDS, pKa } from '@shared/data/appendix-d';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Every pKa comes from
 * Appendix D and each step is worked out from the numbers printed before it. Never take a task or
 * a number from a class test, which is confidential.
 */
const ACIDS = {
  acetic: { name: 'ediksýru', acid: 'CH₃COOH', base: 'CH₃COO⁻', salt: 'CH₃COONa' },
  formic: { name: 'maurasýru', acid: 'HCOOH', base: 'HCOO⁻', salt: 'HCOONa' },
  propionic: { name: 'própansýru', acid: 'C₂H₅COOH', base: 'C₂H₅COO⁻', salt: 'C₂H₅COONa' },
} as const;
type Key = keyof typeof ACIDS;
const pkaOf = (key: Key) => toDecimals(pKa(APPENDIX_D1_ACIDS[key].ka[0]), 2);
const signed = (value: number) => toDecimals(Math.abs(value), 2).text;
const plus = (value: number) => (value < 0 ? `− ${signed(value)}` : `+ ${signed(value)}`);

// -------------------------------------------- 1. a buffer before and after a base

const baseTask = (
  id: string,
  key: Key,
  p: { litres: number; acid: number; base: number; added: number }
): PaperTask => {
  const { name, acid, base, salt } = ACIDS[key];
  const pk = pkaOf(key);
  const [a, b] = [toFigures(p.acid), toFigures(p.base)];
  const na = toFigures(p.added, 2);
  const first = toDecimals(Math.log10(b.value / a.value), 2);
  const before = toDecimals(pk.value + first.value, 2);
  const [a2, b2] = [toFigures(a.value - na.value), toFigures(b.value + na.value)];
  const second = toDecimals(Math.log10(b2.value / a2.value), 2);
  const after = toDecimals(pk.value + second.value, 2);
  const litres = toFigures(p.litres);
  const water = toDecimals(14 + Math.log10(na.value / litres.value), 2);
  return {
    id,
    heading: 'Stuðpúði fær á sig basa',
    task: [
      `Í {${litres.text} L} af lausn eru {${a.text} mól} af ${acid} og {${b.text} mól} af ${salt}. pKa hjá ${name} er ${pk.text}.`,
      `Svo er {${na.text} mól} af NaOH bætt út í. Rúmmálið breytist ekki.`,
    ],
    parts: [
      'Reiknaðu pH áður en basanum er bætt við.',
      'Skrifaðu hvarfið sem verður þegar basinn kemur í lausnina.',
      'Reiknaðu pH á eftir.',
      'Hvert yrði pH ef jafn mikið af NaOH færi í hreint vatn í sama rúmmáli?',
    ],
    solution: [
      `a) {pH = pKa} {+ log(n(${base}) / n(${acid}))} {= ${pk.text} + log(${b.text} / ${a.text})} {= ${pk.text} ${plus(first.value)} = ${before.text}}`,
      `b) {${acid} + OH⁻} {→ ${base} + H₂O}. Hvarfið gengur alla leið, því OH⁻ er sterkur basi.`,
      `c) Af sýrunni er eftir {${a.text} − ${na.text}} {= ${a2.text} mól} og af basanum {${b.text} + ${na.text}} {= ${b2.text} mól}.`,
      `{pH = ${pk.text} + log(${b2.text} / ${a2.text})} {= ${pk.text} ${plus(second.value)} = ${after.text}}`,
      `d) {[OH⁻] = ${na.text} mól / ${litres.text} L} {= ${toFigures(na.value / litres.value, 2).text} M} og pH verður ${water.text}. Stuðpúðinn hækkaði aðeins um ${toDecimals(after.value - before.value, 2).text}.`,
    ],
    checks: [
      { id: 'rod', text: 'Basinn er ofan við strikið í hlutfallinu og sýran neðan við.' },
      { id: 'hvarf', text: 'Ég reiknaði fyrst hvarfið við OH⁻ og svo pH.' },
      { id: 'badar', text: 'Sýran minnkar jafn mikið og basinn eykst.' },
      { id: 'mat', text: 'Ég bar breytinguna á pH saman við hreint vatn.' },
    ],
  };
};
const ADDED: readonly PaperTask[] = [
  baseTask('basi-edik', 'acetic', { litres: 1, acid: 0.3, base: 0.24, added: 0.03 }),
  baseTask('basi-maura', 'formic', { litres: 0.5, acid: 0.15, base: 0.2, added: 0.02 }),
];

// ---------------------------------------------------- 2. how much salt to weigh out

const recipeTask = (
  id: string,
  key: Key,
  p: { litres: number; acid: number; ph: number }
): PaperTask => {
  const { name, acid, base, salt } = ACIDS[key];
  const pk = pkaOf(key);
  const ph = toDecimals(p.ph, 2);
  const power = toDecimals(ph.value - pk.value, 2);
  const ratio = toFigures(10 ** power.value);
  const c = toFigures(p.acid);
  const wanted = toFigures(ratio.value * c.value);
  const litres = toFigures(p.litres);
  const moles = toFigures(wanted.value * litres.value);
  const mass = molarMass(salt);
  return {
    id,
    heading: 'Hve mikið salt þarf í stuðpúðann?',
    task: [
      `Þú hefur {${litres.text} L} af {${c.text} M} ${name}, ${acid}, og ætlar að búa til stuðpúða með {pH = ${ph.text}}. pKa er ${pk.text}. Rúmmálið breytist ekki þegar saltið leysist upp.`,
    ],
    parts: [
      `Hvert þarf hlutfallið {[${base}] / [${acid}]} að vera?`,
      `Hve mörg grömm af ${salt} þarf?`,
      'Hvers vegna hentar þessi sýra í stuðpúða með þetta pH?',
    ],
    solution: [
      `a) {log([${base}] / [${acid}])} {= pH − pKa} {= ${ph.text} − ${pk.text}} {= ${power.text.replace('-', '−')}}. Hlutfallið er 10 í veldinu {${power.text.replace('-', '−')}}, sem er {${ratio.text}}.`,
      `b) {[${base}] = ${ratio.text} × ${c.text} M} {= ${wanted.text} M} og {n = ${wanted.text} mól/L × ${litres.text} L} {= ${moles.text} mól}.`,
      `{m = ${moles.text} mól × ${mass.text} g/mól} {= ${toFigures(moles.value * mass.value).text} g}`,
      'c) pKa er innan við 1 frá pH. Þá er nóg af bæði sýru og basa í lausninni til að taka við viðbót af hvoru sem er.',
    ],
    checks: [
      { id: 'rod', text: 'pKa er dregið frá pH, ekki öfugt.' },
      {
        id: 'gaeti',
        text: 'Ég gáði hvort hlutfallið er hærra en 1 þegar pH er hærra en pKa og lægra en 1 þegar það er lægra.',
      },
      { id: 'rummal', text: 'Ég margfaldaði með rúmmálinu áður en ég fór í grömm.' },
      { id: 'salt', text: 'Mólmassinn er saltsins, ekki sýrunnar.' },
    ],
  };
};
const RECIPE: readonly PaperTask[] = [
  recipeTask('uppskrift-edik', 'acetic', { litres: 0.5, acid: 0.2, ph: 5.1 }),
  recipeTask('uppskrift-maura', 'formic', { litres: 0.25, acid: 0.3, ph: 3.5 }),
  recipeTask('uppskrift-propion', 'propionic', { litres: 2, acid: 0.15, ph: 4.7 }),
];

// ------------------------------------------------------- 3. which pairs, and why

const PAIRS: PaperTask = {
  id: 'hvada-por',
  heading: 'Hvaða blöndur eru stuðpúðar?',
  task: ['Jafn mörg mól af báðum efnum eru leyst upp í vatni, nema annað sé tekið fram.'],
  parts: [
    'HF og NaF',
    'HNO₃ og KNO₃',
    'NH₃ og NH₄Cl',
    '{0,20 mól} af HCOOH og {0,10 mól} af NaOH',
    '{0,10 mól} af HCOOH og {0,10 mól} af NaOH',
  ],
  solution: [
    'a) Stuðpúði. HF er veik sýra og F⁻ er samoka basi hennar.',
    'b) Ekki stuðpúði. HNO₃ er sterk sýra og klofnar öll. NO₃⁻ er svo veikur basi að hann tekur ekki við H⁺.',
    'c) Stuðpúði. NH₃ er veikur basi og NH₄⁺ er samoka sýra hans.',
    'd) Stuðpúði. NaOH hvarfast við helming sýrunnar: {HCOOH + OH⁻ → HCOO⁻ + H₂O}. Eftir eru {0,10 mól} af HCOOH og {0,10 mól} af HCOO⁻.',
    'e) Ekki stuðpúði. Öll sýran hefur hvarfast. Aðeins HCOO⁻ er eftir og engin sýra til að taka við meiri basa.',
  ],
  checks: [
    { id: 'par', text: 'Við hvern stuðpúða nefndi ég bæði veika efnið og samoka efni þess.' },
    { id: 'sterk', text: 'Ég skrifaði hvers vegna sterk sýra dugar ekki.' },
    { id: 'hvarf', text: 'Í d) og e) skrifaði ég hvarfið og hvað er eftir.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [ADDED, RECIPE, PAIRS];
