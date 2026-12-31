/**
 * Makes the review's items. An item is written as a formula, an equation and what is given; the
 * answer, the slips and the working are worked out here, so none can disagree with another.
 * The items are the game's own: the class's tests set the kinds of task, never a question.
 */
import {
  anyTask,
  blanksTask,
  choiceTask,
  commonFactor,
  equationText,
  numberTask,
  threeFigures,
  workedTarget,
  type AnyTask,
} from '@shared/components/Sections';
import { formatDecimal, parseFormula } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

export const AVOGADRO = 6.022e23;
const AVOGADRO_TEXT = '6,022 × 10²³';

export const three = (value: number): string => threeFigures(value).text;
const M = (formula: string): string => formatDecimal(tableMolarMass(formula), 2);
/** The molar masses an item is worked with. How to add one up is asked for elsewhere. */
const masses = (...formulas: string[]) => (
  <p className="mt-1 text-sm text-warm-600" data-given>
    Mólmassi: {formulas.map((formula) => `${formula} ${M(formula)} g/mól`).join(', ')}
  </p>
);
const equationLine = (equation: string) => (
  <p className="mt-2 text-center font-semibold text-warm-800" data-given>
    {equation}
  </p>
);

function number(p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
  given?: React.ReactNode;
}): AnyTask {
  const { raw, slips, general, given, ...item } = p;
  return anyTask(numberTask({ ...item, target: workedTarget({ raw, slips, general }) }, given));
}

// ------------------------------------------------------------------ formulas

/** Oxygen that burns with one of the fuel, in half molecules so that it is whole. */
export function burning(fuel: string): number[] {
  const count = (symbol: string) =>
    parseFormula(fuel).find((atom) => atom.symbol === symbol)?.count ?? 0;
  const [c, h, o] = [count('C'), count('H'), count('O')];
  // fuel + (c + h/4 − o/2) O₂ → c CO₂ + h/2 H₂O, all times four
  const all = [4, 4 * c + h - 2 * o, 4 * c, 2 * h];
  return all.map((n) => n / commonFactor(all));
}

/** The equation of a complete combustion, told in words. */
export function combustion(id: string, name: string, fuel: string): AnyTask {
  const [f, o, c, w] = burning(fuel);
  const text = (left: string[], right: string[], n: number[]) => equationText(left, right, n);
  return anyTask(
    choiceTask({
      id,
      prompt: `${name}, ${fuel}, brennur að fullu í súrefni. Hver er stillta jafnan?`,
      hint: 'Við fullan bruna fer allt kolefnið í eitt efni og allt vetnið í annað. Teldu svo súrefnið síðast.',
      options: [
        {
          id: 'right',
          text: text([fuel, 'O₂'], ['CO₂', 'H₂O'], [f, o, c, w]),
          correct: true,
          why: `Við fullan bruna myndast CO₂ og H₂O. Súrefnisatómin eru jafnmörg báðum megin.`,
        },
        {
          id: 'oxygen',
          text: text([fuel, 'O₂'], ['CO₂', 'H₂O'], [f, o + 1, c, w]),
          why: 'Myndefnin eru rétt. Teldu O báðum megin.',
        },
        {
          id: 'monoxide',
          text: text([fuel, 'O₂'], ['CO', 'H₂O'], [2 * f, 2 * o - c, 2 * c, 2 * w]),
          why: 'CO myndast þegar súrefnið er of lítið. Hér er bruninn fullur.',
        },
        {
          id: 'hydrogen',
          text: text([fuel, 'O₂'], ['CO₂', 'H₂'], [2 * f, 2 * o - w, 2 * c, 2 * w]),
          why: 'Vetnið brennur líka. H₂ er ekki myndefni við bruna.',
        },
      ],
    })
  );
}

