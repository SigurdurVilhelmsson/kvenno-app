import { OptionList } from '@shared/components';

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

const GLASS = '#78716c';

/** What is in a glass, drawn in the element's own colour. */
function Contents({ sample }: { sample: Sample }) {
  const fill = sample.colour;
  const shine = sample.shiny ? 'rgba(255,255,255,0.75)' : null;
  switch (sample.shape) {
    case 'bitar':
      return (
        <g>
          <polygon points="13,76 19,62 30,60 34,76" fill={fill} />
          <polygon points="31,76 36,59 47,61 51,76" fill={fill} />
          <polygon points="21,61 27,51 37,53 35,61" fill={fill} />
          {shine && (
            <path d="M20,66 l6,-3 M38,64 l6,1 M27,55 l5,0" stroke={shine} strokeWidth="1.5" />
          )}
        </g>
      );
    case 'duft':
      return <path d="M10,77 Q20,57 32,55 Q46,55 54,77 Z" fill={fill} />;
    case 'thynna':
      return (
        <g>
          <polygon points="12,76 16,52 27,59 34,44 43,56 52,49 52,76" fill={fill} />
          <path
            d="M16,52 L24,72 M27,59 L36,74 M34,44 L41,70 M43,56 L48,74"
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="1.2"
            fill="none"
          />
        </g>
      );
    case 'molar':
      return (
        <g fill={fill}>
          <ellipse cx="22" cy="69" rx="9" ry="7" />
          <ellipse cx="41" cy="67" rx="10" ry="9" />
          <ellipse cx="31" cy="55" rx="8" ry="6" />
        </g>
      );
    case 'naglar':
      return (
        <g stroke={fill} strokeWidth="3" strokeLinecap="round">
          <line x1="15" y1="74" x2="43" y2="50" />
          <line x1="22" y1="76" x2="52" y2="60" />
          <line x1="14" y1="60" x2="42" y2="75" />
          <circle cx="43" cy="50" r="2.5" fill={fill} />
          <circle cx="52" cy="60" r="2.5" fill={fill} />
          <circle cx="14" cy="60" r="2.5" fill={fill} />
          <g stroke="none" fill="#9a4a1c">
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
          <rect x="10" y="24" width="44" height="40" fill="#7c3aed" opacity="0.16" />
          <g fill={fill}>
            <polygon points="16,76 21,66 26,76" />
            <polygon points="25,76 31,63 37,76" />
            <polygon points="36,76 42,67 48,76" />
            <polygon points="20,68 25,60 30,68" />
          </g>
          {shine && (
            <path d="M30,68 l2,4 M41,70 l2,3 M21,69 l1,3" stroke={shine} strokeWidth="1.2" />
          )}
        </g>
      );
    case 'strimill':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M14,74 C22,48 30,82 38,56 S50,62 52,44" stroke={fill} strokeWidth="5" />
          <path
            d="M14,74 C22,48 30,82 38,56 S50,62 52,44"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.2"
          />
        </g>
      );
    case 'korn':
      return (
        <g fill={fill}>
          {[14, 22, 30, 38, 46].map((x) => (
            <circle key={`a${x}`} cx={x + 2} cy="73" r="3.6" />
          ))}
          {[18, 26, 34, 42].map((x) => (
            <circle key={`b${x}`} cx={x + 2} cy="66" r="3.6" />
          ))}
          {[24, 32].map((x) => (
            <circle key={`c${x}`} cx={x + 4} cy="59" r="3.6" />
          ))}
          {shine &&
            [17, 33, 45].map((x) => <circle key={`s${x}`} cx={x} cy="71" r="1" fill={shine} />)}
        </g>
      );
  }
}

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
      <rect x="8" y="20" width="48" height="59" rx="7" fill="#fafaf9" />
      <Contents sample={sample} />
      <rect x="8" y="20" width="48" height="59" rx="7" fill="none" stroke={GLASS} strokeWidth="2" />
      <rect x="16" y="11" width="32" height="10" fill="#fafaf9" stroke={GLASS} strokeWidth="2" />
      <rect x="13" y="4" width="38" height="9" rx="2" fill="#a8a29e" />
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
        A: {SMALL_TABLE.left.toLowerCase()}, D: {SMALL_TABLE.right.toLowerCase()}. 1:{' '}
        {SMALL_TABLE.top.toLowerCase()}, 4: {SMALL_TABLE.bottom.toLowerCase()}.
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
                  symbol ? 'bg-kvenno-orange text-white' : 'bg-warm-200'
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
