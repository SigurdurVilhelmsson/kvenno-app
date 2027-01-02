/**
 * Makes the review's items. An item is written as a quantity, a nuclide or a formula; the answer,
 * the slips and the working are worked out here, so none can disagree with another. The items are
 * the game's own: the class's tests set the kinds of task, never a question.
 */
import {
  anyTask,
  blanksTask,
  choiceTask,
  commonFactor,
  numberTask,
  threeFigures,
  workedTarget,
  type AnyTask,
} from '@shared/components/Sections';
import { elementAt } from '@shared/data/periodic-table';
import { atomConfig, fullText, shorthand } from '@shared/engine/electrons';
import { formatDecimal, parseFormula } from '@shared/utils';
import type { Slip } from '@shared/utils/labRun';

interface Pick {
  id: string;
  prompt: string;
  hint: string;
  /** The right answer, and why it is right. */
  right: readonly [text: string, why: string];
  /** Each wrong answer, and what to look at. Never the right one. */
  wrong: readonly (readonly [text: string, why: string])[];
}
export const pick = ({ id, prompt, hint, right, wrong }: Pick): AnyTask =>
  anyTask(
    choiceTask({
      id,
      prompt,
      hint,
      options: [
        { id: 'right', text: right[0], why: right[1], correct: true },
        ...wrong.map(([text, why], index) => ({ id: `wrong-${index}`, text, why })),
      ],
    })
  );

const number = (p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
}): AnyTask => {
  const { raw, slips, general, ...item } = p;
  return anyTask(numberTask({ ...item, target: workedTarget({ raw, slips, general }) }));
};
/** Three figures: a given amount and the answer worked from it. */
const three = (value: number) => threeFigures(value).text;
const say = (value: number) => formatDecimal(Number(value.toPrecision(6)));

/** A speed from km/klst to m/s, or back. */
export function speed(id: string, what: string, value: number, to: 'm/s' | 'km/klst'): AnyTask {
  const from = to === 'm/s' ? 'km/klst' : 'm/s';
  const raw = to === 'm/s' ? value / 3.6 : value * 3.6;
  return number({
    id,
    prompt: `${what} {${say(value)} ${from}}. Hver er hraðinn í {${to}}?`,
    label: 'Hraði',
    unit: to,
    raw,
    hint: 'Hér þarf tvö hlutföll, annað fyrir lengd og hitt fyrir tíma. Í einni klukkustund eru 3600 s.',
    slips: [
      {
        value: to === 'm/s' ? value * 3.6 : value / 3.6,
        text: 'Hlutföllin snúa öfugt. Skrifaðu þau í sviga og strikaðu yfir einingarnar sem styttast út.',
      },
      {
        value: to === 'm/s' ? (value * 1000) / 60 : (value * 60) / 1000,
        text: 'Hér er klukkustundin 60 sekúndur. Hve margar sekúndur eru í klukkustund?',
      },
      {
        value: to === 'm/s' ? value * 1000 : value / 1000,
        text: 'Lengdin er rétt. Hvað með tímann?',
      },
    ],
    general:
      'Gáðu hvort einingarnar sem eiga að hverfa standi bæði ofan við strik og neðan við það.',
    why:
      to === 'm/s'
        ? `{${say(value)} km/klst} {× (1000 m / 1 km)} {× (1 klst / 3600 s)} {= ${say(Number(raw.toPrecision(3)))} m/s}.`
        : `{${say(value)} m/s} {× (1 km / 1000 m)} {× (3600 s / 1 klst)} {= ${say(Number(raw.toPrecision(3)))} km/klst}.`,
  });
}

/** The mass of a volume, or the volume of a mass, from a density. */
export function density(
  id: string,
  p: { what: string; d: number; unit: string; given: number; find: 'mass' | 'volume' }
): AnyTask {
  const { what, d, unit, given, find } = p;
  const mass = find === 'mass';
  const raw = mass ? given * d : given / d;
  const [from, to] = mass ? [unit, 'g'] : ['g', unit];
  return number({
    id,
    prompt: `Eðlismassi ${what} er {${say(d)} g/${unit}}. ${
      mass ? `Hver er massi {${three(given)} ${unit}}?` : `Hvert er rúmmál {${three(given)} g}?`
    }`,
    label: mass ? 'Massi' : 'Rúmmál',
    unit: to,
    raw,
    hint: `Notaðu eðlismassann sem hlutfall. Hvernig þarf það að snúa svo að ${from} styttist út?`,
    slips: [
      {
        value: mass ? given / d : given * d,
        text: `Hlutfallið snýr öfugt. Hvort á ${from} að vera uppi eða niðri svo að það styttist út?`,
      },
    ],
    general: 'Skrifaðu gefnu stærðina fyrst og svo eðlismassann sem hlutfall í sviga.',
    why: mass
      ? `{${three(given)} ${unit}} {× (${say(d)} g / 1 ${unit})} {= ${three(raw)} g}.`
      : `{${three(given)} g} {× (1 ${unit} / ${say(d)} g)} {= ${three(raw)} ${unit}}.`,
  });
}