/** What share of a compound's mass one element is. */
export function massPercent(id: string, formula: string, symbol: string, of: string): AnyTask {
  const atoms = parseFormula(formula);
  const { count } = atoms.find((atom) => atom.symbol === symbol)!;
  const mass = tableMolarMass(symbol);
  const whole = tableMolarMass(formula);
  const all = atoms.reduce((sum, atom) => sum + atom.count, 0);
  const raw = ((count * mass) / whole) * 100;
  return number({
    id,
    prompt: `Hver er massaprósenta ${of} í ${formula}?`,
    label: `Massaprósenta ${of}`,
    unit: '%',
    raw,
    hint: `Hve mörg grömm eru af ${symbol} í einu móli af ${formula}, og hve mörg grömm er mólið allt?`,
    slips: [
      {
        value: (count / all) * 100,
        text: 'Þetta er hlutfall atómanna. Atómin eru misþung, svo notaðu massa þeirra.',
      },
      ...(count > 1
        ? [
            {
              value: (mass / whole) * 100,
              text: `Hér er bara eitt ${symbol} talið. Gáðu að fjöldanum í formúlunni.`,
            },
          ]
        : []),
      {
        value: ((count * mass) / (whole - count * mass)) * 100,
        text: `Þú deildir með massa hinna frumefnanna. Deildu með massa alls efnisins.`,
      },
    ],
    general: `Deildu massa ${symbol} í einu móli með mólmassa ${formula}.`,
    why: `${formula} er ${M(formula)} g/mól. ${count > 1 ? `${count} · ` : ''}${M(symbol)} / ${M(formula)} · 100 % = ${three(raw)} %.`,
  });
}

/** An empirical formula from the shares of the mass. */
export function empirical(id: string, formula: string): AnyTask {
  const atoms = parseFormula(formula);
  const whole = tableMolarMass(formula);
  const shares = atoms.map(({ symbol, count }) => {
    const share = ((count * tableMolarMass(symbol)) / whole) * 100;
    return { symbol, count, text: formatDecimal(share, 1), share };
  });
  const least = Math.min(...atoms.map(({ count }) => count));
  const listed = shares.map(({ symbol, text }) => `${text} % ${symbol}`);
  return anyTask(
    blanksTask({
      id,
      prompt: `Efni er ${listed.slice(0, -1).join(', ')} og ${listed.at(-1)} eftir massa. Hver er reynsluformúla þess?`,
      line: atoms.flatMap(({ symbol, count }) => [
        symbol,
        { name: `Fjöldi ${symbol}`, answer: count },
      ]),
      hint: 'Hugsaðu þér 100 g af efninu. Breyttu grömmum hvers frumefnis í mól.',
      slip: (written) => {
        const times = written[0] / atoms[0].count;
        if (written.every((n, i) => n === times * atoms[i].count))
          return 'Hlutfallið er rétt en tölurnar eru ekki þær lægstu.';
        return 'Breyttu hverri prósentutölu í mól, deildu með lægstu tölunni og margfaldaðu þar til allar eru heilar.';
      },
      answer: formula,
      why: `Í 100 g eru ${shares
        .map(({ symbol, share }) => `${three(share / tableMolarMass(symbol))} mól ${symbol}`)
        .join(', ')}. Deilt með lægstu tölunni: ${atoms
        .map(({ count }) => formatDecimal(count / least, Number.isInteger(count / least) ? 0 : 2))
        .join(' : ')}. Það er ${formula}.`,
    })
  );
}

/** The formula of the molecule from the empirical one and the molar mass. */
export function molecular(id: string, unit: string, times: number, written: string): AnyTask {
  const atoms = parseFormula(unit);
  const mass = times * tableMolarMass(unit);
  return anyTask(
    blanksTask({
      id,
      prompt: `Reynsluformúla efnis er ${unit} og mólmassinn er ${formatDecimal(mass, 0)} g/mól. Hver er sameindaformúlan?`,
      line: atoms.flatMap(({ symbol, count }) => [
        symbol,
        { name: `Fjöldi ${symbol}`, answer: count * times },
      ]),
      hint: 'Reiknaðu mólmassa reynsluformúlunnar. Hve oft kemst hann í mólmassa efnisins?',
      slip: (numbers) => {
        if (numbers.every((n, i) => n === atoms[i].count))
          return 'Þetta er reynsluformúlan. Berðu mólmassa hennar saman við mólmassa efnisins.';
        const factor = numbers[0] / atoms[0].count;
        if (numbers.every((n, i) => n === factor * atoms[i].count))
          return 'Hlutföllin eru rétt. Reiknaðu mólmassa formúlunnar og berðu hann saman við mólmassa efnisins.';
        return 'Margfaldaðu allar tölur reynsluformúlunnar með sömu tölu.';
      },
      answer: written,
      why: `${unit} er ${M(unit)} g/mól. ${formatDecimal(mass, 0)} / ${M(unit)} ≈ ${times}, svo allar tölurnar eru margfaldaðar með ${times}: ${written}.`,
    })
  );
}

