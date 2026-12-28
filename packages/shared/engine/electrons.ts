/**
 * Electron configurations of all the elements and their ions, worked out from Z.
 *
 * Nothing is stored per element but the exceptions. A configuration is built by the Aufbau order,
 * and an ion is made from its atom: electrons leave from the highest n first, and within it from
 * the highest l, which is the book's rule (ch. 6, m68734) for both cases. A main-group atom loses
 * the electrons it gained last, a transition metal loses ns before (n − 1)d. Electrons an anion
 * gains go in by Aufbau order.
 *
 * Moved here from Rafeindabygging's `engine/gildi.ts` on 2026-12-28, when that game went past
 * krypton and EFNA3RL05's games needed the same configurations.
 */

import type { Block } from '../data/periodic-table';

export interface Subshell {
  n: number;
  l: number;
  /** Electrons in it. */
  e: number;
}

export const BLOCKS: readonly Block[] = ['s', 'p', 'd', 'f'];

/** How many electrons a subshell holds: 2, 6, 10 and 14. */
export const capacity = (l: number): number => 2 * (2 * l + 1);

/** The Aufbau order, by n + l and then by n: 1s 2s 2p 3s 3p 4s 3d … 6s 4f 5d 6p 7s 5f 6d 7p. */
export const FILLING: readonly (readonly [n: number, l: number])[] = Array.from(
  { length: 8 },
  (_, i) => i + 1
).flatMap((sum) =>
  Array.from({ length: 4 }, (_, l) => l)
    .reverse()
    .map((l) => [sum - l, l] as const)
    .filter(([n, l]) => n > l && n <= 7)
);

const MAX_Z = 118;

/**
 * The atoms whose measured ground state is not the one the Aufbau order gives, as the electrons
 * after the noble gas. All but curium are the ones in the Icelandic book's figure of the periodic
 * table with configurations (ch. 6, m68734).
 *
 * Three rows of that figure are left out or changed, because it disagrees with Brown and with
 * NIST's table of ground states, which agree with each other: Tc is 5s² 4d⁵ and Bk is 7s² 5f⁹,
 * both regular, and Cm is 7s² 5f⁷ 6d¹ (the figure prints 5f⁹, one too many for its Z). The
 * figure has nothing past Rg, and what is said of those elements is calculated and not measured,
 * so they follow the order here. **Never ask a student for one in `UNSETTLED`.**
 */
const EXCEPTIONS: Readonly<Record<number, string>> = {
  24: '4s1 3d5',
  29: '4s1 3d10',
  41: '5s1 4d4',
  42: '5s1 4d5',
  44: '5s1 4d7',
  45: '5s1 4d8',
  46: '4d10',
  47: '5s1 4d10',
  57: '6s2 5d1',
  58: '6s2 4f1 5d1',
  64: '6s2 4f7 5d1',
  78: '6s1 4f14 5d9',
  79: '6s1 4f14 5d10',
  89: '7s2 6d1',
  90: '7s2 6d2',
  91: '7s2 5f2 6d1',
  92: '7s2 5f3 6d1',
  93: '7s2 5f4 6d1',
  96: '7s2 5f7 6d1',
};

/** Elements on which the course's books disagree, or whose configuration has not been measured. */
export const UNSETTLED: ReadonlySet<number> = new Set([
  43,
  96,
  97,
  ...Array.from({ length: MAX_Z - 102 }, (_, i) => 103 + i),
]);

const parse = (text: string): Subshell[] =>
  text.split(' ').map((part) => ({
    n: Number(part[0]),
    l: BLOCKS.indexOf(part[1] as Block),
    e: Number(part.slice(2)),
  }));

const order = (s: Subshell) => FILLING.findIndex(([n, l]) => n === s.n && l === s.l);
const sorted = (subs: readonly Subshell[]) => [...subs].sort((a, b) => order(a) - order(b));

function fill(subs: readonly Subshell[], electrons: number): Subshell[] {
  const out = subs.map((s) => ({ ...s }));
  let left = electrons;
  for (const [n, l] of FILLING) {
    if (left === 0) break;
    let sub = out.find((s) => s.n === n && s.l === l);
    if (!sub) {
      sub = { n, l, e: 0 };
      out.push(sub);
    }
    const take = Math.min(capacity(l) - sub.e, left);
    sub.e += take;
    left -= take;
  }
  if (left > 0) throw new Error(`more than ${MAX_Z} electrons`);
  return sorted(out.filter((s) => s.e > 0));
}