/** Between °C and K. */
export function kelvin(id: string, what: string, value: number, to: 'K' | '°C'): AnyTask {
  const raw = to === 'K' ? value + 273.15 : value - 273.15;
  const from = to === 'K' ? '°C' : 'K';
  const text = (n: number) => formatDecimal(Number(n.toFixed(0))).replace('-', '−');
  return pick({
    id,
    prompt: `${what} {${text(value)} ${from}}. Hve mikið er það í ${to}?`,
    hint: 'Kelvinkvarðinn byrjar við alkul. Þar er 0 K en um −273 °C.',
    right: [
      `${text(raw)} ${to}`,
      to === 'K'
        ? 'Leggðu 273 við hitann í °C. Gráðurnar eru jafn stórar á báðum kvörðum.'
        : 'Dragðu 273 frá hitanum í K. Gráðurnar eru jafn stórar á báðum kvörðum.',
    ],
    wrong: [
      [
        `${text(to === 'K' ? value - 273.15 : value + 273.15)} ${to}`,
        'Talan 273 er rétt en hún er notuð í öfuga átt. Hvor talan á að vera hærri?',
      ],
      [`${text(-raw)} ${to}`, 'Gáðu að formerkinu. Hvoru megin við núllið er svarið?'],
      [
        `${text(to === 'K' ? value + 100 : value - 100)} ${to}`,
        'Hve langt er frá alkuli upp í 0 °C?',
      ],
    ],
  });
}

const digits = (n: number, set: string) => [...String(n)].map((d) => set[Number(d)]).join('');
const up = (n: number) => digits(n, '⁰¹²³⁴⁵⁶⁷⁸⁹');
const down = (n: number) => (n === 1 ? '' : digits(n, '₀₁₂₃₄₅₆₇₈₉'));
const charged = (charge: number) =>
  charge === 0
    ? ''
    : `${Math.abs(charge) === 1 ? '' : up(Math.abs(charge))}${charge > 0 ? '⁺' : '⁻'}`;

/** Which set of counts belongs to an ion. */
export function particles(id: string, z: number, a: number, charge: number): AnyTask {
  const symbol = `${up(a)}${elementAt(z).symbol}${charged(charge)}`;
  const counts = (p: number, n: number, e: number) =>
    `${p} róteindir, ${n} nifteindir, ${e} rafeindir`;
  return pick({
    id,
    prompt: `Hve margar eindir eru í {${symbol}}?`,
    hint: 'Massatalan er róteindir og nifteindir saman. Hleðslan segir hve miklu munar á róteindum og rafeindum.',
    right: [
      counts(z, a - z, z - charge),
      `Sætistalan er ${z}. Nifteindirnar eru {${a} − ${z} = ${a - z}}. Jónin er ${charge > 0 ? 'jákvæð, svo rafeindirnar eru færri' : 'neikvæð, svo rafeindirnar eru fleiri'} en róteindirnar.`,
    ],
    wrong: [
      [counts(z, a - z, z), 'Þetta á við óhlaðið atóm. Hvað segir hleðslan?'],
      [counts(z, a, z - charge), 'Hvað er talið með í massatölunni?'],
      [
        counts(z, a - z, z + charge),
        'Rafeindir eru neikvæðar. Hefur jónin þá fleiri eða færri rafeindir en atómið?',
      ],
    ],
  });
}

/** The whole configuration of an atom, or its condensed form. */
export function config(id: string, z: number, form: 'full' | 'short'): AnyTask {
  const { name, symbol } = elementAt(z);
  const write = (n: number) =>
    form === 'full' ? fullText(atomConfig(n)) : shorthand(atomConfig(n));
  const inner =
    form === 'short' ? write(z).replace(/^\[\w+\]/, `[${elementAt(z < 36 ? 10 : 18).symbol}]`) : '';
  return pick({
    id,
    prompt:
      form === 'full'
        ? `Hver er full rafeindaskipan ${symbol}, frumefnis ${z}?`
        : `Hvernig er rafeindaskipan ${symbol}, frumefnis ${z}, á þéttuðu formi?`,
    hint: 'Teldu rafeindirnar saman. Í óhlöðnu atómi eru þær jafn margar og sætistalan.',
    right: [
      write(z),
      form === 'full'
        ? `Frumefnið er ${name}. Veldisvísarnir leggjast saman í ${z}, sætistöluna.`
        : `Hornklofinn geymir rafeindir eðalgassins á undan. Alls eru rafeindirnar ${z}.`,
    ],
    wrong: [
      [write(z - 1), `Leggðu rafeindirnar saman. Verða þær ${z}?`],
      [write(z + 2), `Leggðu rafeindirnar saman. Verða þær ${z}?`],
      ...(inner
        ? [[inner, 'Hvaða eðalgas er næst á undan frumefninu í lotukerfinu?'] as const]
        : []),
    ],
  });
}

/** The subscripts of the empirical formula. */
export function empirical(id: string, formula: string): AnyTask {
  const atoms = parseFormula(formula);
  const factor = commonFactor(atoms.map(({ count }) => count));
  const lowest = atoms.map(({ count }) => count / factor);
  return anyTask(
    blanksTask({
      id,
      prompt: `Efni hefur sameindaformúluna {${formula}}. Hver er reynsluformúla þess?`,
      line: atoms.flatMap(({ symbol }, i) => [
        symbol,
        { name: `Fjöldi ${symbol}`, answer: lowest[i] },
      ]),
      hint: 'Reynsluformúla segir aðeins hlutföllin, í lægstu heilu tölum.',
      slip: (numbers) =>
        numbers.every((n, i) => n * lowest[0] === lowest[i] * numbers[0])
          ? 'Hlutföllin eru rétt en þetta eru ekki lægstu heilu tölurnar.'
          : 'Hlutföllin hafa breyst. Deildu í allar tölurnar með sömu tölunni.',
      answer: atoms.map(({ symbol }, i) => symbol + down(lowest[i])).join(''),
      why: `Hæsta talan sem gengur upp í allar tölurnar er ${factor}. Deilt er í þær allar með henni.`,
    })
  );
}