// --------------------------------------------------------------------- moles

export function molesToGrams(id: string, moles: number, formula: string): AnyTask {
  const mass = tableMolarMass(formula);
  const raw = moles * mass;
  const n = three(moles);
  return number({
    id,
    prompt: `Hve mörg grömm eru {${n} mól} af ${formula}?`,
    label: 'Massi',
    unit: 'g',
    raw,
    given: masses(formula),
    hint: 'Mólmassinn segir hve mörg grömm eru í einu móli.',
    slips: [
      { value: moles / mass, text: 'Þú deildir. Hvert mól er mörg grömm, svo talan á að stækka.' },
      { value: mass / moles, text: 'Þú deildir með mólunum. Er massinn meiri en í einu móli?' },
    ],
    general: 'Finndu fyrst hvað eitt mól er mörg grömm og svo hve mörg grömm mólin eru.',
    why: `{${n} mól · ${M(formula)} g/mól} = {${three(raw)} g}.`,
  });
}

/** `tenth` is the number of molecules in units of 10²². */
export function moleculesToGrams(id: string, tenth: number, formula: string): AnyTask {
  const mass = tableMolarMass(formula);
  const moles = (tenth * 1e22) / AVOGADRO;
  const count =
    tenth >= 10 ? `${formatDecimal(tenth / 10, 2)} × 10²³` : `${formatDecimal(tenth, 2)} × 10²²`;
  const raw = moles * mass;
  return number({
    id,
    prompt: `Hve mörg grömm eru {${count}} sameindir af ${formula}?`,
    label: 'Massi',
    unit: 'g',
    raw,
    given: masses(formula),
    hint: `Farðu fyrst úr sameindum í mól. Í einu móli eru {${AVOGADRO_TEXT}} sameindir.`,
    slips: [
      { value: moles, text: 'Þetta er fjöldi móla. Eitt skref er eftir: úr mólum í grömm.' },
      { value: mass / moles, text: 'Mólin eru rétt fundin, en þú deildir með þeim.' },
    ],
    general: 'Skrefin eru tvö: úr sameindum í mól og úr mólum í grömm.',
    why: `{${count}} / {${AVOGADRO_TEXT}} = {${three(moles)} mól}. {${three(moles)} mól · ${M(formula)} g/mól} = {${three(raw)} g}.`,
  });
}

/** Four samples: which holds the most atoms? */
export function mostAtoms(
  id: string,
  samples: readonly { amount: number; unit: 'g' | 'mól'; formula: string }[]
): AnyTask {
  const worked = samples.map(({ amount, unit, formula }) => {
    const moles = unit === 'mól' ? amount : amount / tableMolarMass(formula);
    const per = parseFormula(formula).reduce((sum, { count }) => sum + count, 0);
    return {
      formula,
      text: `${formatDecimal(amount, 1)} ${unit} af ${formula}`,
      atoms: moles * per,
    };
  });
  const most = Math.max(...worked.map(({ atoms }) => atoms));
  const table = worked.map(({ formula, atoms }) => `${formula} ${three(atoms)}`).join(', ');
  return anyTask(
    choiceTask(
      {
        id,
        prompt: 'Í hvaða sýni eru flest atóm?',
        hint: 'Finndu mól af hverju efni og margfaldaðu með fjölda atóma í einni formúlu.',
        options: worked.map(({ formula, text, atoms }) => ({
          id: formula,
          text,
          correct: atoms === most,
          why:
            atoms === most
              ? `Mól af atómum: ${table}.`
              : 'Annað sýni er með fleiri atóm. Reiknaðu mól af atómum í hverju þeirra.',
        })),
      },
      masses(...samples.filter(({ unit }) => unit === 'g').map(({ formula }) => formula))
    )
  );
}

