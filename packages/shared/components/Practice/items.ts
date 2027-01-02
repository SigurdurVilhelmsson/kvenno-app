import { formatDecimal, printDecimal } from '../../utils/numbers';
import { formatScientific } from '../../utils/scientific';

/**
 * One item of a counted section, as data. `ItemPractice` shows every kind the same way
 * (`docs/game-ux-standard.md`): a first wrong verdict prints the item's `slip`, which says what
 * is wrong with the student's own answer and never the answer, and the second prints the answer.
 *
 * Written for `3-ar/lotubundnir-eiginleikar` and shared since `3-ar/galvaniker`, because every
 * game for the elective EFNA3RL05 poses the same kinds of item.
 *
 * In every sentence, braces keep what is inside them on one line (`{490 kJ/mól}`).
 */
interface ItemBase {
  id: string;
  /** The question. */
  prompt: string;
  /** What the student is given to answer it with, one paragraph a line. */
  given?: string;
  hint?: string;
  /**
   * The same task with other numbers, for the runs after the first (`useVersions`). Each is a whole
   * item of its own, with its own id, answer, slips and working.
   */
  versions?: readonly PracticeItem[];
}

export interface ItemChoice {
  id: string;
  text: string;
  correct?: boolean;
  /** Why it is right, or what is wrong with it. A wrong one never names the right one. */
  why: string;
}

export interface ChoiceItem extends ItemBase {
  kind: 'choice';
  options: readonly ItemChoice[];
  /** The options keep their order: lines with letters read best as A, B, C, D. */
  inOrder?: true;
}

/** Every option that applies is to be chosen. */
export interface SeveralItem extends ItemBase {
  kind: 'several';
  /** The `why` of a right one says what makes it belong; of a wrong one, why it does not. */
  options: readonly ItemChoice[];
  /** What a student who chose only right ones, but not all, is told. */
  missing: string;
  worked: string;
}

export interface NumberField {
  label: string;
  /** Stands after the field: a unit, or what the count is multiplied by. */
  unit?: string;
  /** Stands before it: `+`. */
  prefix?: string;
  answer: number;
  /** How far off this field may be, where it differs from the item's own `tolerance`. */
  tolerance?: number;
  /** The same as a share of the answer, in per cent. */
  percent?: number;
  /** The answer can be negative: a touch screen gets a `±` button, since its keypad has no minus. */
  signed?: true;
  /** The answer is typed as a number and a power of ten. */
  scientific?: true;
  /** Decimals the answer is printed with, or figures where it is `scientific`. */
  digits?: number;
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
  /** One comes after another in time, so the order is written with commas and not with `<`. */
  inTime?: true;
  slip: (order: readonly string[]) => string;
  worked: string;
}

/**
 * An answer given in a control of the game's own: points on a graph, a line of symbols. The
 * control is handed to `ItemPractice` by the item's id, so the data holds no component.
 */
export interface CustomItem<Entry = unknown> extends ItemBase {
  kind: 'custom';
  /** The entry the item opens with. */
  empty: Entry;
  /** `Athuga` can be pressed. */
  ready(entry: Entry): boolean;
  isRight(entry: Entry): boolean;
  slip(entry: Entry): string;
  /** After `Rétt svar:`. */
  answer: string;
  worked: string;
}

export type PracticeItem = ChoiceItem | SeveralItem | NumberItem | OrderItem | CustomItem;

/** An item with its other versions after it. */
export const withVersions = (item: PracticeItem): readonly PracticeItem[] => [
  item,
  ...(item.versions ?? []),
];

/**
 * A number task written once and posed with several sets of numbers: the first set is the task
 * itself, the others its versions, `<id>-2` and `<id>-3`. The sets are fixed, so that every answer,
 * slip and working can be read and tested.
 */
export function inVersions<Numbers>(
  id: string,
  sets: readonly [Numbers, ...Numbers[]],
  make: (numbers: Numbers) => Omit<NumberItem, 'id' | 'kind' | 'versions'>
): NumberItem {
  const [first, ...rest] = sets.map((numbers, at): NumberItem => ({
    ...make(numbers),
    id: at === 0 ? id : `${id}-${at + 1}`,
    kind: 'number',
  }));
  return rest.length > 0 ? { ...first, versions: rest } : first;
}

/** An order as it is written: `Zn²⁺ < Pb²⁺`, or `Ag⁺, Cu²⁺` for what happens in turn. */
export const orderText = ({ inTime }: OrderItem, order: readonly string[]): string =>
  order.join(inTime ? ', ' : ' < ');

/** Entries are compared to four decimals, so that 2,2 is 2,2 whatever the arithmetic left. */
const round4 = (value: number) => Math.round(value * 1e4) / 1e4;

export const within = (value: number, answer: number, tolerance: number): boolean =>
  round4(Math.abs(value - answer)) <= tolerance;

export const fieldRight = (item: NumberItem, at: number, value: number): boolean => {
  const { answer, tolerance = item.tolerance, percent } = item.fields[at];
  return percent === undefined
    ? within(value, answer, tolerance)
    : Math.abs(value - answer) <= (Math.abs(answer) * percent) / 100;
};

export const numbersRight = (item: NumberItem, entries: readonly number[]): boolean =>
  item.fields.every((_, i) => fieldRight(item, i, entries[i]));

/** A field's answer as the game prints it: `5,20`, `−212`, `4,5 × 10¹⁵`. */
export function fieldAnswer(item: NumberItem, at: number): string {
  const { answer, digits, scientific, prefix = '' } = item.fields[at];
  // `4,5 × 10⁰` is 4,5: a number between one and ten is printed without its power.
  const power = Math.floor(Math.log10(Math.abs(answer)));
  if (scientific && power === 0) return printDecimal(answer, (digits ?? 2) - 1);
  if (scientific) return formatScientific(answer, digits ?? 2);
  const { tolerance = item.tolerance, percent } = item.fields[at];
  const decimals = digits ?? (tolerance > 0 && percent === undefined ? 2 : undefined);
  return `${prefix}${printDecimal(answer, decimals)}`;
}

/** `Vikmörk: ±0,02`, or each field's own where they differ. Empty for whole counts. */
export function toleranceText(item: NumberItem): string {
  const of = ({ tolerance = item.tolerance, percent }: NumberField) =>
    percent !== undefined
      ? `±${formatDecimal(percent)} %`
      : tolerance > 0
        ? `±${formatDecimal(tolerance)}`
        : '';
  const all = item.fields.map(of);
  if (all.every((text) => text === '')) return '';
  if (new Set(all).size === 1) return `Vikmörk: ${all[0]}`;
  return `Vikmörk: ${item.fields
    .map((field, i) => (all[i] ? `${field.label} ${all[i]}` : ''))
    .filter(Boolean)
    .join(', ')}`;
}

export const orderRight = (item: OrderItem, order: readonly string[]): boolean =>
  item.order.length === order.length && item.order.every((thing, i) => thing === order[i]);

export const severalRight = (item: SeveralItem, chosen: ReadonlySet<string>): boolean =>
  item.options.every((o) => chosen.has(o.id) === Boolean(o.correct));

/** The first one chosen that does not belong and why, or that some are missing. */
export function severalSlip(item: SeveralItem, chosen: ReadonlySet<string>): string {
  const wrong = item.options.find((o) => chosen.has(o.id) && !o.correct);
  return wrong ? wrong.why : item.missing;
}
