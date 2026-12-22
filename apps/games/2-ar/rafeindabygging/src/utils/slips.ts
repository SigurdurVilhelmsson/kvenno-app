/**
 * What is wrong with an answer, worded from the answer itself.
 *
 * A first wrong try gets `Reyna aftur`, so its verdict may say what is wrong
 * with the choice made but not what the answer is (`docs/game-ux-standard.md`).
 * None of these sentences is stored beside an option: each is worked out from
 * the numbers in it, so a new item cannot ship without one, and none can name
 * the key by accident. `slips.test.ts` holds both.
 */

import {
  countElectrons,
  firstOutOfOrder,
  formatQuantum,
  rafeindir,
  readSubshells,
  type WrittenSubshell,
} from './electrons';

// --- Stig 1: a combination of quantum numbers ---

export interface QuantumCombination {
  l: number;
  ml: number;
  ms: number;
}

export type QuantumRule = 'l' | 'ml' | 'ms';

/**
 * Which of the three rules a combination (l, mₗ, mₛ) breaks for this n, or
 * `null` where it breaks none. The three rules are the whole of Stig 1: l from
 * 0 to n − 1, mₗ from −l to +l, mₛ either +½ or −½.
 */
export function brokenRule(n: number, { l, ml, ms }: QuantumCombination): QuantumRule | null {
  if (l < 0 || l > n - 1) return 'l';
  if (Math.abs(ml) > l) return 'ml';
  if (Math.abs(ms) !== 0.5) return 'ms';
  return null;
}

/**
 * The rule a combination breaks, said of its own numbers: for the verdict that
 * prints the answer. `null` where the combination is valid.
 */
export function quantumSlip(n: number, combination: QuantumCombination): string | null {
  const { l, ml, ms } = combination;
  switch (brokenRule(n, combination)) {
    case 'l':
      return `l = ${l} er ógilt þegar n = ${n}: l nær mest upp í n − 1.`;
    case 'ml':
      return l === 0
        ? `mₗ = ${formatQuantum(ml)} er ógilt þegar l = 0: þá er mₗ aðeins 0.`
        : `mₗ = ${formatQuantum(ml)} er ógilt þegar l = ${l}: mₗ nær frá −${l} til +${l}.`;
    case 'ms':
      return `mₛ = ${formatQuantum(ms)} er ógilt: mₛ er annaðhvort +½ eða −½.`;
    default:
      return null;
  }
}

const RULE_TEXT: Record<QuantumRule, string> = {
  l: 'regluna um l: l nær mest upp í n − 1.',
  ml: 'regluna um mₗ: mₗ nær frá −l til +l.',
  ms: 'regluna um mₛ: mₛ er annaðhvort +½ eða −½.',
};
const BREAKERS = [
  '',
  'Ein samsetning sem þú valdir brýtur',
  'Tvær samsetningar sem þú valdir brjóta',
  'Þrjár samsetningar sem þú valdir brjóta',
  'Fjórar samsetningar sem þú valdir brjóta',
];

/**
 * For a first wrong try: which rules the ticked combinations break and how
 * many break each, without saying which combination. An option is either
 * ticked or not, so pointing at a wrong tick would be the answer; naming the
 * rule sends the student back to check the ticks against it.
 */
export function brokenRuleLines(n: number, ticked: readonly QuantumCombination[]): string[] {
  return (['l', 'ml', 'ms'] as const).flatMap((rule) => {
    const count = ticked.filter((combination) => brokenRule(n, combination) === rule).length;
    if (count === 0) return [];
    const who = BREAKERS[count] ?? `${count} samsetningar sem þú valdir brjóta`;
    return [`${who} ${RULE_TEXT[rule]}`];
  });
}

/** A combination is valid when it breaks no rule. */
export const isValidCombination = (n: number, combination: QuantumCombination) =>
  brokenRule(n, combination) === null;

/** A combination as the options print it: `l = 1, mₗ = −1, mₛ = +½`. */
export const combinationText = ({ l, ml, ms }: QuantumCombination) =>
  `l = ${l}, mₗ = ${formatQuantum(ml)}, mₛ = ${formatQuantum(ms, { signed: true })}`;

const MISSING = [
  '',
  'eina gilda samsetningu',
  'tvær gildar samsetningar',
  'þrjár gildar samsetningar',
];

/**
 * How many valid combinations were left unticked, without saying which: naming
 * them would be the answer. `onlyMissing` is the case where everything ticked
 * was valid.
 */
export function missingLine(missed: number, onlyMissing: boolean): string {
  const what = MISSING[missed] ?? `${missed} gildar samsetningar`;
  return onlyMissing
    ? `Allt sem þú valdir er gilt, en það vantar ${what}.`
    : `Það vantar líka ${what}.`;
}

// --- Stig 2: a typed electron configuration ---

const CAPACITY: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 };
const capacityOf = (s: WrittenSubshell) => CAPACITY[s.subshell[1]];

/**
 * What is wrong with a configuration a student typed, most specific first: a
 * subshell written twice, one holding more than it can, the wrong number of
 * electrons, the right subshells in the wrong order, and last the right count
 * in the wrong subshells. The text must be readable (`readSubshells`); the
 * level asks again, without using up a try, where it is not.
 */
