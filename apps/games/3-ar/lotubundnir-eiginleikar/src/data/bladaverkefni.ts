import { type PaperSlot, type PaperTask, toDecimals } from '@shared/components/PaperTasks';
import { formatDecimal } from '@shared/utils';

import { atom, electrons, protons, screening } from '../engine/kjarnhledsla';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): Slater's rule worked for two
 * atoms, the graph of virk kjarnhleðsla explained in words, and ions with equally many electrons.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

// ------------------------------------------------- 1. Slater's rule, two atoms of one period

interface Pair {
  id: string;
  left: string;
  right: string;
  /** Which of the two is larger, and why in the words of this pair. */
  period: string;
}

function slaterFor(symbol: string) {
  const { same, next: inNext, deeper } = screening(atom(symbol));
  const z = protons(atom(symbol));
  const s = toDecimals(same * 0.35 + inNext * 0.85 + deeper, 2);
  const zeff = toDecimals(z - s.value, 2);
  const inner = deeper > 2 ? [2, deeper - 2, inNext] : [deeper, inNext];
  const config = [...inner.filter((count) => count > 0), same + 1].join(', ');
  return {
    zeff,
    config: `${symbol}: {${config}}`,
    worked: `${symbol}: {S = ${same} · 0,35 + ${inNext} · 0,85 + ${deeper} · 1,00} {= ${s.text}} og {${z} − ${s.text} = ${zeff.text}}.`,
  };
}

function slaterTask({ id, left, right, period }: Pair): PaperTask {
  const [a, b] = [slaterFor(left), slaterFor(right)];
  return {
    id,
    heading: 'Regla Slaters fyrir tvö atóm',
    task: [
      `${left} og ${right} eru á ${period} tímabili. Berðu saman hve fast kjarninn togar í ystu rafeindirnar í atómunum tveimur.`,
    ],
    parts: [
      'Hve margar rafeindir eru á hverju hvolfi í hvoru atómi?',
      'Reiknaðu virka kjarnhleðslu fyrir ystu rafeind hvors atóms með reglu Slaters. Sýndu skermunina S.',
      'Hvort atómið er stærra? Rökstyddu með svarinu í b-lið.',
    ],
    solution: [
      `a) ${a.config} og ${b.config}.`,
      'b) Hver rafeind á sama hvolfi skermar 0,35, hver rafeind á næsta hvolfi fyrir innan 0,85 og hver rafeind þar fyrir innan 1,00. Rafeindin sem ég reikna fyrir er ekki talin með.',
      a.worked,
      b.worked,
      `c) ${left} er stærra. Ystu rafeindirnar eru á sama hvolfi í báðum atómunum, en virka kjarnhleðslan er lægri í ${left}, {${a.zeff.text}} á móti {${b.zeff.text}}. Kjarninn togar þá lausar í þær og þær eru að jafnaði lengra frá honum.`,
    ],
    checks: [
      { id: 'hvolf', text: 'Ég skrifaði hve margar rafeindir eru á hverju hvolfi.' },
      { id: 'ein', text: 'Ég taldi ekki rafeindina sjálfa með þeim sem skerma hana.' },
      { id: 'studlar', text: 'Það sést hvaða rafeindir fá 0,35, hverjar 0,85 og hverjar 1,00.' },
      { id: 'dregid', text: 'Ég dró S frá fjölda róteinda í hvoru atómi.' },
      { id: 'hvolfid', text: 'Í c-lið nefndi ég að ystu rafeindirnar eru á sama hvolfi.' },
    ],
  };
}

const REGLA = slaterTask({ id: 'slater', left: 'Mg', right: 'S', period: 'þriðja' });
const REGLA_2 = slaterTask({ id: 'slater-2', left: 'Be', right: 'F', period: 'öðru' });
const REGLA_3 = slaterTask({ id: 'slater-3', left: 'K', right: 'Ca', period: 'fjórða' });

// ------------------------------------------------- 2. the graph explained in words

const NE = slaterFor('Ne').zeff.value;
const NA = slaterFor('Na').zeff.value;

