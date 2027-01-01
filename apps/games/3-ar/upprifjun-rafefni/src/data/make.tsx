/**
 * Makes the review's items. An item is written as an element, two couples or a nuclide; the
 * answer, the slips and the working are worked out here, so none can disagree with another.
 * The items are the game's own: the class's tests set the kinds of task, never a question.
 */
import {
  anyTask,
  choiceTask,
  numberTask,
  threeFigures,
  Words,
  workedTarget,
  type AnyTask,
} from '@shared/components/Sections';
import type { Couple } from '@shared/data/electrode-potentials';
import { elementAt } from '@shared/data/periodic-table';
import {
  cellHalves,
  electronsTransferred,
  FARADAY,
  nernst,
  NERNST_SLOPE,
  spontaneousCell,
  type Cell,
} from '@shared/engine/cell';
import { coreOf } from '@shared/engine/electrons';
import {
  after,
  CHANGE,
  decayEquation,
  longName,
  neutrons,
  nuclide,
  PARTICLES,
  stepsBetween,
  written,
} from '@shared/engine/nuclei';
import { E, volts } from '@shared/engine/potentials';
import { formatDecimal } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

const say = (value: number, decimals: number) => formatDecimal(value, decimals).replace('-', '−');
const three = (value: number) => threeFigures(value).text;
/** `96 485`, with a space that does not break. */
const large = (value: number) => formatDecimal(value).replace(/(\d{2,})(\d{3})$/, '$1\u00a0$2');
/** A concentration to two figures: `0,010`. */
const molar = (value: number) =>
  formatDecimal(value, Math.max(0, 1 - Math.floor(Math.log10(value))));

/** What is printed between the question and its answers, line by line. */
const lines = (...rows: readonly string[]) => (
  <div className="mt-2 space-y-1 text-center font-semibold text-warm-800" data-given>
    {rows.map((row) => (
      <p key={row}>
        <Words text={row} />
      </p>
    ))}
  </div>
);

/** An option and what is said about it: why it is right, or what to look at. */
export type Row = readonly [text: string, why: string];
interface Pick {
  id: string;
  prompt: string;
  hint: string;
  right: Row;
  wrong: readonly Row[];
  given?: readonly string[];
}
export const pick = ({ id, prompt, hint, right, wrong, given }: Pick): AnyTask =>
  anyTask(
    choiceTask(
      {
        id,
        prompt,
        hint,
        options: [
          { id: 'right', text: right[0], why: right[1], correct: true },
          ...wrong.map(([text, why], index) => ({ id: `wrong-${index}`, text, why })),
        ],
      },
      given && lines(...given)
    )
  );

function number(p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  signed?: boolean;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
  given?: readonly string[];
}): AnyTask {
  const { raw, slips, general, given, ...item } = p;
  return anyTask(
    numberTask({ ...item, target: workedTarget({ raw, slips, general }) }, given && lines(...given))
  );
}

// ------------------------------------------------- electrons and the nucleus

/** Z less the core electrons: the first picture of virk kjarnhleðsla. */
export function effective(id: string, z: number): AnyTask {
  const { symbol } = elementAt(z);
  const core = coreOf(z)!.z;
  const valence = z - core;
  return pick({
    id,
    prompt: `Um það bil hver er virk kjarnhleðsla sem gildisrafeind í ${symbol} finnur fyrir?`,
    hint: 'Hvaða rafeindir skerma kjarnann best, þær innri eða þær á ysta hvolfi?',
    right: [
      `+${valence}`,
      `Í kjarnanum eru ${z} róteindir og ${core} kjarnarafeindir skerma þær: {${z} − ${core} = ${valence}}.`,
    ],
    wrong: [
      [`+${z}`, 'Þetta er öll hleðsla kjarnans. Hvað gera kjarnarafeindirnar?'],
      [`+${core}`, 'Þetta er fjöldi kjarnarafeinda. Hvað er eftir af hleðslu kjarnans?'],
      [
        '0',
        'Gildisrafeindir skerma lítið hver fyrir annarri. Dragðu aðeins kjarnarafeindirnar frá.',
      ],
    ],
  });
}

