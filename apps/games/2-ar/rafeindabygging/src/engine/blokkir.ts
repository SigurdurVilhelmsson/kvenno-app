/**
 * Blokkir lotukerfisins: a configuration read off the periodic table and a square found from a
 * configuration. Every number, answer and slip is worked out from Z with the shared engine, so
 * the data holds which elements are asked about and nothing of their answers.
 */

import { capitalName, elementAt, PERIODIC_TABLE, type Block } from '@shared/data/periodic-table';
import {
  atomConfig,
  BLOCKS,
  capacity,
  coreOf,
  FILLING,
  isException,
  outerConfig,
  regularConfig,
  subshellName,
  subshellText,
  type Subshell,
} from '@shared/engine/electrons';

import { rafeindir, readSubshells, type WrittenSubshell } from '../utils/electrons';

export { atomConfig, coreOf, isException, outerConfig };

/** `[Xe] 6s² 4f⁴`, from the noble gas before the element, for a noble gas too. */
export function shortForm(z: number, config: readonly Subshell[] = atomConfig(z)): string {
  const core = coreOf(z);
  const rest = outerConfig(z, config).map(subshellText);
  return [...(core ? [`[${core.symbol}]`] : []), ...rest].join(' ');
}

/** Marked for `Unbroken`, so a sentence never breaks inside a configuration. */
const keep = (text: string) => `{${text}}`;

/** What the Aufbau order alone would give. */
export const regularForm = (z: number): string => shortForm(z, regularConfig(z));

/** The subshell the element's block fills: `4f` for neódýmíum. */
export function ownSubshell(z: number): string {
  const { block, period } = elementAt(z);
  const l = BLOCKS.indexOf(block);
  return subshellName({ n: period - Math.max(0, l - 1), l });
}

/** The squares from the one after the noble gas to the element's own: one for each electron. */
export function pathTo(z: number): number[] {
  const from = coreOf(z)?.z ?? 0;
  return Array.from({ length: z - from }, (_, i) => from + i + 1);
}

/** How many squares of the path are in each block, in the order it goes through them. */
export function pathBlocks(z: number): { block: Block; squares: number }[] {
  const out: { block: Block; squares: number }[] = [];
  for (const step of pathTo(z)) {
    const { block } = elementAt(step);
    const last = out.at(-1);
    if (last?.block === block) last.squares += 1;
    else out.push({ block, squares: 1 });
  }
  return out;
}

