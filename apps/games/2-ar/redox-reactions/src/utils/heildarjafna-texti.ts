/**
 * What the two practices on whole equations say: the hint of each step, what is wrong with a first
 * try, and the working. Braces keep a formula or a number with its unit on one line. Everything
 * with a number in it is worked out from the student's equation or from the solution.
 */
import { countForm } from '@shared/utils';

import { METHOD_HINTS } from '../data/half-reactions';
import type { Reaction } from '../data/heildarjofnur';
import {
  add,
  commonFactor,
  ELECTRON,
  firstMismatch,
  HYDROXIDE,
  inOrder,
  isBalanced,
  mainElement,
  onBothSides,
  oxidationNumber,
  PROTON,
  times,
  WATER,
  write,
  writeSide,
  type Equation,
} from '../engine/heildarjafna';
import { chargeText, signed } from './slips';

export type Step = 'oxari' | 'oxun' | 'afoxun' | 'margfaldarar' | 'summa' | 'basi';

const HALF_HINT =
  'Farðu alltaf í sömu röð. Stilltu fyrst frumefnið sem breytir um oxunartölu, svo O með {H₂O}, svo H með {H⁺} og loks hleðsluna með {e⁻}. Rafeindirnar fara þeim megin sem hleðslan er hærri.';

export const HINTS: Readonly<Record<Step, string>> = {
  oxari: `${METHOD_HINTS.identify} Oxarinn er efnið sem afoxast.`,
  oxun: HALF_HINT,
  afoxun: HALF_HINT,
  margfaldarar: METHOD_HINTS.balance,
  summa:
    'Teldu {H₂O} og {H⁺} hvorum megin við örina í hálfhvörfunum tveimur. Það sem stendur báðum megin styttist út, jafnmargt hvorum megin.',
  basi: 'Teldu {H⁺} í jöfnunni og bættu jafnmörgum {OH⁻} við báðum megin. Hvert {H⁺} og {OH⁻} verða saman að einu {H₂O}. Styttu svo það {H₂O} sem stendur báðum megin.',
};

const lines = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n');

/** `N fer úr +5 í +4`. */
const change = (from: string, to: string) =>
  `${mainElement(from)} fer úr {${signed(oxidationNumber(from))}} í {${signed(oxidationNumber(to))}}`;

/** Why `picked` is not the oxidising agent. */
export function agentSlip(reaction: Reaction, picked: string): string {
  if (picked === PROTON) {
    return 'Vetni hefur oxunartöluna +1 bæði í {H⁺} og {H₂O}. {H⁺} tekur því hvorki við rafeindum né gefur þær.';
  }
  const { from, to } = reaction.oxidation;
  return `Oxunartalan hækkar: ${change(from, to)}. {${from}} gefur því rafeindir og það gerir oxari ekki.`;
}

export function agentWorked({ oxidation, reduction }: Reaction): string {
  return lines(
    `{${reduction.from}} er oxari. ${change(reduction.from, reduction.to)}, svo það tekur við rafeindum.`,
    `{${oxidation.from}} er afoxari. ${change(oxidation.from, oxidation.to)}, svo það gefur rafeindir.`
  );
}

/**
 * An equation that holds but is not finished: something stands on both sides, or every number can
 * be divided. It is asked for again, and no try is used.
 */
export function unfinished(equation: Equation): string | null {
  if (!isBalanced(equation)) return null;
  const twice = onBothSides(equation);
  if (twice.length > 0) {
    return `Jafnan stemmir, en þetta stendur enn báðum megin við örina: ${twice.map((f) => `{${f}}`).join(' og ')}. Styttu það út og ýttu aftur á Athuga.`;
  }
  const factor = commonFactor(equation);
  return factor > 1
    ? `Jafnan stemmir, en deila má öllum tölunum með ${factor}. Styttu hana og ýttu aftur á Athuga.`
    : null;
}

/** What is wrong with the student's own equation: the first line of the count that is off. */
export function equationSlip(equation: Equation): string {
  const off = firstMismatch(equation)!;
  if (off.symbol === null) {
    const electrons = equation.left[ELECTRON] || equation.right[ELECTRON];
    return lines(
      `Atómin stemma en hleðslan ekki: hún er {${chargeText(off.left)}} vinstra megin en {${chargeText(off.right)}} hægra megin.`,
      electrons ? 'Hver rafeind hefur hleðsluna {1−}.' : undefined
    );
  }
  return `Fjöldi ${off.symbol}-atóma stemmir ekki: {${off.left}} vinstra megin en {${off.right}} hægra megin.`;
}