/** Slater's rule for a valence electron of the second or third period. */
export function slater(id: string, z: number): AnyTask {
  const { symbol } = elementAt(z);
  const core = coreOf(z)!.z;
  const same = z - core - 1;
  const [next, inner] = core === 10 ? [8, 2] : [2, 0];
  const shield = same * 0.35 + next * 0.85 + inner;
  const sum = [`${same} × 0,35`, `${next} × 0,85`, ...(inner > 0 ? [`${inner} × 1,00`] : [])].join(
    ' + '
  );
  return number({
    id,
    prompt: `Notaðu reglu Slaters. Hver er virk kjarnhleðsla sem gildisrafeind í ${symbol} finnur fyrir?`,
    label: 'Virk kjarnhleðsla',
    unit: '',
    raw: z - shield,
    slips: [
      { value: shield, text: 'Þetta er skermunin. Hve mikið er þá eftir af hleðslu kjarnans?' },
      {
        value: z - shield - 0.35,
        text: 'Rafeindin skermar ekki sjálfa sig. Hve margar aðrar eru á ysta hvolfi?',
      },
      {
        value: z - core - same * 0.35,
        text: 'Rafeindir á næsta hvolfi fyrir innan skerma 0,85 hver, ekki 1,00.',
      },
      { value: z - core, text: 'Þetta er einfalda talningin. Regla Slaters notar 0,35 og 0,85.' },
    ],
    general: 'Flokkaðu hinar rafeindirnar eftir hvolfum og leggðu saman hve mikið þær skerma.',
    hint: 'Aðrar rafeindir á ysta hvolfi skerma 0,35 hver, á næsta hvolfi fyrir innan 0,85 og þar fyrir innan 1,00.',
    why: `Skermunin er {${sum} =} {${say(shield, 2)}}. Þá er virka kjarnhleðslan {${z} − ${say(shield, 2)} =} {${say(z - shield, 2)}}.`,
  });
}

// ------------------------------------------------- cells

const METAL = (couple: Couple) => couple.split('/')[1];
const ION = (couple: Couple) =>
  cellHalves({ cathode: couple, anode: couple }).cathode.split(' + ')[0].replace(/^\d+/, '');
const table = (...couples: readonly Couple[]) =>
  couples.map((couple) => {
    const metal = METAL(couple);
    return `{${ION(couple)}/${metal}:} {E° = ${volts(E(couple))}}`;
  });
const voltage = ({ cathode, anode }: Cell) => E(cathode) - E(anode);

/** What one of the two metals is and what becomes of it. */
export function electrode(id: string, a: Couple, b: Couple, about: Couple): AnyTask {
  const cell = spontaneousCell(a, b);
  const isAnode = cell.anode === about;
  const metal = METAL(about);
  const text = (anode: boolean, lighter: boolean) =>
    `${metal} er ${anode ? 'anóða' : 'katóða'} og ${lighter ? 'léttist' : 'þyngist'}`;
  return pick({
    id,
    prompt: `Galvaníker er gert úr ${METAL(a)} og ${METAL(b)}, hvoru í lausn með sínum jónum. Hvað á við um ${metal}?`,
    hint: 'Jónin með hærra E° tekur við rafeindunum.',
    given: table(a, b),
    right: [
      text(isAnode, isAnode),
      isAnode
        ? `E° er lægra hjá ${metal}, svo að málmurinn oxast. Oxun verður við anóðu og atómin fara út í lausnina sem jónir.`
        : `E° er hærra hjá ${metal}, svo að jónirnar afoxast. Afoxun verður við katóðu og málmurinn sest á hana.`,
    ],
    wrong: [
      [text(!isAnode, !isAnode), 'Berðu E° saman aftur. Hvor jónin tekur fúslegar við rafeindum?'],
      [
        text(isAnode, !isAnode),
        'Raftroðið heitir rétt. Fara atómin út í lausnina eða setjast jónir á málminn?',
      ],
      [text(!isAnode, isAnode), 'Massinn breytist svona. Hvort er þetta þá oxun eða afoxun?'],
    ],
  });
}