// ------------------------------------------------------------------ reactions

/** A formula and its coefficient. */
export type Term = readonly [formula: string, coefficient: number];
const write = (left: readonly Term[], right: readonly Term[]) =>
  equationText(
    left.map(([formula]) => formula),
    right.map(([formula]) => formula),
    [...left, ...right].map(([, n]) => n)
  );

export interface Reaction {
  left: readonly Term[];
  right: readonly Term[];
}

export function gramsToGrams(
  id: string,
  { left, right }: Reaction,
  grams: number,
  [from, a]: Term,
  [to, b]: Term
): AnyTask {
  const [m, n] = [tableMolarMass(from), tableMolarMass(to)];
  const moles = grams / m;
  const raw = ((moles * b) / a) * n;
  const g = formatDecimal(grams, 1);
  return number({
    id,
    prompt: `Hve mörg grömm af ${to} myndast úr {${g} g} af ${from}?`,
    label: `Massi ${to}`,
    unit: 'g',
    raw,
    given: (
      <>
        {equationLine(write(left, right))}
        {masses(from, to)}
      </>
    ),
    hint: 'Stuðlarnir segja til um mól, ekki grömm. Leiðin er grömm, mól, mól, grömm.',
    slips: [
      { value: (grams * b) / a, text: 'Stuðlarnir eiga við mól. Breyttu grömmunum fyrst í mól.' },
      {
        value: moles * n,
        text: `Hér vantar hlutfall stuðlanna. Hve mörg mól af ${to} koma úr ${a} mól af ${from}?`,
      },
      { value: ((moles * a) / b) * n, text: 'Hlutfall stuðlanna snýr öfugt.' },
      { value: (moles * b) / a, text: `Þetta eru mólin af ${to}. Eitt skref er eftir.` },
    ],
    general: `Finndu mól af ${from}, svo mól af ${to} með stuðlunum og að lokum grömmin.`,
    why: `{${g} g / ${M(from)} g/mól} = {${three(moles)} mól} ${from}. Það gefur {${three((moles * b) / a)} mól} ${to}, sem eru {${three(raw)} g}.`,
  });
}

interface Mixed extends Reaction {
  /** Moles of each reactant at the start. */
  start: readonly [number, number];
}
/** Which reactant runs out, and how far the reaction goes. */
export function runsOut({ left, start }: Mixed) {
  const goes = left.map(([, n], i) => start[i] / n);
  const limiting = goes[0] < goes[1] ? 0 : 1;
  const excess = 1 - limiting;
  return {
    limiting,
    excess,
    extent: goes[limiting],
    left: start[excess] - goes[limiting] * left[excess][1],
  };
}
const startText = ({ left, start }: Mixed) =>
  `{${formatDecimal(start[0], 1)} mól} af ${left[0][0]} og {${formatDecimal(start[1], 1)} mól} af ${left[1][0]}`;

/** Moles of product when both reactants are given. */
export function mostProduct(id: string, mixed: Mixed, [product, n]: Term): AnyTask {
  const { left, right, start } = mixed;
  const { limiting, excess, extent } = runsOut(mixed);
  const raw = extent * n;
  const [short, a] = left[limiting];
  return number({
    id,
    prompt: `Í byrjun eru ${startText(mixed)}. Hve mörg mól af ${product} geta myndast?`,
    label: `Mól af ${product}`,
    unit: 'mól',
    raw,
    given: equationLine(write(left, right)),
    hint: 'Finndu fyrst hvort hvarfefnið klárast.',
    slips: [
      {
        value: (start[excess] / left[excess][1]) * n,
        text: `Er nóg af hinu hvarfefninu til að allt ${left[excess][0]} hvarfist?`,
      },
      { value: start[limiting], text: 'Gáðu að stuðlunum: þeir segja hve mörg mól myndast.' },
      {
        value: start[0] + start[1],
        text: 'Mólin leggjast ekki saman. Notaðu stuðlana í jöfnunni.',
      },
      { value: (start[limiting] * a) / n, text: 'Hlutfall stuðlanna snýr öfugt.' },
    ],
    general: 'Reiknaðu hve mikið kæmi úr hvoru hvarfefni um sig. Hvor talan ræður?',
    why: `${short} klárast fyrst. {${formatDecimal(start[limiting], 1)} mól · ${n}/${a}} = {${three(raw)} mól} ${product}.`,
  });
}