export function halfWorked(half: Equation): string {
  const water = (half.left[WATER] ?? 0) + (half.right[WATER] ?? 0) > 0;
  const protons = (half.left[PROTON] ?? 0) + (half.right[PROTON] ?? 0) > 0;
  const electrons = half.left[ELECTRON] ?? half.right[ELECTRON];
  const [from] = inOrder(half.left)[0];
  const [to] = inOrder(half.right)[0];
  const pair = [half.left[from], half.right[to]];
  const main =
    pair[0] === pair[1]
      ? ''
      : `Fyrst er ${mainElement(from)} stillt: {${writeSide({ [from]: pair[0] })}} á móti {${writeSide({ [to]: pair[1] })}}. Svo:\n`;
  const steps = [
    water && '{H₂O} stillir O',
    protons && '{H⁺} stillir H',
    `{${electrons === 1 ? '' : electrons}e⁻} ${electrons === 1 ? 'stillir' : 'stilla'} hleðsluna`,
  ].filter(Boolean) as string[];
  return `${main}${steps.join(', ').replace(/, ([^,]*)$/, ' og $1')}.`;
}

const rafeindir = (count: number) => countForm(count, 'rafeind', 'rafeindir');

export function timesWorked({ solved }: Reaction): string {
  const { electrons, times: by } = solved;
  const shared = electrons.oxidation * by.oxidation;
  return `Oxunin gefur {${by.oxidation} × ${electrons.oxidation} = ${shared}} ${rafeindir(shared)} og afoxunin tekur við {${by.reduction} × ${electrons.reduction} = ${shared}}.`;
}

export function timesSlip({ solved }: Reaction, oxidation: number, reduction: number): string {
  const { electrons } = solved;
  const given = oxidation * electrons.oxidation;
  return `Oxunin gefur {${oxidation} × ${electrons.oxidation} = ${given}} ${rafeindir(given)} en afoxunin tekur við {${reduction} × ${electrons.reduction} = ${reduction * electrons.reduction}}.`;
}

const megin = { left: 'vinstra megin', right: 'hægra megin' } as const;

/** `10H₂O vinstra megin og 8H₂O hægra megin: 2H₂O verða eftir vinstra megin.` */
function cancelled(before: Equation, formula: string): string | false {
  const left = before.left[formula] ?? 0;
  const right = before.right[formula] ?? 0;
  if (left === 0 || right === 0) return false;
  const term = (n: number) => `{${n === 1 ? '' : n}${formula}}`;
  const rest = Math.abs(left - right);
  const after =
    rest === 0
      ? 'ekkert verður eftir'
      : `${term(rest)} ${rest === 1 ? 'verður' : 'verða'} eftir ${megin[left > right ? 'left' : 'right']}`;
  return `${term(left)} ${megin.left} og ${term(right)} ${megin.right}: ${after}.`;
}

/** The two halves, each multiplied, added and not yet cancelled. */
export const addedUp = ({ solved }: Reaction): Equation =>
  add(
    times(solved.oxidation, solved.times.oxidation),
    times(solved.reduction, solved.times.reduction)
  );

export function sumWorked(reaction: Reaction): string {
  const before = addedUp(reaction);
  return lines(
    cancelled(before, WATER),
    cancelled(before, PROTON),
    `Rafeindirnar, {${before.left[ELECTRON]}} hvorum megin, styttast líka út.`
  );
}

export function baseWorked({ solved }: Reaction): string {
  const { acid } = solved;
  const side = acid.left[PROTON] ? 'left' : 'right';
  const n = acid[side][PROTON] ?? 0;
  if (n === 0) {
    return 'Ekkert {H⁺} er í jöfnunni, svo engu {OH⁻} þarf að bæta við. Hún er eins í súrri og basískri lausn.';
  }
  const term = (formula: string) => `{${n === 1 ? '' : n}${formula}}`;
  const made = (at: 'left' | 'right') => (acid[at][WATER] ?? 0) + (at === side ? n : 0);
  return lines(
    `Bætt er ${term(HYDROXIDE)} við báðum megin. ${side === 'left' ? 'Vinstra' : 'Hægra'} megin verða ${term(PROTON)} og ${term(HYDROXIDE)} að ${term(WATER)}.`,
    cancelled({ left: { [WATER]: made('left') }, right: { [WATER]: made('right') } }, WATER)
  );
}

/** `Rétt svar: …` with the equation on it. */
export const answerLine = (equation: Equation) => `Rétt svar: ${write(equation)}`;
