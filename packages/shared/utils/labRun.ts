/**
 * What a lab screen is made of (`LabRun` in the shared Practice parts): an item, the acts at
 * the bench before it, the numbers beside it, a prediction that is not counted, and the
 * marking of a typed number. Imported by its own path, not through the utils barrel.
 *
 * A first verdict says what is wrong with the student's own number and never prints the
 * answer; an entry that cannot be read, or one rounded too far to mark, is asked again
 * without spending a try (Siggi, 2026-12-23).
 */
import { rounded } from './labNumbers';
import { formatDecimal, parseStudentNumber } from './numbers';

// ------------------------------------------------------------------ printing

/** A number as a lab screen prints it: the value, its decimals and the text. */
export interface Printed {
  value: number;
  decimals: number;
  text: string;
}
export const fixed = (value: number, decimals: number): Printed => ({
  value,
  decimals,
  text: formatDecimal(value, decimals),
});

// --------------------------------------------------------------------- types

export interface Lab {
  /** The button's words, one per act, in order. */
  actions: string[];
  /** What the group is doing, shown where the question will stand. */
  task: string;
  /** What the screen reports after so many acts; nothing before the first. */
  status: (string | null)[];
}

export interface Field {
  key: string;
  label: string;
  unit: string;
}

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  /** What to look at after a first wrong try with this option. */
  look?: string;
}

export interface RunItem<
  Id extends string = string,
  LabId extends string = string,
  LineId extends string = string,
> {
  id: Id;
  prompt: string;
  fields?: Field[];
  options?: Option[];
  /** What to look at after a first wrong choice, where the option has no line of its own. */
  look?: string;
  /** The worked answer, shown once the item is settled. */
  answer: string;
  /** The acts that come before the question. */
  lab?: LabId;
  /** The line of the Mæliblað the item is about, where it is about one. */
  line?: LineId;
}

export type Typed = Record<string, string>;

export interface Verdict {
  right: boolean;
  hint: string;
  /** Asked again without a try: the entry could not be read, or was rounded too far. */
  ask?: boolean;
}
export const RIGHT: Verdict = { right: true, hint: '' };
export const wrong = (hint: string): Verdict => ({ right: false, hint });
export const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });

/** The numbers an item is worked out from: a caption and its rows. */
export interface FactSheet {
  caption: string;
  rows: [string, string][];
  /** A line under the rows, such as the equation. */
  note?: string;
}

export interface Prediction {
  id: string;
  /** The item it stands before. */
  before: number;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  /** What is seen once the prediction is made. */
  seen: string;
  explanation: string;
}

// -------------------------------------------------------------------- judges

export const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.';
export const COMMA = 'Tölustafirnir eru réttir en komman er ekki á réttum stað.';
export const COARSE = 'Talan er of gróft námunduð til að hægt sé að meta hana.';

/** A slip is recognised within half a percent of the value it gives. */
export const SLIP_TOLERANCE = 0.005;

export const near = (value: number, target: number, tolerance: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
export const same = (value: number, printed: Printed): boolean =>
  Number.isFinite(value) && Math.abs(value - printed.value) <= 0.5 * 10 ** -printed.decimals + 1e-9;
export const shifted = (value: number, target: number, tolerance: number): boolean =>
  [-2, -1, 1, 2].some((power) => near(value * 10 ** power, target, tolerance));

/** The decimals of a plain number as typed, or null where it is written another way. */
export function typedDecimals(typed: string): number | null {
  const match = typed.trim().match(/^[-+−]?\d+(?:[.,](\d+))?$/);
  return match ? (match[1] ?? '').length : null;
}
/** A right value rounded further than the screen can mark. */
export function coarse(typed: string, value: number, raw: number, printed: Printed): boolean {
  const decimals = typedDecimals(typed);
  if (decimals === null || decimals >= printed.decimals) return false;
  return value !== 0 && rounded(raw, decimals) === value;
}

export interface Slip {
  /** The value a student who made this mistake would get. */
  value: number;
  /** What the student's number is, said without the answer. */
  text: string;
}

export interface Target {
  /** The worked value before it is rounded for the Mæliblað. */
  raw: number;
  printed: Printed;
  /** Whether a typed value is the worked value. */
  accepts: (value: number) => boolean;
  /** Asked again with this when the value is right but rounded too far. */
  coarse: string;
  slips: Slip[];
  /** The hint when the screen cannot say what went wrong. */
  general: string;
}

/** Right within a share of the worked value, or when it is the printed value. */
export const share =
  (raw: number, printed: Printed, tolerance: number) =>
  (value: number): boolean =>
    near(value, raw, tolerance) || same(value, printed);

/** The verdict on one typed number against its target. */
export function judgeTarget(target: Target, entry: string): Verdict {
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  if (target.accepts(value)) return RIGHT;
  if (coarse(entry, value, target.raw, target.printed)) return ask(target.coarse);
  const slip = target.slips.find((candidate) => near(value, candidate.value, SLIP_TOLERANCE));
  if (slip) return wrong(slip.text);
  if (shifted(value, target.raw, SLIP_TOLERANCE)) return wrong(COMMA);
  return wrong(target.general);
}

/**
 * The verdict on several typed numbers at once. The item is right when every field is; the
 * first field that is not right gives the verdict, and where one of them is asked again
 * nothing is spent.
 */
export function judgeAll(verdicts: Verdict[]): Verdict {
  const asked = verdicts.find((verdict) => verdict.ask);
  if (asked) return asked;
  return verdicts.find((verdict) => !verdict.right) ?? RIGHT;
}

/**
 * The reason under a choice item's verdict. A first wrong try says what to look at; a right
 * answer, or the second wrong try, gets the explanation.
 */
export function choiceReason(
  item: Pick<RunItem, 'options' | 'look' | 'answer'>,
  picked: string,
  showAnswer: boolean
): string {
  const option = item.options?.find((candidate) => candidate.id === picked);
  if (!option) return '';
  if (option.correct || showAnswer) return item.answer;
  return option.look ?? item.look ?? '';
}
