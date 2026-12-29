/**
 * One item of a counted section, as data. `ItemPractice` shows every kind the same way
 * (`docs/game-ux-standard.md`): a first wrong verdict prints the item's `slip`, which says what
 * is wrong with the student's own answer and never the answer, and the second prints the answer.
 *
 * In every sentence, braces keep what is inside them on one line (`{490 kJ/mól}`).
 */
interface ItemBase {
  id: string;
  /** The question. */
  prompt: string;
  /** What the student is given to answer it with. */
  given?: string;
  hint?: string;
}

export interface Choice {
  id: string;
  text: string;
  correct?: boolean;
  /** Why it is right, or what is wrong with it. A wrong one never names the right one. */
  why: string;
}

export interface ChoiceItem extends ItemBase {
  kind: 'choice';
  options: readonly Choice[];
  /** The options keep their order: lines with letters read best as A, B, C, D. */
  inOrder?: true;
}

export interface NumberField {
  label: string;
  /** Stands after the field: a unit, or what the count is multiplied by. */
  unit?: string;
  /** Stands before it: `+`. */
  prefix?: string;
  answer: number;
}

export interface NumberItem extends ItemBase {
  kind: 'number';
  fields: readonly NumberField[];
  /** How far off an answer may be. Printed beside the fields when it is not zero. */
  tolerance: number;
  /** What is wrong with these entries. */
  slip: (entries: readonly number[]) => string;
  /** The working, once the answer is out. */
  worked: string;
}

export interface OrderItem extends ItemBase {
  kind: 'order';
  /** What stands first and last, after `Ýttu fyrst á` and `síðast á`: `það minnsta`. */
  first: string;
  last: string;
  /** In the order they are listed on screen. */
  things: readonly string[];
  /** In the right order. */
  order: readonly string[];
  slip: (order: readonly string[]) => string;
  worked: string;
}

export interface PlotItem extends ItemBase {
  kind: 'plot';
  /** Which method the points are for. */
  line: 'simple' | 'slater';
  /** The elements to place, by sætistala. */
  open: readonly number[];
  /** The elements already on the graph. */
  drawn: readonly number[];
  slip: (points: Readonly<Record<number, number>>) => string;
  worked: string;
}

export type Item = ChoiceItem | NumberItem | OrderItem | PlotItem;

/** Entries are compared to four decimals, so that 2,2 is 2,2 whatever the arithmetic left. */
const round4 = (value: number) => Math.round(value * 1e4) / 1e4;

export const within = (value: number, answer: number, tolerance: number): boolean =>
  round4(Math.abs(value - answer)) <= tolerance;

export const numbersRight = (item: NumberItem, entries: readonly number[]): boolean =>
  item.fields.every((field, i) => within(entries[i], field.answer, item.tolerance));

export const orderRight = (item: OrderItem, order: readonly string[]): boolean =>
  item.order.length === order.length && item.order.every((thing, i) => thing === order[i]);