export function notation(id: string, a: Couple, b: Couple): AnyTask {
  const { anode, cathode } = spontaneousCell(a, b);
  const write = (left: Couple, right: Couple) =>
    `${METAL(left)} | ${ION(left)} || ${ION(right)} | ${METAL(right)}`;
  return pick({
    id,
    prompt: `Hvernig er kerritun galvaníkers úr ${METAL(a)} og ${METAL(b)}?`,
    hint: 'Anóðan stendur vinstra megin og lausnirnar sitt hvorum megin við saltbrúna.',
    given: table(a, b),
    right: [
      write(anode, cathode),
      `${METAL(anode)} er með lægra E° og er anóða. Hún stendur vinstra megin og jónirnar næst saltbrúnni.`,
    ],
    wrong: [
      [write(cathode, anode), 'Hvort efnið oxast? Það á að standa vinstra megin.'],
      [
        `${ION(anode)} | ${METAL(anode)} || ${METAL(cathode)} | ${ION(cathode)}`,
        'Jónirnar eru í lausnunum og standa næst saltbrúnni. Hvað stendur yst?',
      ],
      [
        `${METAL(anode)} | ${ION(cathode)} || ${ION(anode)} | ${METAL(cathode)}`,
        'Hver málmur stendur í lausn með sínum eigin jónum.',
      ],
    ],
  });
}

export function cellVoltage(id: string, a: Couple, b: Couple): AnyTask {
  const cell = spontaneousCell(a, b);
  const { anode, cathode } = cell;
  const raw = voltage(cell);
  const low = E(anode);
  return number({
    id,
    prompt: `Hver er staðalspenna galvaníkers úr ${METAL(a)} og ${METAL(b)}?`,
    label: 'Spenna',
    unit: 'V',
    raw,
    slips: [
      {
        value: Math.abs(E(cathode) + low),
        text: 'Hér voru tölurnar lagðar saman. Dragðu E° anóðunnar frá E° katóðunnar.',
      },
      {
        value: 3 * E(cathode) - low,
        text: 'E° breytist ekki þótt hálfhvarf sé margfaldað.',
      },
      {
        value: 2 * E(cathode) - low,
        text: 'E° breytist ekki þótt hálfhvarf sé margfaldað.',
      },
    ],
    general: 'Finndu fyrst hvort efnið er katóða og dragðu svo E° anóðunnar frá.',
    hint: 'Spennan er E° katóðu að frádregnu E° anóðu. Gættu að formerkjunum.',
    why: `${METAL(cathode)} er katóða, því að E° er hærra: {${volts(E(cathode))} − (${volts(low)})} {= ${say(raw, 2)} V}.`,
    given: table(a, b),
  });
}

/** ΔG° from E° and the electrons, which the two half-reactions tell. */
export function freeEnergy(id: string, a: Couple, b: Couple): AnyTask {
  const cell = spontaneousCell(a, b);
  const halves = cellHalves(cell);
  const n = electronsTransferred(cell);
  const standard = voltage(cell);
  const raw = (-n * FARADAY * standard) / 1000;
  return number({
    id,
    prompt: `Staðalspenna kersins er ${say(standard, 2)} V. Reiknaðu ΔG° fyrir heildarhvarfið með lægstu heilu stuðlum.`,
    label: 'ΔG°',
    unit: 'kJ',
    signed: true,
    raw,
    slips: [
      { value: -raw, text: 'Talan er rétt en formerkið ekki. Er hvarfið sjálfgengt?' },
      { value: raw * 1000, text: 'Þetta er svarið í J. Spurt er um kJ.' },
      { value: raw / n, text: 'Hve margar rafeindir færast í heildarhvarfinu?' },
    ],
    general: 'Notaðu ΔG° = −nFE°. Hve margar rafeindir færast á milli?',
    hint: 'n er fjöldi rafeinda sem styttast út þegar hálfhvörfin eru lögð saman.',
    why: `n = ${n}: {ΔG° = −${n} × ${large(FARADAY)} × ${say(standard, 2)}} {= ${three(raw)} kJ}.`,
    given: [`{${halves.anode}}`, `{${halves.cathode}}`, '{F = 96 485 C/mól}'],
  });
}