/** Moles of the other reactant when one has run out. */
export function leftOver(id: string, mixed: Mixed): AnyTask {
  const { left, right, start } = mixed;
  const { limiting, excess, extent, left: raw } = runsOut(mixed);
  const [over, n] = left[excess];
  const used = extent * n;
  return number({
    id,
    prompt: `Í byrjun eru ${startText(mixed)}. Annað hvarfefnið klárast. Hve mörg mól verða eftir af hinu?`,
    label: 'Mól sem verða eftir',
    unit: 'mól',
    raw,
    given: equationLine(write(left, right)),
    hint: 'Finndu hvort klárast og hve mikið af hinu þarf á móti því.',
    slips: [
      { value: used, text: 'Þetta er það sem eyðist. Hve mikið er þá eftir?' },
      {
        value: Math.abs(start[0] - start[1]),
        text: 'Efnin eyðast ekki jafnhratt. Gáðu að stuðlunum.',
      },
      { value: start[excess], text: 'Þetta er það sem var í byrjun. Hluti af því eyðist.' },
    ],
    general: 'Dragðu það sem eyðist frá því sem var í byrjun.',
    why: `${left[limiting][0]} klárast. Á móti því eyðast {${three(used)} mól} ${over}, svo eftir eru {${formatDecimal(start[excess], 1)} − ${three(used)} = ${three(raw)} mól}.`,
  });
}

export function percentYield(
  id: string,
  { left, right }: Reaction,
  grams: number,
  got: number,
  [from, a]: Term,
  [to, b]: Term
): AnyTask {
  const theory = ((grams / tableMolarMass(from)) * b * tableMolarMass(to)) / a;
  const raw = (got / theory) * 100;
  const [g, y] = [formatDecimal(grams, 1), formatDecimal(got, 1)];
  // As many decimals as it takes for the printed division to give the printed answer.
  const decimals = [1, 2, 3].find(
    (d) => three((got / Number(theory.toFixed(d))) * 100) === three(raw)
  );
  const shown = formatDecimal(theory, decimals ?? 3);
  return number({
    id,
    prompt: `{${g} g} af ${from} hvarfast og {${y} g} af ${to} fást. Hverjar eru prósentuheimturnar?`,
    label: 'Prósentuheimtur',
    unit: '%',
    raw,
    given: (
      <>
        {equationLine(write(left, right))}
        {masses(from, to)}
      </>
    ),
    hint: `Hve mörg grömm af ${to} gætu myndast í mesta lagi?`,
    slips: [
      {
        value: (got / grams) * 100,
        text: `Berðu ekki saman við massa ${from} heldur mesta massa ${to} sem gæti myndast.`,
      },
      {
        value: (grams / got) * 100,
        text: `Berðu ekki saman við massa ${from} heldur mesta massa ${to} sem gæti myndast.`,
      },
      {
        value: (theory / got) * 100,
        text: 'Brotið snýr öfugt. Heimturnar geta ekki verið meiri en 100 %.',
      },
      {
        value: theory,
        text: 'Þetta eru fræðilegu heimturnar í grömmum. Berðu raunheimturnar saman við þær.',
      },
    ],
    general: 'Reiknaðu fyrst fræðilegu heimturnar í grömmum og deildu svo raunheimtunum með þeim.',
    why: `Fræðilegar heimtur eru {${shown} g}. {${y} g / ${shown} g · 100 %} = {${three(raw)} %}.`,
  });
}

// ------------------------------------------------------------------ solutions

