import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { nameMolecule, numberingsOf, partsWith } from '@shared/engine/iupac';
import type { Molecule } from '@shared/engine/molecule';

import { PRACTICES, type PracticeId } from '../data/naming-practice';
import { chipLabel, hasNumbers, trayFor } from '../utils/nameSlots';

/**
 * How one molecule of a naming practice is answered right, worked out from its structure
 * as the screen works it out: for tests that play the screen. Nothing here is typed in.
 */
export interface Solution {
  name: string;
  /** The carbons to mark in step 1. */
  parent: number[];
  /** The carbons to press in step 2, in order; empty where the step is skipped. */
  taps: number[];
  /** The label of the right chip of each slot, from left to right. */
  chips: string[];
  /** The labels of every chip each slot offers. */
  offered: string[][];
  /** A chain end, or a ring carbon and its neighbour, that numbers the molecule wrong. */
  wrongTaps: number[] | null;
  ring: boolean;
}

export function solve(mol: Molecule): Solution {
  const named = nameMolecule(mol);
  const parent = named.parents[0];
  const orders = numberingsOf(mol, parent);
  const order = orders[0];
  const ring = parent.kind === 'ring';
  const numbered = hasNumbers(named.parts);
  const tray = trayFor(mol, parent, partsWith(mol, parent, order));
  const key = (taps: number[]) => taps.join(',');
  const right = new Set(orders.map((o) => key(ring ? [o[0], o[1]] : [o[0]])));
  const candidates: number[][] = ring
    ? parent.atoms.flatMap((first, i) => [
        [first, parent.atoms[(i + 1) % parent.atoms.length]],
        [first, parent.atoms[(i + parent.atoms.length - 1) % parent.atoms.length]],
      ])
    : [[parent.atoms[0]], [parent.atoms[parent.atoms.length - 1]]];
  return {
    name: named.name,
    parent: [...parent.atoms],
    taps: numbered ? (ring ? [order[0], order[1]] : [order[0]]) : [],
    chips: tray.slots.map((slot) => chipLabel(slot.right)),
    offered: tray.chips.map((chips) => chips.map(chipLabel)),
    wrongTaps: numbered ? (candidates.find((taps) => !right.has(key(taps))) ?? null) : null,
    ring,
  };
}

export const solutions = (id: PracticeId): Solution[] => PRACTICES[id].molecules.map(solve);

/* ------------------------------------------------------------------------------------ */
/* The screen played through its real buttons                                             */
/* ------------------------------------------------------------------------------------ */

// The clock every double-tap guard reads.
const state = { clock: 1000 };

/** Call once in a test file: a clock the test moves, and a page that does not scroll. */
export function setUpNamePlay(): void {
  beforeEach(() => {
    state.clock = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => state.clock);
    // jsdom has no layout and no scrolling.
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });
}

/** Lets `ms` pass on the clock the guards read. */
export const wait = (ms: number): void => {
  state.clock += ms;
};

/** A deliberate press: well past every guard. */
export const press = (name: string | RegExp): void => {
  wait(1000);
  fireEvent.click(screen.getByRole('button', { name }));
};
export const button = (name: string) =>
  screen.queryByRole('button', { name }) as HTMLButtonElement | null;
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });

/** A carbon of the drawing: a button where it can be pressed, a mark where it cannot. */
export const atom = (id: number) => document.querySelector<HTMLElement>(`[data-atom="${id}"]`)!;
export const tapAtom = (id: number) => fireEvent.click(atom(id));

/** The slot of the name at `index`, while the name can still be changed. */
export const slot = (index: number) =>
  document.querySelector<HTMLButtonElement>(`[data-slot="${index}"]`);
/** The chips of the slot that is open, or null once the name is whole. */
export const chips = () => screen.queryByRole('group', { name: /^Hluti \d+ af \d+: / });
export const tray = () => screen.getByRole('group', { name: 'Hlutar nafnsins' });
/** The name as the tray reads it out. */
export const nameNow = () =>
  within(tray())
    .getByRole('status')
    .textContent!.replace(/^Nafnið núna: /, '');

export function predict(label: string): void {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
}

/** Answers a prediction that stands before the next molecule, where there is one. */
export function passPrediction(): void {
  if (!button('Sjá hvað gerist')) return;
  // Nothing here is counted, so the first option does as well as any.
  fireEvent.click(screen.getAllByRole('radio')[0]);
  press('Sjá hvað gerist');
  press('Áfram');
}

/** Step 1: marks the carbons and checks. */
export function markParent(solution: Solution, atoms: readonly number[] = solution.parent): void {
  for (const id of atoms) tapAtom(id);
  press('Athuga');
}

/** Step 2: presses carbon 1 (and on a ring carbon 2) and checks. Nothing where it is skipped. */
export function numberIt(solution: Solution, taps: readonly number[] = solution.taps): void {
  if (taps.length === 0) return;
  for (const id of taps) tapAtom(id);
  press('Athuga');
}

/** Step 3: fills the open slots from the left with the chips labelled `labels`. */
export function pickChips(labels: readonly string[]): void {
  for (const label of labels) {
    fireEvent.click(within(chips()!).getByRole('button', { name: label }));
  }
}

/** Opens the slot at `index` again and picks the chip labelled `label` there. */
export function repick(index: number, label: string): void {
  fireEvent.click(slot(index)!);
  fireEvent.click(within(chips()!).getByRole('button', { name: label }));
}

/** A chip of the slot at `index` that is offered and is not the right one. */
export const wrongChip = (solution: Solution, index: number): string =>
  solution.offered[index].find((label) => label !== solution.chips[index])!;

/** Step 3: picks the right name, or the right name with the slots in `change` swapped. */
export function pickName(solution: Solution, change: Record<number, string> = {}): void {
  pickChips(solution.chips.map((label, index) => change[index] ?? label));
  press('Athuga');
}

/** One molecule answered right at every step. */
export function playItem(solution: Solution): void {
  markParent(solution);
  numberIt(solution);
  pickName(solution);
}

/** Plays every molecule from `from` on without a slip, through to the result. */
export function finish(run: readonly Solution[], from = 0): void {
  run.slice(from).forEach((solution, i) => {
    passPrediction();
    playItem(solution);
    press(from + i === run.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
  });
}