/** One of the two solutions thinned, and the voltage that follows. */
export function diluted(
  id: string,
  a: Couple,
  b: Couple,
  at: { anode: number; cathode: number }
): AnyTask {
  const cell = spontaneousCell(a, b);
  const n = electronsTransferred(cell);
  const powers = [cell.anode, cell.cathode].map((couple) => {
    const own = Number(/^(\d*)\+/.exec(couple.replace(/^[A-Z][a-z]?/, ''))?.[1] || 1);
    return n / own;
  });
  const q = at.anode ** powers[0] / at.cathode ** powers[1];
  const plain = at.anode / at.cathode;
  const standard = voltage(cell);
  const raw = nernst(standard, n, q);
  const conc = (couple: Couple, value: number) => `{[${ION(couple)}] = ${molar(value)} M}`;
  return number({
    id,
    prompt: `Staðalspenna kers úr ${METAL(a)} og ${METAL(b)} er ${say(standard, 2)} V. Hver er spennan við þennan styrk?`,
    label: 'Spenna',
    unit: 'V',
    raw,
    slips: [
      {
        value: nernst(standard, n, 1 / q),
        text: 'Hér hefur Q snúist við. Hvor jónin myndast í hvarfinu?',
      },
      { value: nernst(standard, 1, q), text: 'Deildu með fjölda rafeinda sem færast.' },
      {
        value: nernst(standard, n, plain),
        text: 'Styrkur hverrar jónar er í veldi sem er stuðull hennar í jöfnunni.',
      },
      {
        value: standard - (NERNST_SLOPE / n) * Math.log(q),
        text: 'Í þessari gerð jöfnunnar er log með grunntölu 10, ekki ln.',
      },
    ],
    general: 'Finndu Q úr heildarhvarfinu og settu það svo í Nernst-jöfnuna.',
    hint: 'Í Q er jónin sem myndast við anóðuna fyrir ofan strik og jónin sem afoxast fyrir neðan.',
    why: `{n = ${n}} og {Q = ${large(Number(q.toPrecision(3)))}}. {E = ${say(standard, 2)} − (0,0592/${n}) · log Q} {= ${say(raw, 2)} V}.`,
    given: [
      conc(cell.anode, at.anode),
      conc(cell.cathode, at.cathode),
      '{Hitinn er 25 °C}',
      '{E = E° − (0,0592 V/n) · log Q}',
    ],
  });
}

/** The mass a current lays down. */
export function plated(p: {
  id: string;
  metal: string;
  /** In the dative: `kopar`. */
  of: string;
  ion: string;
  charge: number;
  amps: number;
  minutes: number;
}): AnyTask {
  const { id, metal, of, ion, charge, amps, minutes } = p;
  const M = tableMolarMass(metal);
  const coulombs = amps * minutes * 60;
  const electrons = coulombs / FARADAY;
  const raw = (electrons / charge) * M;
  return number({
    id,
    prompt: `${say(amps, 2)} A straumur fer í ${minutes} mínútur um lausn með ${ion}. Hve mörg grömm af ${of} setjast á katóðuna?`,
    label: 'Massi',
    unit: 'g',
    raw,
    slips: [
      { value: raw / 60, text: 'Amper er kúlomb á sekúndu. Breyttu mínútunum fyrst.' },
      {
        value: raw * charge,
        text: `Hve margar rafeindir þarf hver ${ion} til að verða að málmi?`,
      },
      {
        value: raw * charge * charge,
        text: 'Hér var margfaldað með hleðslu jónarinnar. Þarf fleiri eða færri mól af málmi en af rafeindum?',
      },
    ],
    general: 'Farðu í skrefum: kúlomb, mól rafeinda, mól af málmi og loks grömm.',
    hint: 'Hleðslan er straumur sinnum tími í sekúndum. Deildu svo með F.',
    why: `{${say(amps, 2)} A × ${minutes * 60} s = ${large(coulombs)} C}, sem eru {${three(electrons)} mól} af rafeindum. ${charge === 1 ? 'Hver jón tekur við einni' : `Hver jón tekur við ${charge}`}, svo að massinn er {${three(raw)} g}.`,
    given: [`{M(${metal}) = ${say(M, 2)} g/mól}`, '{F = 96 485 C/mól}'],
  });
}