/** Two solutions poured together: what falls out, if anything? */
export function precipitate(p: {
  id: string;
  salts: readonly [string, string];
  /** The two new pairings, and which of them falls out. */
  products: readonly [string, string];
  falls: string | null;
  why: string;
}): AnyTask {
  const { id, salts, products, falls, why } = p;
  const NONE = 'Ekkert fellur út';
  return anyTask(
    choiceTask({
      id,
      prompt: `Lausnum af ${salts[0]} og ${salts[1]} er blandað saman. Hvað fellur út?`,
      hint: 'Jónirnar skipta um félaga. Hvort nýja efnið er torleyst samkvæmt leysnireglunum?',
      options: [
        ...products.map((formula) => ({
          id: formula,
          text: formula,
          correct: formula === falls,
          why:
            formula === falls ? why : `${formula} er auðleyst, svo jónirnar haldast í lausninni.`,
        })),
        {
          id: salts[0],
          text: salts[0],
          why: `${salts[0]} var uppleyst í byrjun. Hvaða ný efni geta myndast?`,
        },
        {
          id: 'none',
          text: NONE,
          correct: falls === null,
          why: falls === null ? why : 'Annað nýju efnanna er torleyst. Flettu því upp í reglunum.',
        },
      ],
    })
  );
}

/** The net ionic equation of a precipitation of an M²⁺ and an X⁻ or X²⁻. */
export function netIonic(p: {
  id: string;
  salts: readonly [string, string];
  cation: string;
  anion: string;
  /** How many of the anion go with one cation. */
  anions: 1 | 2;
  solid: string;
  /** The ions that take no part, as they stand in the balanced equation. */
  spectators: string;
  /** The equation with whole formulas. */
  whole: string;
}): AnyTask {
  const { id, salts, cation, anion, anions, solid, spectators, whole } = p;
  const n = anions === 1 ? '' : anions;
  return anyTask(
    choiceTask({
      id,
      prompt: `Lausnum af ${salts[0]} og ${salts[1]} er blandað saman og ${solid} fellur út. Hver er nettójónajafnan?`,
      hint: 'Aðeins jónirnar sem verða að botnfallinu eiga heima í jöfnunni.',
      options: [
        {
          id: 'right',
          text: `${cation} + ${n}${anion} → ${solid}`,
          correct: true,
          why: `${cation} og ${anion} mynda ${solid}. Hinar jónirnar eru meðjónir og styttast út.`,
        },
        {
          id: 'spectators',
          text: `${cation} + ${n}${anion} + ${spectators} → ${solid} + ${spectators}`,
          why: 'Sumar jónirnar eru eins báðum megin. Þær taka ekki þátt.',
        },
        {
          id: 'whole',
          text: whole,
          why: 'Þetta er jafnan með heilum formúlum. Í lausninni eru leystu efnin jónir.',
        },
        {
          id: 'ratio',
          text: `${anions === 1 ? 2 : ''}${cation} + ${anion} → ${solid}`,
          why: `Jónirnar eru réttar. Teldu þær í ${solid}.`,
        },
      ],
    })
  );
}

/** The concentration of one ion in a solution of a salt. */
export function ionConcentration(
  id: string,
  salt: string,
  molarity: number,
  ion: string,
  count: number,
  other: number
): AnyTask {
  const raw = molarity * count;
  const c = formatDecimal(molarity, 2);
  return number({
    id,
    prompt: `Styrkur ${salt} í lausn er {${c} M}. Saltið er allt klofnað í jónir. Hver er styrkur ${ion}?`,
    label: `Styrkur ${ion}`,
    unit: 'M',
    raw,
    hint: `Hve margar ${ion} eru í einni formúlueiningu af ${salt}?`,
    slips: [
      {
        value: molarity,
        text: `Þetta er styrkur saltsins. Hve margar ${ion} koma úr hverri formúlueiningu?`,
      },
      {
        value: molarity / count,
        text: 'Þú deildir. Úr hverri formúlueiningu koma fleiri en ein jón.',
      },
      { value: molarity * other, text: 'Þetta er styrkur hinnar jónarinnar.' },
      {
        value: molarity * (count + other),
        text: `Þetta er styrkur allra jónanna. Spurt er bara um ${ion}.`,
      },
    ],
    general: `Skrifaðu jöfnu fyrir ${salt} sem klofnar og teldu jónirnar.`,
    why: `Úr hverri formúlueiningu koma ${count} ${ion}: {${count} · ${c} M = ${three(raw)} M}.`,
  });
}

