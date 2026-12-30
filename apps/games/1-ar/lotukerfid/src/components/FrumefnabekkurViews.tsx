import { OptionList, Vessel, ball, darker, lighter, matte, metal } from '@shared/components';

import { ELEMENTS, nameInSentence } from '../data/elements';
import {
  FIVE,
  HEFT_LABEL,
  LOOK_LABEL,
  LUSTRE,
  NINE,
  NINE_TITLE,
  SMALL_TABLE,
  listed,
  sampleOf,
  smallTable,
  type Five,
  type Placement,
  type RowItem,
  type Sample,
} from '../data/frumefnabekkur';

/**
 * What Frumefnatilraunin draws: the glasses, the list of the nine, the rows of
 * part C, the small table they make and an outline of the periodic table to set
 * beside it. Every word comes from `data/frumefnabekkur.ts`.
 */

/** A lump with two faces, one in the light: its outline and the face that the light falls on. */
function Lump({ outline, face, color }: { outline: string; face: string; color: string }) {
  return (
    <g strokeLinejoin="round">
      <polygon
        points={outline}
        fill={matte(color)}
        stroke={darker(color, 0.45)}
        strokeWidth="0.8"
      />
      <polygon points={face} fill={lighter(color, 0.4)} opacity="0.85" />
    </g>
  );
}

/** A strip or a nail: its dark edge, its body and the light along it. */
function Rod({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={darker(color, 0.45)} strokeWidth={width + 1.2} />
      <path d={d} stroke={color} strokeWidth={width} />
      <path d={d} stroke={lighter(color, 0.65)} strokeWidth={width * 0.3} />
    </g>
  );
}

/** What is in a glass, drawn in the element's own colour. */
function Contents({ sample }: { sample: Sample }) {
  const color = sample.colour;
  switch (sample.shape) {
    case 'bitar':
      return (
        <g>
          <Lump outline="21,63 27,50 38,52 36,64" face="27,50 38,52 30,57 24,57" color={color} />
          <Lump outline="12,78 18,62 30,60 35,78" face="18,62 30,60 25,69 16,70" color={color} />
          <Lump outline="32,78 37,59 48,61 52,78" face="37,59 48,61 43,68 35,68" color={color} />
        </g>
      );
    case 'duft':
      return (
        <path
          d="M8 79 Q18 58 32 55 Q47 56 56 79 Z"
          fill={matte(color)}
          stroke={darker(color, 0.25)}
          strokeWidth="0.8"
        />
      );
    case 'thynna':
      return (
        <g strokeLinejoin="round" stroke={darker(color, 0.4)} strokeWidth="0.7">
          <polygon points="12,78 16,52 27,59 34,44 43,56 52,49 53,78" fill={matte(color)} />
          <g stroke="none">
            <polygon points="16,52 27,59 22,74" fill={lighter(color, 0.7)} />
            <polygon points="34,44 43,56 38,70" fill={lighter(color, 0.75)} />
            <polygon points="27,59 34,44 31,72" fill={darker(color, 0.15)} opacity="0.7" />
            <polygon points="43,56 52,49 49,74" fill={darker(color, 0.12)} opacity="0.7" />
          </g>
        </g>
      );
    case 'molar':
      return (
        // Matt lumps: no point of light on them, only a paler edge that parts one from the next.
        <g fill={matte(color)} stroke={lighter(color, 0.35)} strokeWidth="0.8">
          <polygon points="22,58 27,49 36,50 40,57 34,63 25,63" strokeLinejoin="round" />
          <polygon points="11,77 13,66 21,61 30,65 32,77" strokeLinejoin="round" />
          <polygon points="32,78 34,66 42,60 51,65 53,78" strokeLinejoin="round" />
        </g>
      );
    case 'naglar':
      return (
        <g>
          {(
            [
              ['M15 74 L43 50', 43, 50],
              ['M22 76 L52 60', 52, 60],
              ['M42 75 L14 60', 14, 60],
            ] as const
          ).map(([d, x, y]) => (
            <g key={d}>
              <Rod d={d} color={color} width={3} />
              <circle cx={x} cy={y} r="3.1" fill={ball(color)} />
            </g>
          ))}
          <g fill="#9a4a1c">
            <circle cx="27" cy="64" r="1.6" />
            <circle cx="36" cy="68" r="1.6" />
            <circle cx="30" cy="70" r="1.4" />
          </g>
        </g>
      );
    case 'kristallar':
      return (
        <g>
          {/* The vapour over the crystals: what tells this glass from the rest. */}
          <rect x="8" y="24" width="48" height="50" fill="#7c3aed" opacity="0.2" />
          <Lump outline="20,70 25,58 31,70" face="20,70 25,58 25,70" color={color} />
          <Lump outline="13,78 19,65 26,78" face="13,78 19,65 19,78" color={color} />
          <Lump outline="24,78 31,62 39,78" face="24,78 31,62 31,78" color={color} />
          <Lump outline="37,78 43,66 50,78" face="37,78 43,66 43,78" color={color} />
        </g>
      );
    case 'strimill':
      return <Rod d="M14 74 C22 48 30 82 38 56 S50 62 52 44" color={color} width={4.6} />;
    case 'korn':
      return (
        <g>
          {GRAINS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="4.3" fill={ball(color)} />
          ))}
        </g>
      );
  }
}