const list = (parts: readonly string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} og ${parts.at(-1)}`;

/** `2 reitir í s-blokk, 14 í f-blokk og 6 í d-blokk`, marked for `Unbroken`. */
export function pathText(z: number): string {
  return list(
    pathBlocks(z).map(({ block, squares }, i) =>
      i === 0
        ? `${squares} ${squares === 1 ? 'reitur' : 'reitir'} {í ${block}-blokk}`
        : `{${squares} í ${block}-blokk}`
    )
  );
}

// --- Writing the short form ---

export interface Written {
  /** The noble gas in the bracket, typed or picked. */
  core: string | null;
  /** What follows it, or `null` where the text cannot be read. */
  subshells: WrittenSubshell[] | null;
}

/** The answer as typed. A bracket in the field counts before the one picked over it. */
export function readWritten(text: string, picked: string | null): Written {
  const bracket = /^\s*\[\s*([a-z]{1,2})\s*\]/i.exec(text);
  const typed = bracket ? bracket[1][0].toUpperCase() + bracket[1].slice(1).toLowerCase() : null;
  const rest = bracket ? text.slice(bracket[0].length) : text;
  return { core: typed ?? picked, subshells: readSubshells(rest) };
}

const toWritten = (subs: readonly Subshell[]): WrittenSubshell[] =>
  subs.map((s) => ({ subshell: subshellName(s), electrons: s.e }));

/** The same subshells with the same electrons, in whatever order they were written. */
function same(a: readonly WrittenSubshell[], b: readonly WrittenSubshell[]): boolean {
  const key = (list_: readonly WrittenSubshell[]) =>
    list_
      .map((s) => `${s.subshell}${s.electrons}`)
      .sort()
      .join(' ');
  return key(a) === key(b);
}

/** Brown writes `6s² 4f⁴` and other books `4f⁴ 6s²`, so any order of the subshells is right. */
export function isWrittenRight({ core, subshells }: Written, z: number): boolean {
  return (
    subshells !== null && core === coreOf(z)?.symbol && same(subshells, toWritten(outerConfig(z)))
  );
}

/** How many subshells fill in each period: s and p, then d from the fourth and f from the sixth. */
const PERIOD_SUBSHELLS: Record<number, number> = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 4 };

/** Squares across a block, which is what its subshell holds: 2, 6, 10 and 14. */
export const CAPACITY = Object.fromEntries(BLOCKS.map((block, l) => [block, capacity(l)]));
const LOWER_N: Record<Block, string> = {
  s: 'sú sama og númer lotunnar',
  p: 'sú sama og númer lotunnar',
  d: 'einum lægri en númer lotunnar',
  f: 'tveimur lægri en númer lotunnar',
};

/** `Neódýmíum (Nd)`. */
export const own = (z: number): string => `${capitalName(elementAt(z))} (${elementAt(z).symbol})`;

/** `Neódýmíum (Nd) hefur skipanina [Xe] 6s² 4f⁴.` */
export const hasForm = (z: number): string => `${own(z)} hefur skipanina ${keep(shortForm(z))}.`;

/** What is wrong with a short form a student wrote, said of what they wrote, never the answer. */
export function writtenSlip({ core, subshells }: Written, z: number): string {
  const mine = subshells ?? [];
  const right = coreOf(z);
  if (!right) throw new Error(`Z = ${z} has no short form`);
  const coreZ = PERIODIC_TABLE.find((e) => e.symbol === core)?.z ?? 0;

  if (coreZ > z) {
    return `[${core}] er á eftir frumefninu í lotukerfinu. Þéttaða formið byrjar á eðalgasinu á undan því.`;
  }
  if (core !== right.symbol) {
    return `[${core}] er ekki eðalgasið næst á undan frumefninu. Rétta eðalgasið er síðast í lotunni fyrir ofan.`;
  }
  const twice = mine.find((s, i) => mine.findIndex((t) => t.subshell === s.subshell) < i);
  if (twice) {
    return `Þú skrifaðir ${twice.subshell} tvisvar. Hvert undirhvolf er skrifað einu sinni.`;
  }
  const over = mine.find((s) => s.electrons > CAPACITY[s.subshell[1]]);
  if (over) return `${over.subshell} rúmar mest ${CAPACITY[over.subshell[1]]} rafeindir.`;

  // A subshell the noble gas already holds, or of another shell than the one the block fills in
  // this period: 5d for 4d.
  const { period } = elementAt(z);
  const names = FILLING.map(([n, l]) => subshellName({ n, l }));
  const from = names.indexOf(`${period}s`);
  const inPeriod = names.slice(from, from + PERIOD_SUBSHELLS[period]);
  const stray = mine.find((s) => !inPeriod.includes(s.subshell));
  if (stray && names.indexOf(stray.subshell) < from) {
    return `[${core}] stendur þegar fyrir ${stray.subshell}. Skrifaðu aðeins rafeindirnar sem bætast við.`;
  }
  if (stray) {
    const block = stray.subshell[1] as Block;
    return `${stray.subshell} er ekki að fyllast í ${period}. lotu. Talan fyrir framan ${block} er ${LOWER_N[block]}.`;
  }

  const total = right.z + mine.reduce((sum, s) => sum + s.electrons, 0);
  if (total !== z) {
    const skippedF = z - total === 14 && !mine.some((s) => s.subshell[1] === 'f');
    return `Rafeindirnar eru ${total} hjá þér með þeim sem ${right.symbol} hefur, en frumefnið hefur ${z} ${rafeindir(z)}.${
      skippedF ? ' Eru allir reitirnir taldir, líka í röðunum tveimur neðst?' : ''
    }`;
  }

  if (isException(z)) {
    if (same(mine, toWritten(outerConfig(z, regularConfig(z))))) {
      return 'Þetta gefur reglan, en frumefnið er ein af undantekningunum.';
    }
    return 'Rafeindirnar eru rétt taldar, en þær skiptast ekki svona á milli undirhvolfanna.';
  }

  // The right count in the wrong places: the first subshell left short while a later one has some.
  const held = (name: string) => mine.find((s) => s.subshell === name)?.electrons ?? 0;
  const short = inPeriod.find((name) => held(name) < CAPACITY[name[1]]) ?? inPeriod[0];
  const later = inPeriod.slice(inPeriod.indexOf(short) + 1).find((name) => held(name) > 0);
  return `${short} fyllist alveg áður en rafeind fer í ${later}.`;
}

/** Said in place of a verdict where there is nothing to mark yet; no try is used. */
export function unreadableWritten({ core, subshells }: Written): string | null {
  if (subshells === null) {
    return 'Þetta er ekki hægt að lesa sem rafeindaskipan. Skrifaðu undirhvolf og fjölda rafeinda, með bili á milli, t.d. 4s2 3d7.';
  }
  if (core === null) return 'Veldu eðalgasið sem þéttaða formið byrjar á.';
  return null;
}

// --- The walk ---

/**
 * How much of a block the squares visited show: nothing, that it is there, or its width too,
 * once its first and its last square have been found, in whatever periods.
 */
export function blockSeen(visited: ReadonlySet<number>, block: Block): 'no' | 'some' | 'width' {
  const places = new Set(
    [...visited].map(elementAt).flatMap((e) => (e.block === block ? [e.inBlock] : []))
  );
  if (places.size === 0) return 'no';
  return places.has(1) && places.has(CAPACITY[block]) ? 'width' : 'some';
}

// --- Finding the square ---

/** The valence electrons as a pattern names them: ns and np, ns and (n − 1)d, or all in f. */
export function valenceForm(z: number): Subshell[] {
  const outer = outerConfig(z);
  const n = Math.max(...outer.map((s) => s.n));
  // A filled d under p electrons, and a filled f under d electrons, are core electrons.
  if (outer.some((s) => s.l === 1)) return outer.filter((s) => s.n === n);
  return outer.filter((s) => s.l !== 3 || s.e < capacity(3) || !outer.some((d) => d.l === 2));
}

/** A pattern of valence electrons: `ns² np⁴` is `{ s: 2, p: 4 }`. */
export type Pattern = Partial<Record<Block, number>>;

/** Every element whose valence electrons fit a pattern. */
export function fitting(pattern: Pattern): number[] {
  return PERIODIC_TABLE.filter(({ z }) => {
    const mine = valenceForm(z);
    return (
      mine.length === Object.keys(pattern).length && mine.every((s) => pattern[BLOCKS[s.l]] === s.e)
    );
  }).map(({ z }) => z);
}

/** What a wrongly picked element has, and where it parts from the configuration asked about. */
export function pickedSlip(picked: number, z: number): string {
  const [mine, right] = [elementAt(picked), elementAt(z)];
  const has = hasForm(picked);
  if (mine.period !== right.period) {
    return `${has} Eðalgasið í hornklofanum er síðast í lotunni á undan frumefninu.`;
  }
  if (mine.block !== right.block) {
    return `${has} Undirhvolfið sem fyllist síðast segir í hvaða blokk frumefnið er.`;
  }
  return `${has} Lotan og blokkin eru réttar, en ekki sætið í blokkinni.`;
}

/** What the valence electrons of an element that does not fit the pattern are. */
export function patternSlip(picked: number): string {
  const text = valenceForm(picked).map(subshellText).join(' ');
  return `Gildisrafeindir ${elementAt(picked).symbol} eru ${keep(text)}. Berðu þær saman við mynstrið.`;
}

/** `O, S, Se, Te, Po og Lv`. */
export const symbolList = (zs: readonly number[]): string =>
  list(zs.map((z) => elementAt(z).symbol));