export function dilution(
  id: string,
  formula: string,
  strong: number,
  millilitres: number,
  total: number
): AnyTask {
  const raw = (strong * millilitres) / total;
  const c = formatDecimal(strong, 1);
  return number({
    id,
    prompt: `{${millilitres} mL} af {${c} M} ${formula} eru þynntir upp í {${total} mL}. Hver er styrkurinn þá?`,
    label: 'Styrkur',
    unit: 'M',
    raw,
    hint: 'Fjöldi móla breytist ekki þegar vatni er bætt við.',
    slips: [
      {
        value: (strong * total) / millilitres,
        text: 'Styrkurinn lækkar við þynningu. Brotið snýr öfugt.',
      },
      {
        value: (strong * millilitres) / (total + millilitres),
        text: `Upp í ${total} mL þýðir að það er allt rúmmálið í lokin.`,
      },
    ],
    general: 'Finndu mólin í upphaflegu lausninni og deildu með nýja rúmmálinu.',
    why: `C₁V₁ = C₂V₂, svo {${c} M · ${millilitres} mL / ${total} mL} = {${three(raw)} M}.`,
  });
}

export function molarityFromMass(
  id: string,
  grams: number,
  formula: string,
  millilitres: number
): AnyTask {
  const mass = tableMolarMass(formula);
  const moles = grams / mass;
  const raw = moles / (millilitres / 1000);
  const g = formatDecimal(grams, 1);
  return number({
    id,
    prompt: `{${g} g} af ${formula} eru leyst upp og lausnin fyllt upp í {${millilitres} mL}. Hver er mólstyrkurinn?`,
    label: 'Mólstyrkur',
    unit: 'M',
    raw,
    given: masses(formula),
    hint: 'Mólstyrkur er mól í hverjum lítra af lausn.',
    slips: [
      {
        value: grams / (millilitres / 1000),
        text: 'Þetta eru grömm í lítra. Breyttu grömmunum í mól.',
      },
      { value: moles, text: 'Þetta eru mólin. Deildu með rúmmálinu í lítrum.' },
      {
        value: moles * (millilitres / 1000),
        text: 'Þú margfaldaðir með rúmmálinu. Mólstyrkur er mól á lítra.',
      },
      { value: moles / millilitres, text: 'Rúmmálið á að vera í lítrum.' },
    ],
    general: 'Skrefin eru tvö: úr grömmum í mól og svo mól deilt með lítrum.',
    why: `{${g} g / ${M(formula)} g/mól} = {${three(moles)} mól}. {${three(moles)} mól / ${formatDecimal(millilitres / 1000, 3)} L} = {${three(raw)} M}.`,
  });
}

export function gramsForSolution(
  id: string,
  millilitres: number,
  molarity: number,
  formula: string
): AnyTask {
  const mass = tableMolarMass(formula);
  const litres = millilitres / 1000;
  const moles = molarity * litres;
  const raw = moles * mass;
  const c = formatDecimal(molarity, 3);
  return number({
    id,
    prompt: `Þú átt að búa til {${millilitres} mL} af {${c} M} lausn af ${formula}. Hve mörg grömm þarftu?`,
    label: 'Massi',
    unit: 'g',
    raw,
    given: masses(formula),
    hint: 'Hve mörg mól eiga að vera í lausninni?',
    slips: [
      { value: molarity * mass, text: 'Þetta dygði í heilan lítra. Hvert er rúmmálið?' },
      { value: moles, text: 'Þetta eru mólin. Eitt skref er eftir: úr mólum í grömm.' },
      {
        value: (molarity / litres) * mass,
        text: 'Þú deildir með rúmmálinu. Mól = mólstyrkur · lítrar.',
      },
    ],
    general: 'Finndu mólin úr styrk og rúmmáli og breyttu þeim í grömm.',
    why: `{${formatDecimal(litres, 3)} L · ${c} M} = {${three(moles)} mól}. {${three(moles)} mól · ${M(formula)} g/mól} = {${three(raw)} g}.`,
  });
}
