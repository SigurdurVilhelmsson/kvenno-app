import type { KeyboardEvent, ReactNode, Ref } from 'react';

import { Beaker, darker, matte, metal } from '@shared/components';

import {
  MAX_COEFFICIENT,
  PRODUCTS,
  REACTANTS,
  equationText,
  formulaOf,
  type AtomCount,
  type ChoiceOption,
  type Coefficients,
  type Species,
} from '../data/alOgKopar';

/**
 * The options of a multiple-choice item, lettered in the order shown. The
 * choice is marked in orange and nothing is coloured right or wrong here: the
 * verdict and its reason are in the `FeedbackPanel` under the list
 * (docs/game-ux-standard.md).
 */
export function ChoiceList({
  options,
  selected,
  onSelect,
  disabled,
  label,
}: {
  options: { id: string; text: string }[] | ChoiceOption[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** Closed once the item is checked. The choice stays marked. */
  disabled: boolean;
  /** The question, as the group's name. */
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 outline-none">
      {options.map((option) => {
        const chosen = selected === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onSelect(option.id)}
            disabled={disabled}
            className={`min-h-11 w-full rounded-xl border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : `border-warm-200 bg-white text-warm-700 ${disabled ? 'opacity-60' : 'hover:border-warm-400'}`
            }`}
          >
            <span className="flex items-start gap-3">
              <span className="font-bold uppercase text-warm-500">{option.id}.</span>
              <span className="min-w-0 flex-1 font-semibold">{option.text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A few lines of the Mæliblað set beside the fields they are needed for. */
export function DataTable({
  caption,
  rowHeading,
  columns,
  rows,
}: {
  caption: string;
  rowHeading: string;
  columns: string[];
  rows: { label: string; cells: string[] }[];
}) {
  return (
    <table className="mx-auto text-sm tabular-nums phone:text-xs" data-data-table>
      <caption className="mb-1 text-xs font-semibold text-warm-600">{caption}</caption>
      <thead>
        <tr className="border-b-2 border-warm-300 text-warm-700">
          <th scope="col" className="px-2 py-0.5 text-left font-semibold phone:py-0">
            {rowHeading}
          </th>
          {columns.map((column) => (
            <th
              key={column}
              scope="col"
              className="whitespace-nowrap px-2 py-0.5 text-right font-semibold phone:py-0"
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-warm-200">
            <th
              scope="row"
              className="whitespace-nowrap px-2 py-0.5 text-left font-semibold text-warm-800 phone:py-0"
            >
              {row.label}
            </th>
            {row.cells.map((cell, at) => (
              <td
                key={columns[at]}
                className="whitespace-nowrap px-2 py-0.5 text-right text-warm-900 phone:py-0"
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The atoms on each side of the arrow as the coefficients stand. Counts only:
 * whether they agree is for the student to see, so nothing here is marked
 * right or wrong.
 */
export function AtomTable({ counts }: { counts: AtomCount[] }) {
  return (
    <DataTable
      caption="Fjöldi atóma"
      rowHeading="Frumefni"
      columns={['Vinstra megin', 'Hægra megin']}
      rows={counts.map((count) => ({
        label: count.element,
        cells: [String(count.left), String(count.right)],
      }))}
    />
  );
}

const STEP_BUTTON =
  'flex h-11 w-11 items-center justify-center rounded-lg bg-blue-100 text-lg font-bold text-blue-700 outline-none hover:bg-blue-200 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-30 aria-disabled:cursor-not-allowed aria-disabled:opacity-30';

/**
 * One coefficient: the formula it stands before, and a stepper from 1 to 9. At a limit a button is
 * only marked (`aria-disabled`): `disabled` under the finger would drop focus to the page.
 */
function Coefficient({
  species,
  value,
  onChange,
  disabled,
}: {
  species: Species;
  value: number;
  onChange: (value: number) => void;
  disabled: boolean;
}) {
  const formula = formulaOf(species);
  const set = (next: number) => {
    if (!disabled && next >= 1 && next <= MAX_COEFFICIENT) onChange(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowUp' || event.key === '+') {
      event.preventDefault();
      set(value + 1);
    } else if (event.key === 'ArrowDown' || event.key === '-') {
      event.preventDefault();
      set(value - 1);
    }
  };
  return (
    <div className="flex flex-col items-center gap-1 phone:gap-0.5" data-coefficient={species}>
      <span className="text-sm font-semibold text-warm-700" aria-hidden="true">
        {formula}
      </span>
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={disabled}
        aria-disabled={value >= MAX_COEFFICIENT || undefined}
        aria-label={`Hækka stuðul ${formula}`}
        className={STEP_BUTTON}
      >
        +
      </button>
      <div
        role="spinbutton"
        tabIndex={0}
        aria-label={`Stuðull ${formula}`}
        aria-valuenow={value}
        aria-valuemin={1}
        aria-valuemax={MAX_COEFFICIENT}
        aria-disabled={disabled}
        onKeyDown={onKeyDown}
        className="flex h-11 w-11 select-none items-center justify-center rounded-lg border-2 border-warm-300 bg-white text-xl font-bold text-warm-800 outline-none focus-visible:ring-2 focus-visible:ring-kvenno-orange focus-visible:ring-offset-1"
      >
        {value}
      </div>
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={disabled}
        aria-disabled={value <= 1 || undefined}
        aria-label={`Lækka stuðul ${formula}`}
        className={STEP_BUTTON}
      >
        −
      </button>
    </div>
  );
}

/**
 * The equation with a stepper under each formula. The line above the steppers
 * is the equation as it stands, written as the game writes equations.
 */
export function EquationBuilder({
  value,
  onChange,
  disabled,
}: {
  value: Coefficients;
  onChange: (next: Coefficients) => void;
  /** Closed once the item is checked. */
  disabled: boolean;
}) {
  const stepper = (species: Species) => (
    <Coefficient
      key={species}
      species={species}
      value={value[species]}
      onChange={(next) => onChange({ ...value, [species]: next })}
      disabled={disabled}
    />
  );
  const sign = (mark: string) => (
    <span className="self-center pt-5 text-xl font-bold text-warm-400" aria-hidden="true">
      {mark}
    </span>
  );
  return (
    <div className="space-y-2" data-equation-builder>
      <p
        className="text-center text-lg font-bold text-warm-900 phone:text-base"
        aria-live="polite"
        data-equation
      >
        {equationText(value)}
      </p>
      <div role="group" aria-label="Stuðlar jöfnunnar" className="flex justify-center gap-1.5">
        {stepper(REACTANTS[0])}
        {sign('+')}
        {stepper(REACTANTS[1])}
        {sign('→')}
        {stepper(PRODUCTS[0])}
        {sign('+')}
        {stepper(PRODUCTS[1])}
      </div>
    </div>
  );
}

/** What the liquid in the glass looks like. */
export type Liquid = 'tomt' | 'blagraen' | 'ljos' | 'litlaus';
/** What lies on the bottom of the glass. */
export type Solid = 'ekkert' | 'al-kopar' | 'kopar';

const LIQUID_FILL: Record<Exclude<Liquid, 'tomt'>, string> = {
  blagraen: '#2dd4bf',
  ljos: '#a7ecdf',
  litlaus: '#deecf0',
};
const FOIL = '#c9d2d8';
const COPPER = '#a8492a';

/** Rolled-up pieces of foil on the bottom of the glass. */
const PIECES = [
  { x: 38, y: 89, r: 6 },
  { x: 53, y: 90.5, r: 5 },
  { x: 67, y: 89, r: 6.5 },
  { x: 81, y: 90.5, r: 5 },
];

/** How far each corner of a crumpled piece stands from its middle, in shares of its radius. */
const CREASES = [1.06, 0.93, 1.03, 0.95, 1.05, 0.92, 1, 0.96];
const crumpled = (x: number, y: number, r: number, turn: number) =>
  `M${CREASES.map((out, i) => {
    const angle = ((i + turn) / CREASES.length) * 2 * Math.PI;
    return `${(x + r * out * Math.cos(angle)).toFixed(1)} ${(y + r * out * Math.sin(angle)).toFixed(1)}`;
  }).join('L')}Z`;

/**
 * The beaker of the lab: empty, with the blue-green solution, and with what
 * the reaction leaves in it. The label says what is seen and never names the
 * solid before the student has.
 */
export function BeakerView({
  liquid,
  solid,
  label,
  caption,
  size = 'w-28 phone:w-24',
}: {
  liquid: Liquid;
  solid: Solid;
  label: string;
  /** A word under the glass, where two glasses are shown and must be told apart. */
  caption?: string;
  size?: string;
}) {
  return (
    <figure
      className="mx-auto flex flex-col items-center"
      data-beaker
      data-liquid={liquid}
      data-solid={solid}
    >
      <svg viewBox="0 0 120 108" className={`h-auto ${size}`} role="img" aria-label={label}>
        <Beaker
          x={22}
          y={10}
          width={74}
          height={88}
          level={liquid === 'tomt' ? null : 42}
          color={liquid === 'tomt' ? undefined : LIQUID_FILL[liquid]}
        >
          {solid !== 'ekkert' &&
            PIECES.map(({ x, y, r }, i) => (
              // Foil under a brown coat, or the brown solid alone once the foil is gone.
              <path
                key={x}
                d={crumpled(x, y, r, i * 0.7)}
                fill={solid === 'al-kopar' ? metal(FOIL) : matte(COPPER)}
                stroke={solid === 'al-kopar' ? COPPER : darker(COPPER, 0.35)}
                strokeWidth={solid === 'al-kopar' ? 2.4 : 0.8}
                strokeLinejoin="round"
              />
            ))}
        </Beaker>
      </svg>
      {caption && (
        <figcaption className="text-xs font-semibold text-warm-600">{caption}</figcaption>
      )}
    </figure>
  );
}

/** Two tools side by side on the bench, with a little air between them. */
export function Tools({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

/** The line that asks again for an entry that cannot be marked. It uses no try. */
export function EntryAlert({
  text,
  alertRef,
}: {
  text: string;
  alertRef?: Ref<HTMLParagraphElement>;
}) {
  return (
    <p
      ref={alertRef}
      role="alert"
      className="rounded-lg border-2 border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900"
      data-entry-alert
    >
      {text}
    </p>
  );
}

/** One line of the group list: the group, then its two masses, as on the worksheet. */
const GROUP_COLUMNS = 'grid grid-cols-[4.5rem_1fr_1.5fr] items-center gap-2';

/**
 * The six groups of the worksheet with their masses, laid out as its table is:
 * the group, the mass of ál, the mass of the salt. One is picked before the
 * bench opens; the pick is marked in orange, as an answer is. Each line's name
 * says the whole line, so the column headings are for the eye only.
 */
export function GroupPicker({
  groups,
  headings,
  selected,
  onSelect,
}: {
  groups: { id: number; label: string; cells: [string, string, string] }[];
  headings: [string, string, string];
  selected: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <div data-group-picker>
      <div
        aria-hidden="true"
        className={`${GROUP_COLUMNS} px-3 pb-1 text-xs font-semibold text-warm-600`}
      >
        {headings.map((heading) => (
          <span key={heading}>{heading}</span>
        ))}
      </div>
      <div role="radiogroup" aria-label="Hópar" className="grid gap-1.5">
        {groups.map((group) => {
          const chosen = selected === group.id;
          return (
            <button
              key={group.id}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={group.label}
              onClick={() => onSelect(group.id)}
              className={`${GROUP_COLUMNS} min-h-11 w-full rounded-xl border-2 px-3 py-1.5 text-left text-sm tabular-nums transition-colors ${
                chosen
                  ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                  : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
              }`}
            >
              <span className="font-semibold">{group.cells[0]}</span>
              <span>{group.cells[1]}</span>
              <span>{group.cells[2]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