function checkZ(z: number) {
  if (!Number.isInteger(z) || z < 1 || z > MAX_Z) throw new Error(`Z = ${z} is outside 1–${MAX_Z}`);
}

/** Whether the atom breaks the Aufbau order. */
export const isException = (z: number): boolean => z in EXCEPTIONS;

/** What the Aufbau order alone gives, which is wrong for an exception. */
export function regularConfig(z: number): Subshell[] {
  checkZ(z);
  return fill([], z);
}

const NOBLE: readonly (readonly [number, string])[] = [
  [86, 'Rn'],
  [54, 'Xe'],
  [36, 'Kr'],
  [18, 'Ar'],
  [10, 'Ne'],
  [2, 'He'],
];

/** The noble gases an electron configuration may start from, from the lightest. */
export const NOBLE_GASES: readonly { z: number; symbol: string }[] = [...NOBLE]
  .reverse()
  .map(([z, symbol]) => ({ z, symbol }));

/** The noble gas before the element, which its short form starts from; `null` for H and He. */
export function coreOf(z: number): { z: number; symbol: string } | null {
  const found = NOBLE.find(([noble]) => noble < z);
  return found ? { z: found[0], symbol: found[1] } : null;
}

/** The ground-state configuration of a neutral atom. */
export function atomConfig(z: number): Subshell[] {
  checkZ(z);
  const exception = EXCEPTIONS[z];
  if (!exception) return fill([], z);
  return sorted([...fill([], coreOf(z)?.z ?? 0), ...parse(exception)]);
}

/** The electrons after the noble gas: what stands outside the bracket in the short form. */
export function outerConfig(z: number, config: readonly Subshell[] = atomConfig(z)): Subshell[] {
  const core = coreOf(z);
  if (!core) return [...config];
  const inside = fill([], core.z);
  return config.filter((s) => !inside.some((c) => c.n === s.n && c.l === s.l));
}

/** The configuration of the ion of charge `charge` made from atom Z. */
export function ionConfig(z: number, charge: number): Subshell[] {
  const atom = atomConfig(z);
  if (charge < 0) return fill(atom, -charge);
  const out = atom.map((s) => ({ ...s }));
  for (let i = 0; i < charge; i++) {
    const from = out.filter((s) => s.e > 0).sort((a, b) => b.n - a.n || b.l - a.l)[0];
    if (!from) throw new Error(`Z = ${z} has fewer than ${charge} electrons`);
    from.e -= 1;
  }
  return sorted(out.filter((s) => s.e > 0));
}

const SUP: Readonly<Record<string, string>> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
};
export const superscript = (text: string): string => [...text].map((c) => SUP[c] ?? c).join('');

/** `4f`, the subshell without its electrons. */
export const subshellName = (s: Pick<Subshell, 'n' | 'l'>): string => `${s.n}${BLOCKS[s.l]}`;

export const subshellText = (s: Subshell): string =>
  `${subshellName(s)}${superscript(String(s.e))}`;

/** Every subshell written out, in filling order: `1s² 2s² 2p⁶`. */
export function fullText(subs: readonly Subshell[]): string {
  return sorted(subs).map(subshellText).join(' ');
}

/**
 * The noble-gas shorthand: the largest noble gas whose every subshell the configuration holds
 * full, then the rest in filling order. An ion with a noble gas's electrons is that gas alone,
 * so Cl⁻ is `[Ar]` and Na⁺ is `[Ne]`.
 */
export function shorthand(subs: readonly Subshell[]): string {
  for (const [z, symbol] of NOBLE) {
    const core = fill([], z);
    const held = core.every((c) => subs.some((s) => s.n === c.n && s.l === c.l && s.e === c.e));
    if (!held) continue;
    const rest = sorted(subs).filter((s) => !core.some((c) => c.n === s.n && c.l === s.l));
    return [`[${symbol}]`, ...rest.map(subshellText)].join(' ');
  }
  return fullText(subs);
}