// ------------------------------------------------- nuclei

type Decay = 'alfa' | 'beta' | 'jaeind';
const SENT: Record<Decay, string> = { alfa: 'alfaeind', beta: 'betaeind', jaeind: 'jáeind' };

/** What is left after one decay. The wrong ones have one of the two numbers wrong. */
export function leftAfter(id: string, from: string, decay: Decay): AnyTask {
  const start = nuclide(from);
  const right = after(start, decay);
  const { a, charge, symbol } = PARTICLES[decay];
  const others =
    decay === 'alfa'
      ? [
          { z: start.z + 2, a: start.a - 4 },
          { z: start.z - 4, a: start.a - 2 },
          { z: start.z - 2, a: start.a },
        ]
      : [
          { z: start.z - CHANGE[decay].z, a: start.a },
          { z: right.z, a: start.a - 1 },
          { z: start.z, a: start.a - 1 },
        ];
  return pick({
    id,
    prompt: `${longName(from)[0].toUpperCase()}${longName(from).slice(1)} sendir frá sér ${SENT[decay]}. Hvaða kjarni verður eftir?`,
    hint: 'Summa massatalna og summa sætistalna á að vera eins báðum megin við örina.',
    given: [`{${written(from)} → ? + ${symbol}}`],
    right: [
      written(right),
      `{${decayEquation(from, decay)}}. Massatölurnar eru {${right.a} + ${a}} og sætistölurnar {${right.z} ${charge < 0 ? '−' : '+'} ${Math.abs(charge)}}.`,
    ],
    wrong: others.map((one) => [
      written(one),
      `Leggðu saman hægra megin. Fást ${start.a} í massatölu og ${start.z} í sætistölu?`,
    ]),
  });
}

/** How a nucleus off the belt is likely to change. */
export function likelyDecay(id: string, from: string, decay: Decay): AnyTask {
  const { z } = nuclide(from);
  const n = neutrons(from);
  const WHY: Record<Decay, string> = {
    alfa: 'Kjarninn er þyngri en allir stöðugir kjarnar, sem enda við Z = 83. Hann léttist mest með því að senda frá sér alfaeind.',
    beta: 'Hlutfallið er of hátt fyrir svona léttan kjarna. Í betasundrun verður nifteind að róteind og hlutfallið lækkar.',
    jaeind:
      'Nifteindirnar eru of fáar. Þegar jáeind fer verður róteind að nifteind og hlutfallið hækkar.',
  };
  const SLIP: Record<Decay, string> = {
    alfa: 'Alfasundrun er algeng í mjög þungum kjörnum. Er þessi þannig?',
    beta: 'Í betasundrun verður nifteind að róteind. Þarf kjarninn færri nifteindir?',
    jaeind: 'Þegar jáeind fer verður róteind að nifteind. Þarf kjarninn fleiri nifteindir?',
  };
  const decays: readonly Decay[] = ['alfa', 'beta', 'jaeind'];
  const name = (one: Decay) => `Hann sendir frá sér ${SENT[one]}`;
  return pick({
    id,
    prompt: `Kjarni ${written(from)} er ekki stöðugur. Hvað gerist líklega?`,
    hint: 'Skoðaðu fyrst sætistöluna og svo hlutfall nifteinda og róteinda. Í léttum stöðugum kjörnum er það nálægt 1.',
    given: [`{${n} nifteindir} og {${z} róteindir}`],
    right: [name(decay), `Hlutfallið er {${n}/${z} = ${say(n / z, 2)}}. ${WHY[decay]}`],
    wrong: [
      ...decays.filter((one) => one !== decay).map((one): Row => [name(one), SLIP[one]]),
      [
        'Hann sendir aðeins frá sér gammageisla',
        'Gammageisli ber burt orku en breytir hvorki Z né A. Lagast hlutfallið við það?',
      ],
    ],
  });
}