/** Grains lying on each other, the upper rows first. */
const GRAINS: [number, number][] = [
  [27, 60],
  [36, 59.5],
  [19, 67],
  [28, 67.5],
  [37, 67],
  [46, 67.5],
  [14, 74.5],
  [23, 74.5],
  [32, 74.5],
  [41, 74.5],
  [50, 74.5],
];

/** A glass with a lid. Its number stands in words beside it, not in the drawing. */
export function JarView({
  sample,
  className = 'h-16 w-12',
}: {
  sample: Sample;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 84"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      data-jar={sample.glass}
    >
      <Vessel
        outline="M16 12 V20 Q8 21 8 28 V73 Q8 79 15 79 H49 Q56 79 56 73 V28 Q56 21 48 20 V12"
        body={{ x: 8, width: 48 }}
        bottom={79}
        glareAt={{ x: 12, y: 28, height: 42, width: 3 }}
        line={1.8}
      >
        <Contents sample={sample} />
      </Vessel>
      <rect x="13" y="4" width="38" height="10" rx="2" fill={metal('#a7afb5')} />
    </svg>
  );
}

/** A glass and what is seen in it and felt of it. */
export function GlassView({ sample }: { sample: Sample }) {
  return (
    <div className="mt-2 flex items-center gap-3 text-left phone:mt-1" data-glass={sample.glass}>
      <JarView sample={sample} className="h-16 w-12 phone:h-14 phone:w-10" />
      <dl className="min-w-0 text-sm text-warm-700">
        <div>
          <dt className="inline font-semibold text-warm-800">{LOOK_LABEL}: </dt>
          <dd className="inline">{sample.look}</dd>
        </div>
        <div className="mt-1">
          <dt className="inline font-semibold text-warm-800">{HEFT_LABEL}: </dt>
          <dd className="inline">{sample.heft}</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * The nine the worksheet lists, by name and symbol: the table's cells print the
 * symbol alone. One that is in a glass already named is struck out.
 */
export function NineList({ placed }: { placed: ReadonlyMap<string, number> }) {
  return (
    <div className="mt-2 text-left phone:mt-1" data-nine>
      {/* On a phone the list stands right under the line that asks for a cell, and the
          question, the whole table and Athuga share one screen without its heading. */}
      <p className="text-xs font-semibold uppercase tracking-wide text-warm-600 phone:sr-only">
        {NINE_TITLE}
      </p>
      <ul className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-warm-700 phone:text-xs">
        {NINE.map((e) => {
          const glass = placed.get(e.symbol);
          return (
            <li key={e.symbol} className="whitespace-nowrap">
              <span className={glass === undefined ? '' : 'text-warm-500 line-through'}>
                {e.name} ({e.symbol})
              </span>
              {glass !== undefined && <span className="sr-only">, í glasi {glass}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * One of part C's two sortings: a row per element, with what was seen of it and
 * the four boxes to choose from. Two may share a box.
 */
export function BoxRows({
  item,
  placement,
  onPlace,
  disabled,
}: {
  item: RowItem;
  placement: Placement;
  onPlace: (symbol: Five, box: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2 phone:space-y-1.5" data-box-rows={item.id}>
      {FIVE.map((symbol) => {
        const sample = sampleOf(symbol);
        const { element } = sample;
        return (
          <div
            key={symbol}
            data-box-row={symbol}
            className="flex items-center gap-3 rounded-xl bg-warm-50 p-2 ring-1 ring-warm-200 sm:px-3"
          >
            {/* The glass itself where the row has room for it beside the words. */}
            <JarView sample={sample} className="hidden h-12 w-9 sm:block" />
            <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
              <p className="min-w-0 text-sm text-warm-700 sm:flex-1">
                <span className="font-semibold text-warm-800">
                  {element.name} ({symbol}):
                </span>{' '}
                {sample[item.observe]}
              </p>
              <OptionList
                label={`${element.name}: reitur`}
                className="mt-1.5 grid-cols-4 sm:mt-0 sm:w-56 sm:shrink-0"
                centered
                options={item.boxes.map((box) => ({ id: box, label: box }))}
                selected={placement[symbol] ?? null}
                onSelect={(box) => onPlace(symbol, box)}
                disabled={disabled}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const describeTable = (lustre: Record<Five, string>, heft: Record<Five, string>) =>
  listed(
    FIVE.map(
      (symbol) => `${nameInSentence(sampleOf(symbol).element)} í ${lustre[symbol]}${heft[symbol]}`
    )
  );

/**
 * The worksheet's small table of four by four: the box by gljái gives the
 * column and the box by eðlismassi the row, so what shines and is light in
 * itself stands in A1.
 */
export function SmallTable({
  lustre,
  heft,
  fromModel = false,
}: {
  lustre: Record<Five, string>;
  heft: Record<Five, string>;
  fromModel?: boolean;
}) {
  const rows = smallTable(lustre, heft);
  return (
    <figure className="text-left" data-small-table>
      <figcaption className="text-xs font-semibold uppercase tracking-wide text-warm-600">
        {SMALL_TABLE.caption}
      </figcaption>
      <div className="mt-1 flex items-stretch gap-2">
        <table
          className="w-full max-w-64 table-fixed border-collapse text-center text-sm"
          aria-label={`${SMALL_TABLE.caption}: ${describeTable(lustre, heft)}`}
        >
          <thead>
            <tr>
              <td className="w-6" />
              {LUSTRE.boxes.map((box) => (
                <th key={box} scope="col" className="pb-0.5 font-semibold text-warm-600">
                  {box}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ row, cells }) => (
              <tr key={row}>
                <th scope="row" className="pr-1 font-semibold text-warm-600">
                  {row}
                </th>
                {cells.map(({ column, symbols }) => (
                  <td
                    key={column}
                    data-cell={`${column}${row}`}
                    className={`h-7 border border-warm-300 font-bold ${
                      symbols.length > 0 ? 'bg-orange-50 text-warm-900' : 'bg-white'
                    }`}
                  >
                    {symbols.join(' ')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-warm-600">
        {SMALL_TABLE.key.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
      {fromModel && <p className="mt-1 text-xs text-warm-600">{SMALL_TABLE.fromModel}</p>}
    </figure>
  );
}

/** Whether the periodic table has a cell at this place, down to lota 6. */
function hasCell(period: number, group: number): boolean {
  if (period === 1) return group === 1 || group === 18;
  if (period <= 3) return group <= 2 || group >= 13;
  return true;
}

const PERIODS = [1, 2, 3, 4, 5, 6];
const GROUPS = Array.from({ length: 18 }, (_, i) => i + 1);

/**
 * The outline of the periodic table with the five of part C marked, small
 * enough to stand beside the small table on a phone.
 */
export function MiniTable({ caption }: { caption: string }) {
  const marked = new Map<string, string>();
  for (const symbol of FIVE) {
    const e = ELEMENTS.find((el) => el.symbol === symbol);
    if (e) marked.set(`${e.period}:${e.group}`, symbol);
  }
  const where = listed(
    FIVE.map((symbol) => {
      const { element } = sampleOf(symbol);
      return `${nameInSentence(element)} í lotu ${element.period} og flokki ${element.group}`;
    })
  );
  return (
    <figure className="text-left" data-mini-table>
      <figcaption className="text-xs font-semibold uppercase tracking-wide text-warm-600">
        {caption}
      </figcaption>
      <div
        role="img"
        aria-label={`Lotukerfið: ${where}`}
        className="mt-1 grid w-full max-w-md gap-px"
        style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
      >
        {PERIODS.flatMap((period) =>
          GROUPS.map((group) => {
            const symbol = marked.get(`${period}:${group}`);
            const key = `${period}:${group}`;
            if (!hasCell(period, group)) return <span key={key} />;
            return (
              <span
                key={key}
                aria-hidden="true"
                data-marked={symbol}
                className={`flex aspect-square items-center justify-center rounded-[2px] text-[9px] font-bold leading-none sm:text-xs ${
                  symbol ? 'bg-kvenno-orange-600 text-white' : 'bg-warm-200'
                }`}
              >
                {symbol}
              </span>
            );
          })
        )}
      </div>
    </figure>
  );
}

/** The small table and the periodic table's outline, to compare. */
export function TwoTables({
  lustre,
  heft,
  fromModel,
  caption,
}: {
  lustre: Record<Five, string>;
  heft: Record<Five, string>;
  fromModel: boolean;
  caption: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-start sm:gap-5">
      <SmallTable lustre={lustre} heft={heft} fromModel={fromModel} />
      <MiniTable caption={caption} />
    </div>
  );
}