export const LINURIT: PaperTask = {
  id: 'linurit',
  heading: 'Útskýrðu línuritið',
  task: [
    'Línuritið sýnir virka kjarnhleðslu, reiknaða með reglu Slaters, fyrir ystu rafeind hvers atóms frá Li til Ar.',
  ],
  parts: [
    'Hvers vegna hækkar línan frá Li til Ne?',
    'Hvers vegna hrapar hún milli Ne og Na?',
    'Atómradíusinn minnkar frá Li til Ne og stekkur svo upp við Na. Hvernig skýrir línuritið það?',
  ],
  solution: [
    'a) Við hvert skref bætist ein róteind í kjarnann og ein rafeind á ysta hvolfið. Rafeindir á sama hvolfi skerma lítið hver fyrir annarri, 0,35 hver. Kjarnhleðslan hækkar um 1 en skermunin bara um 0,35, svo virka kjarnhleðslan hækkar um 0,65 í hverju skrefi.',
    `b) Í Na er ysta rafeindin á nýju hvolfi, því þriðja. Rafeindirnar átta á öðru hvolfi eru nú fyrir innan hana og skerma 0,85 hver, og þær tvær á fyrsta hvolfi skerma 1,00 hvor. Virka kjarnhleðslan fellur úr {${formatDecimal(NE, 2)}} í {${formatDecimal(NA, 2)}}.`,
    'c) Frá Li til Ne fara rafeindirnar á sama hvolfið en kjarninn togar æ fastar í þær, svo atómið minnkar. Í Na er ysta rafeindin á hvolfi sem er fjær kjarnanum og hann togar lausar í hana. Hvort tveggja gerir atómið stórt.',
  ],
  checks: [
    { id: 'roteind', text: 'Ég nefndi að bæði róteind og rafeind bætast við í hverju skrefi.' },
    { id: 'sama', text: 'Ég sagði að rafeindir á sama hvolfi skerma lítið hver fyrir annarri.' },
    { id: 'nytt', text: 'Ég sagði að ysta rafeindin í Na er á nýju hvolfi.' },
    { id: 'innri', text: 'Ég nefndi að rafeindirnar fyrir innan skerma mun betur.' },
    { id: 'radius', text: 'Ég tengdi togið í ystu rafeindina við stærð atómsins.' },
  ],
};

// ------------------------------------------------- 3. ions with equally many electrons

const ION = {
  'O²⁻': 8,
  'F⁻': 9,
  'Na⁺': 11,
  'Mg²⁺': 12,
  'S²⁻': 16,
  'Cl⁻': 17,
  'K⁺': 19,
  'Ca²⁺': 20,
};
type Ion = keyof typeof ION;

interface IonSet {
  id: string;
  /** From the largest to the smallest. */
  ions: readonly [Ion, Ion, Ion, Ion];
  asked: readonly [Ion, Ion, Ion, Ion];
  noble: string;
  nonmetal: string;
  metal: string;
}

function ionTask({ id, ions, asked, noble, nonmetal, metal }: IonSet): PaperTask {
  const count = electrons(atom(noble));
  return {
    id,
    heading: 'Stærð jóna',
    task: [`Fjórar jónir: {${asked[0]}}, {${asked[1]}}, {${asked[2]}} og {${asked[3]}}.`],
    parts: [
      'Hve margar róteindir og hve margar rafeindir eru í hverri jón?',
      'Raðaðu jónunum frá þeirri stærstu til þeirrar minnstu og rökstyddu röðina.',
      `Hvort er stærra, ${nonmetal} eða {${ions[1]}}? En ${metal} eða {${ions[2]}}? Rökstyddu.`,
    ],
    solution: [
      `a) Róteindirnar eru ${asked.map((one) => `{${ION[one]} í ${one}}`).join(', ')}. Rafeindirnar eru ${count} í þeim öllum, jafnmargar og í ${noble}.`,
      `b) {${ions[0]} > ${ions[1]}} {> ${ions[2]} > ${ions[3]}}. Rafeindirnar eru jafnmargar og á sömu hvolfum í öllum jónunum. Því fleiri sem róteindirnar eru, því fastar togar kjarninn í rafeindirnar og því minni er jónin.`,
      `c) {${ions[1]}} er stærri en ${nonmetal}. Kjarninn er sá sami en einni rafeind hefur verið bætt á ysta hvolfið. Rafeindirnar þar hrinda hver annarri meira frá sér og hvolfið þenst út.`,
      `${metal} er stærra en {${ions[2]}}. Atómið missir einu rafeindina á ysta hvolfinu og jónin er því einu hvolfi minni.`,
    ],
    checks: [
      { id: 'talning', text: 'Ég skrifaði fjölda róteinda og rafeinda í öllum fjórum jónunum.' },
      { id: 'jafnmargar', text: 'Ég nefndi að rafeindirnar eru jafnmargar í öllum jónunum.' },
      { id: 'roteindir', text: 'Ég rökstuddi röðina með fjölda róteinda.' },
      { id: 'anjon', text: 'Ég útskýrði hvers vegna neikvæða jónin er stærri en atómið.' },
      { id: 'katjon', text: 'Ég útskýrði hvers vegna jákvæða jónin er minni en atómið.' },
    ],
  };
}

const JONIR = ionTask({
  id: 'jonir',
  ions: ['O²⁻', 'F⁻', 'Na⁺', 'Mg²⁺'],
  asked: ['Na⁺', 'O²⁻', 'Mg²⁺', 'F⁻'],
  noble: 'Ne',
  nonmetal: 'F',
  metal: 'Na',
});
const JONIR_2 = ionTask({
  id: 'jonir-2',
  ions: ['S²⁻', 'Cl⁻', 'K⁺', 'Ca²⁺'],
  asked: ['Cl⁻', 'Ca²⁺', 'S²⁻', 'K⁺'],
  noble: 'Ar',
  nonmetal: 'Cl',
  metal: 'K',
});

export const PAPER_TASKS: readonly PaperSlot[] = [
  [REGLA, REGLA_2, REGLA_3],
  LINURIT,
  [JONIR, JONIR_2],
];
