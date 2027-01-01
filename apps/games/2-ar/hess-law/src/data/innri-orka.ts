/**
 * Innri orka: the signs of q and w, and ΔU = q + w, from the book's ch. 5 (m68727).
 *
 * The course's plan asks for it and nothing in the game trained it: Kanna gives the sign of the
 * heat alone. The sign of w is the book's: positive when the surroundings do work on the system.
 * The numbers are the game's own, and each answer and slip is worked out from them. A calculation
 * has two versions, so a second run has other numbers.
 */
import { workedTarget, type ChoiceItem, type NumberItem } from '@shared/components/Sections';

export const INNRI_ORKA_TITLE = 'Innri orka: varmi og vinna';

/** How a number is written in a sentence, with its sign: `+250` or `−90`. */
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
/** The same inside a sum, where a negative number stands in brackets. */
const term = (n: number) => (n < 0 ? `(−${Math.abs(n)})` : `${n}`);

const SIGNS = [
  ['++', 1, 1],
  ['+-', 1, -1],
  ['-+', -1, 1],
  ['--', -1, -1],
] as const;
type Signs = (typeof SIGNS)[number][0];

const heatWhy = (right: number) =>
  right > 0
    ? 'Gasið tekur til sín varma, svo varmi fer inn í kerfið. Hvert er þá formerki q?'
    : 'Gasið gefur frá sér varma, svo varmi fer út úr kerfinu. Hvert er þá formerki q?';
const workWhy = (right: number) =>
  right > 0
    ? 'Umhverfið þjappar gasinu saman og vinnur því vinnu á kerfinu. Hvert er þá formerki w?'
    : 'Gasið ýtir bullunni frá sér og vinnur því vinnu á umhverfinu. Hvert er þá formerki w?';

/** Both signs at once. A wrong pair is told of the first sign that is off. */
function signsItem(id: string, prompt: string, right: Signs, why: string): ChoiceItem {
  const [, q, w] = SIGNS.find(([key]) => key === right)!;
  const word = (n: number) => (n > 0 ? '> 0' : '< 0');
  return {
    id,
    prompt,
    hint: 'Kerfið er gasið. Spurðu fyrst hvert varminn fer og svo hver vinnur vinnuna.',
    inOrder: true,
    options: SIGNS.map(([key, a, b]) => ({
      id: key,
      text: `{q ${word(a)}} og {w ${word(b)}}`,
      correct: key === right,
      why: key === right ? why : a !== q ? heatWhy(q) : workWhy(w),
    })),
  };
}

const expands = signsItem(
  'thensla',
  'Gas í strokki er hitað. Það tekur til sín varma, þenst út og ýtir bullunni upp. Hver eru formerki q og w fyrir gasið?',
  '+-',
  'Varmi fer inn í gasið, svo q er jákvætt. Gasið vinnur vinnu á umhverfinu þegar það ýtir bullunni, svo w er neikvætt.'
);

const squeezed = signsItem(
  'samthjoppun',
  'Bullu er ýtt niður í strokk svo að gasið þjappast saman. Um leið gefur gasið frá sér varma til umhverfisins. Hver eru formerki q og w fyrir gasið?',
  '-+',
  'Varmi fer út úr gasinu, svo q er neikvætt. Umhverfið vinnur vinnu á gasinu þegar það þjappast saman, svo w er jákvætt.'
);

interface Sum {
  /** J, each with its sign. */
  q: number;
  w: number;
}

const METHOD =
  'Skrifaðu fyrst q og w með formerki: plús ef orka fer inn í kerfið, mínus ef hún fer út. Settu tölurnar svo í ΔU = q + w.';

/** ΔU from q and w. */
function changeItem(id: string, prompt: (sum: Sum) => string, { q, w }: Sum): NumberItem {
  const change = q + w;
  return {
    id,
    prompt: prompt({ q, w }),
    label: 'ΔU',
    unit: 'J',
    signed: true,
    hint: 'Hvort formerki q eða w er neikvætt ræðst af því hvort orka fer út úr kerfinu.',
    target: workedTarget({
      raw: change,
      slips: [
        { value: Math.abs(q) + Math.abs(w), text: `Annað fer inn í kerfið en hitt út. ${METHOD}` },
        { value: -change, text: 'Formerkið er öfugt. ΔU er neikvætt ef kerfið missir orku.' },
        {
          value: -(Math.abs(q) + Math.abs(w)),
          text: `Annað fer inn í kerfið en hitt út. ${METHOD}`,
        },
      ],
      general: METHOD,
    }),
    why: `q = ${signed(q)} J og w = ${signed(w)} J. ΔU = q + w = ${q < 0 ? `−${-q}` : q} J + ${term(w)} J = ${signed(change)} J.`,
  };
}

const gains = ({ q, w }: Sum) =>
  `Gas tekur til sín {${q} J} af varma og vinnur {${-w} J} af vinnu á umhverfinu. Hver er breytingin á innri orku gassins?`;
const loses = ({ q, w }: Sum) =>
  `Gas er þjappað saman með {${w} J} af vinnu og gefur um leið frá sér {${-q} J} af varma. Hver er breytingin á innri orku gassins?`;