const COUNT = ['engin', 'ein', 'tvær', 'þrjár', 'fjórar', 'fimm', 'sex', 'sjö', 'átta'];
/** How many alpha and beta decays lead down a series. */
export function seriesSteps(id: string, from: string, to: string): AnyTask {
  const { alfa, beta } = stepsBetween(from, to)!;
  const [start, end] = [nuclide(from), nuclide(to)];
  const text = (a: number, b: number) => `${COUNT[a]} alfa og ${COUNT[b]} beta`;
  const capital = (words: string) => words[0].toUpperCase() + words.slice(1);
  const lost = start.a - end.a;
  return pick({
    id,
    prompt: `Geislasundrunarröð liggur frá ${written(from)} til ${written(to)}. Hve margar sundranir eru í henni?`,
    hint: 'Aðeins alfasundrun breytir massatölunni. Byrjaðu á henni og skoðaðu svo sætistöluna.',
    right: [
      capital(text(alfa, beta)),
      `Massatalan lækkar um ${lost}, svo að alfasundranir eru {${lost}/4 = ${alfa}}. Þær lækka Z um ${2 * alfa}, í ${start.z - 2 * alfa}. Til að enda í ${end.z} þarf ${beta} betasundranir.`,
    ],
    wrong: [
      [
        capital(text(beta, alfa)),
        'Um hve mikið lækkar massatalan í hverri alfasundrun? Passar fjöldinn?',
      ],
      [
        capital(text(alfa, 0)),
        'Massatalan passar. Hver verður sætistalan eftir allar alfasundranirnar?',
      ],
      [
        capital(text(alfa, beta + 2)),
        'Massatalan passar. Hækkar betasundrun sætistöluna um 1 eða 2?',
      ],
    ],
  });
}

/** What is left after a time that is not a whole number of half-lives. */
export function amountLeft(p: {
  id: string;
  /** Nominative and genitive: `kóbalt-60`, `kóbalts-60`. */
  name: string;
  of: string;
  half: number;
  time: number;
  unit: string;
  grams: number;
}): AnyTask {
  const { id, name, of, half, time, unit, grams } = p;
  const k = 0.693 / half;
  const raw = grams * Math.exp(-k * time);
  return number({
    id,
    prompt: `Helmingunartími ${of} er ${formatDecimal(half)} ${unit}. Hve mikið er eftir af ${formatDecimal(grams)} mg eftir ${formatDecimal(time)} ${unit}?`,
    label: `Eftir af ${name}`,
    unit: 'mg',
    raw,
    slips: [
      { value: grams - raw, text: 'Þetta er það sem hefur sundrast. Hvað er þá eftir?' },
      {
        value: grams * Math.exp(-time / half),
        text: 'k er ekki 1 deilt með helmingunartímanum. Hvaða tala er fyrir ofan strik?',
      },
      {
        value: grams * 10 ** (-k * time),
        text: 'Hér var notað 10 í veldi. Í jöfnunni er ln, svo að nota þarf e.',
      },
      {
        value: grams * (1 - time / (2 * half)),
        text: 'Magnið lækkar ekki jafnmikið á hverju ári.',
      },
    ],
    general: 'Finndu fyrst k úr helmingunartímanum og settu það svo í jöfnuna með ln.',
    hint: 'k = 0,693 deilt með helmingunartímanum.',
    why: `{k = 0,693/${formatDecimal(half)} = ${three(k)}} á hverja tímaeiningu. {ln(N/N₀) = −${three(k)} × ${formatDecimal(time)}} {= −${say(k * time, 3)}} og magnið er {${three(raw)} mg}.`,
    given: ['{k = 0,693 / t½}', '{ln(N/N₀) = −kt}'],
  });
}