export function configSlip(typed: string, correct: string): string {
  const mine = readSubshells(typed) ?? [];
  const twice = mine.find((s, i) => mine.findIndex((t) => t.subshell === s.subshell) < i);
  if (twice)
    return `Þú skrifaðir ${twice.subshell} tvisvar. Hvert undirhvolf er skrifað einu sinni.`;
  const over = mine.find((s) => s.electrons > capacityOf(s));
  if (over) return `${over.subshell}-undirhvolfið rúmar mest ${capacityOf(over)} rafeindir.`;

  const mineCount = countElectrons(typed);
  const rightCount = countElectrons(correct);
  if (mineCount !== null && rightCount !== null && mineCount !== rightCount) {
    const diff = rightCount - mineCount;
    return diff > 0
      ? `Þig vantar ${diff} ${rafeindir(diff)} (heild: ${mineCount}, ætti að vera ${rightCount}).`
      : `Þú ert með ${-diff} ${rafeindir(-diff)} aukalega (heild: ${mineCount}, ætti að vera ${rightCount}).`;
  }

  const order = firstOutOfOrder(typed, correct);
  if (order) {
    return `Réttar rafeindir, en skrifaðu í Aufbau-röð: ${order[0]} fyllist á undan ${order[1]}.`;
  }
  return 'Rafeindirnar eru rétt taldar, en ekki í réttum undirhvolfum. Hvert undirhvolf fyllist alveg áður en það næsta í Aufbau-röðinni byrjar.';
}

/** Said in place of a verdict where the text typed is not a configuration at all. */
export function unreadableConfig(typed: string): string {
  return typed.includes('[')
    ? 'Skrifaðu alla rafeindaskipanina frá 1s, án eðalgasstyttingar.'
    : 'Leikurinn les þetta ekki sem rafeindaskipan. Skrifaðu hvert undirhvolf með fjölda rafeinda og bil á milli, t.d. 1s2 2s2 2p1 (bór).';
}

// --- Stig 3: a noble-gas shorthand chosen from four ---

const NOBLE_Z: Record<string, number> = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54 };

/** Said only where no rule below applies. `slips.test.ts` fails if any option reaches it. */
export const SHORTHAND_FALLBACK =
  'Berðu skipanina saman við Aufbau-röðina, undirhvolf fyrir undirhvolf.';

/**
 * What is wrong with a shorthand that is not the element's, most specific
 * first. Each wrong option in the data is one of these slips: the noble gas
 * after the element, a subshell overfilled, the wrong number of electrons, a
 * noble gas further back than the nearest, d left unfilled before p, the
 * regular Aufbau filling on an exception, an empty s, a half-filled s.
 */
export function shorthandSlip(
  option: string,
  element: { atomicNumber: number; isException: boolean }
): string {
  const core = /^\[(\w+)\]/.exec(option)?.[1] ?? '';
  const coreZ = NOBLE_Z[core] ?? 0;
  const subshells = readSubshells(option.replace(/^\[\w+\]\s*/, '')) ?? [];
  const z = element.atomicNumber;

  if (coreZ > z) {
    return `[${core}] er eðalgasið á eftir frumefninu í lotukerfinu. Styttingin byrjar á eðalgasinu á undan því.`;
  }
  const over = subshells.find((s) => s.electrons > capacityOf(s));
  if (over) return `${over.subshell}-undirhvolf rúmar mest ${capacityOf(over)} rafeindir.`;
  const total = coreZ + subshells.reduce((sum, s) => sum + s.electrons, 0);
  if (total !== z) {
    return `Rafeindafjöldinn hér er ${total}, en frumefnið hefur ${z} ${rafeindir(z)}.`;
  }
  const nearest = Math.max(...Object.values(NOBLE_Z).filter((noble) => noble < z));
  if (coreZ < nearest) {
    return 'Rafeindirnar eru rétt taldar, en styttingin byrjar á eðalgasinu næst á undan frumefninu.';
  }

  // The outermost subshell of each kind written after the core.
  const last = (type: string) => [...subshells].reverse().find((s) => s.subshell[1] === type);
  const s = last('s');
  const d = last('d');
  const p = last('p');
  if (d && p && d.electrons < capacityOf(d)) {
    return `${d.subshell} fyllist alveg áður en ${p.subshell} byrjar að fyllast.`;
  }
  if (element.isException && s?.electrons === 2 && d && !p) {
    return 'Þetta gefur Aufbau-röðin, en frumefnið er ein af undantekningunum.';
  }
  const after = d ?? p;
  if (!s && after) {
    const outerS = `${Number(after.subshell[0]) + (d ? 1 : 0)}s`;
    return `Hér er ${outerS} tómt, en rafeindir fara í ${outerS} á undan ${after.subshell}.`;
  }
  if (s && d && s.electrons < 2) {
    return `${s.subshell} fyllist alveg áður en ${d.subshell} byrjar að fyllast.`;
  }
  return SHORTHAND_FALLBACK;
}