/** One of q and w from the other and ΔU. */
function missingItem(
  id: string,
  asks: 'q' | 'w',
  prompt: (sum: Sum) => string,
  sum: Sum
): NumberItem {
  const change = sum.q + sum.w;
  const answer = sum[asks];
  const known = asks === 'q' ? 'w' : 'q';
  const given = sum[known];
  return {
    id,
    prompt: prompt(sum),
    label: asks,
    unit: 'J',
    signed: true,
    hint: `Skrifaðu ΔU og ${known} með formerki og einangraðu ${asks} í ΔU = q + w.`,
    target: workedTarget({
      raw: answer,
      slips: [
        {
          value: change + given,
          text: `Hér voru ΔU og ${known} lögð saman. Einangraðu ${asks}: ${asks} = ΔU − ${known}.`,
        },
        { value: -answer, text: `Formerkið er öfugt. Fer þessi orka inn í kerfið eða út úr því?` },
        { value: -(change + given), text: `Gáðu að formerkjunum: ${asks} = ΔU − ${known}.` },
      ],
      general: `Skrifaðu ΔU og ${known} með formerki og settu í ${asks} = ΔU − ${known}.`,
    }),
    why: `ΔU = ${signed(change)} J og ${known} = ${signed(given)} J. ${asks} = ΔU − ${known} = ${change < 0 ? `−${-change}` : change} J − ${term(given)} J = ${signed(answer)} J.`,
  };
}

const findWork = ({ q, w }: Sum) =>
  `Innri orka gass minnkar um {${-(q + w)} J} þegar það gefur frá sér {${-q} J} af varma. Hvert er w?`;
const findHeat = ({ q, w }: Sum) =>
  `Gas vinnur {${-w} J} af vinnu á umhverfinu. Um leið eykst innri orka þess um {${q + w} J}. Hvert er q?`;

const fixedVolume: ChoiceItem = {
  id: 'fast-rummal',
  prompt:
    'Útvermið hvarf fer fram í lokuðu stálhylki sem getur ekki þanist út. Hvað á við um hvarfblönduna?',
  hint: 'Þensluvinna er unnin þegar rúmmál kerfisins breytist.',
  options: [
    {
      id: 'rett',
      text: '{w = 0} og {ΔU < 0}',
      correct: true,
      why: 'Rúmmálið breytist ekki, svo engin þensluvinna er unnin og ΔU = q. Hvarfið er útvermið, svo q er neikvætt.',
    },
    {
      id: 'plus',
      text: '{w = 0} og {ΔU > 0}',
      why: 'Engin vinna er unnin, það er rétt. En hvert fer varminn þegar hvarfið er útvermið?',
    },
    {
      id: 'vinna',
      text: '{w < 0} og {ΔU < 0}',
      why: 'Kerfið vinnur þensluvinnu þegar það þenst út. Getur það gerst í þessu hylki?',
    },
    {
      id: 'null',
      text: '{w = 0} og {ΔU = 0}',
      why: 'Engin vinna er unnin, en varmi fer samt út úr kerfinu. Hvað verður þá um ΔU?',
    },
  ],
};

const gasForms: ChoiceItem = {
  id: 'gas-myndast',
  prompt:
    'Sink hvarfast við saltsýru í opnu bikarglasi: {Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)}. Hvert er formerki w fyrir hvarfblönduna?',
  hint: 'Hvað þarf gasið sem myndast að gera við loftið fyrir ofan?',
  options: [
    {
      id: 'minus',
      text: 'Neikvætt',
      correct: true,
      why: 'Vetnið ýtir loftinu frá sér þegar það myndast. Kerfið vinnur því vinnu á umhverfinu.',
    },
    {
      id: 'plus',
      text: 'Jákvætt',
      why: 'Þá hefði umhverfið þjappað kerfinu saman. Hér myndast gas, svo rúmmálið eykst.',
    },
    {
      id: 'null',
      text: 'w er 0 því glasið er opið',
      why: 'Í opnu glasi er þrýstingurinn fastur en ekki rúmmálið. Hvað verður um rúmmálið þegar gas myndast?',
    },
  ],
};

export type InnriOrkaItem =
  | { kind: 'choice'; versions: readonly ChoiceItem[] }
  | { kind: 'number'; versions: readonly NumberItem[] };

const choice = (...versions: ChoiceItem[]): InnriOrkaItem => ({ kind: 'choice', versions });
const number = (...versions: NumberItem[]): InnriOrkaItem => ({ kind: 'number', versions });

export const INNRI_ORKA_ITEMS: readonly InnriOrkaItem[] = [
  choice(expands),
  choice(squeezed),
  number(
    changeItem('tekur-varma', gains, { q: 250, w: -90 }),
    changeItem('tekur-varma-2', gains, { q: 175, w: -240 })
  ),
  number(
    changeItem('gefur-varma', loses, { q: -420, w: 150 }),
    changeItem('gefur-varma-2', loses, { q: -130, w: 310 })
  ),
  choice(gasForms),
  number(
    missingItem('finna-w', 'w', findWork, { q: -200, w: -120 }),
    missingItem('finna-w-2', 'w', findWork, { q: -340, w: -85 })
  ),
  number(
    missingItem('finna-q', 'q', findHeat, { q: 180, w: -130 }),
    missingItem('finna-q-2', 'q', findHeat, { q: 265, w: -45 })
  ),
  choice(fixedVolume),
];