const CARBON = 5730;
export function carbonAge(id: string, found: string, percent: number): AnyTask {
  const k = 0.693 / CARBON;
  const raw = -Math.log(percent / 100) / k;
  return number({
    id,
    prompt: `Virkni kolefnis-14 ${found} er ${percent} % af því sem hún er í lifandi efni. Hver er aldurinn?`,
    label: 'Aldur',
    unit: 'ár',
    raw,
    slips: [
      {
        value: -Math.log(1 - percent / 100) / k,
        text: `${percent} % eru eftir. Hér var reiknað með því sem hefur sundrast.`,
      },
      { value: -Math.log10(percent / 100) / k, text: 'Jafnan notar náttúrlegan logra, ln.' },
      {
        value: -Math.log(percent / 100) * CARBON,
        text: 'k er ekki 1 deilt með helmingunartímanum. Hvaða tala er fyrir ofan strik?',
      },
    ],
    general: 'Finndu k úr helmingunartímanum og einangraðu t í jöfnunni með ln.',
    hint: `N/N₀ er hlutfallið sem eftir er, hér ${say(percent / 100, 2)}.`,
    why: `{k = 0,693/5730 ár} {= 1,21 × 10⁻⁴ ár⁻¹} og {t = −ln(${say(percent / 100, 2)})/k}. Aldurinn er um {${Number(raw.toPrecision(3))} ár}.`,
    given: ['{t½ = 5730 ár}', '{ln(N/N₀) = −kt}'],
  });
}

/** 10⁻¹² J for each amu: 1,66054·10⁻²⁷ kg times c². */
const PER_AMU = 1.66054e-27 * 2.99792458e8 ** 2 * 1e12;
/** Atoms weighed, so that the electrons go out: ¹H and the neutron, as the game's own table. */
const H = 1.007825;
const N = 1.008665;
export function bindingPerNucleon(id: string, of: string, mass: number): AnyTask {
  const { z, a } = nuclide(of);
  const lost = Number((z * H + (a - z) * N - mass).toFixed(4));
  const whole = lost * PER_AMU;
  const raw = whole / a;
  return number({
    id,
    prompt: `Massarýrð kjarnans ${written(of)} er ${say(lost, 4)} amu. Hver er bindiorkan á hverja kjarnaeind?`,
    label: 'Bindiorka á kjarnaeind',
    unit: '× 10⁻¹² J',
    raw,
    slips: [
      {
        value: whole,
        text: 'Þetta er bindiorka alls kjarnans. Hve margar kjarnaeindir eru í honum?',
      },
      { value: whole / z, text: `Hér var deilt með ${z}. Eru nifteindirnar líka kjarnaeindir?` },
      { value: whole / (a - z), text: 'Kjarnaeindir eru bæði róteindir og nifteindir.' },
    ],
    general: 'Breyttu massarýrðinni í orku og deildu svo með fjölda kjarnaeinda.',
    hint: 'Hvaða tala í tákni kjarnans segir hve margar kjarnaeindirnar eru?',
    why: `{${say(lost, 4)} × 149,2 = ${three(whole)}}, svo að bindiorka kjarnans er {${three(whole)} × 10⁻¹² J}. Kjarnaeindirnar eru ${a} og á hverja þeirra koma {${three(raw)} × 10⁻¹² J}.`,
    given: ['{1 amu jafngildir 149,2 × 10⁻¹² J}'],
  });
}
