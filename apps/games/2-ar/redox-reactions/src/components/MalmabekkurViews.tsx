import { useId, type ReactNode } from 'react';

import {
  glassLabel,
  ROD,
  ROD_ARROW,
  seriesLabel,
  type Glass,
  type Salt,
} from '../data/malmabekkur';
import { SERIES, type SaltId, type SeriesEntry } from '../engine/malmabekkur';

// Drawing colours. Teal marks what a settled answer is about; nothing here is
// green or red, which belong to the verdict panel (docs/game-ux-standard.md).
const GLASS = '#64748b';
const MARK = '#0f766e';
const METAL = '#cbd5e1';
const COPPER = '#9a3412';

/** How a liquid looks in its glass. */
type Liquid = 'litlaus' | 'bla' | 'ljosbla';
const LIQUID_FILL: Record<Liquid, string> = {
  litlaus: '#e0f2fe',
  bla: '#38bdf8',
  ljosbla: '#bae6fd',
};
const liquidOfSalt = (salt: SaltId): Liquid => (salt === 'cucl2' ? 'bla' : 'litlaus');

// ------------------------------------------------------------------ the row

const CELL = 20;
const ROW_WIDTH = SERIES.length * CELL + 4;

/**
 * The worksheet's row of metals, in its order, with its arrow under it. An
 * entry is marked once the item it belongs to is settled, never before.
 */
export function SeriesStrip({ marked = [] }: { marked?: readonly SeriesEntry[] }) {
  return (
    <figure className="mx-auto w-full max-w-lg" data-series-strip data-marked={marked.join(' ')}>
      <figcaption className="mb-1 text-xs text-warm-600">
        <span className="font-bold text-warm-800">{ROD.title}</span> (á verkseðlinum:{' '}
        {ROD.worksheet})
      </figcaption>
      <svg
        viewBox={`0 0 ${ROW_WIDTH} 32`}
        className="h-auto w-full"
        role="img"
        aria-label={seriesLabel(marked)}
      >
        {SERIES.map((entry, i) => {
          const on = marked.includes(entry);
          const x = 2 + i * CELL;
          return (
            <g key={entry}>
              <rect
                x={x + 0.5}
                y={1}
                width={CELL - 1}
                height={19}
                rx={4}
                fill={on ? MARK : '#fafaf9'}
                stroke={on ? MARK : '#d6d3d1'}
              />
              <text
                x={x + CELL / 2}
                y={14.5}
                textAnchor="middle"
                fontSize={entry.length > 2 ? 9.5 : 11.5}
                fontWeight={700}
                fill={on ? '#ffffff' : '#44403c'}
              >
                {entry}
              </text>
            </g>
          );
        })}
        <line x1={10} y1={27} x2={ROW_WIDTH - 4} y2={27} stroke="#57534e" strokeWidth={1.5} />
        <path d="M4 27 l8 -4 v8 z" fill="#57534e" />
      </svg>
      <p className="text-xs font-semibold text-warm-600" aria-hidden="true">
        ← {ROD_ARROW}
      </p>
    </figure>
  );
}

// ---------------------------------------------------------------- the flask

/** Where the making-up of the solution stands: empty, dissolved in part of the water, at the mark. */
export type FlaskStage = 'tom' | 'half' | 'full';

const FLASK_OUTLINE =
  'M33 8 v44 C33 62 12 72 12 92 C12 104 20 110 30 110 h20 C60 110 68 104 68 92 C68 72 47 62 47 52 v-44';
const FLASK_LEVEL: Record<Exclude<FlaskStage, 'tom'>, number> = { half: 84, full: 30 };

/** The 100 mL volumetric flask, with its mark on the neck. */
export function FlaskView({
  stage,
  salt,
  label,
  size = 'w-25 phone:w-20',
}: {
  stage: FlaskStage;
  salt: SaltId;
  label: string;
  size?: string;
}) {
  const clip = useId();
  return (
    <figure className="flex flex-col items-center" data-flask data-stage={stage}>
      <svg viewBox="0 0 100 116" className={`h-auto ${size}`} role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <path d={`${FLASK_OUTLINE} z`} />
          </clipPath>
        </defs>
        {stage !== 'tom' && (
          <rect
            x={0}
            y={FLASK_LEVEL[stage]}
            width={100}
            height={116}
            fill={LIQUID_FILL[liquidOfSalt(salt)]}
            clipPath={`url(#${clip})`}
          />
        )}
        <path
          d={FLASK_OUTLINE}
          fill="none"
          stroke={GLASS}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1={29} y1={30} x2={51} y2={30} stroke="#1c1917" strokeWidth={1.5} />
        <text x={54} y={33} fontSize={8} fontWeight={700} fill="#44403c">
          100 mL
        </text>
        {stage === 'full' && <rect x={30} y={1} width={20} height={9} rx={2} fill="#a8a29e" />}
      </svg>
    </figure>
  );
}

// --------------------------------------------------------------- the glasses

const TUBE_OUTLINE = 'M10 6 v78 a12 12 0 0 0 24 0 v-78';

/** Bubbles rising from a piece of metal: drawn still, since nothing here is animated. */
const BUBBLES = [
  { x: 22, y: 70, r: 2.2 },
  { x: 17, y: 60, r: 1.8 },
  { x: 27, y: 55, r: 2.4 },
  { x: 21, y: 44, r: 1.6 },
  { x: 16, y: 34, r: 2 },
  { x: 27, y: 30, r: 1.7 },
  { x: 22, y: 20, r: 2.2 },
];
const FEW = [0, 3, 6];

function liquidIn(glass: Glass, after: boolean): Liquid | null {
  if (glass.part === 3) return after ? 'litlaus' : null;
  if (glass.ion !== 'Cu') return 'litlaus';
  return after ? 'ljosbla' : 'bla';
}

/**
 * One test tube of part 2 or 3. Before, part 2's tubes hold their solutions
 * and part 3's their pieces of metal; after, each shows what the group would
 * write down: nothing, a brown coat on the piece, or bubbles.
 */
export function TubeView({
  glass,
  after,
  size = 'w-10 phone:w-8',
}: {
  glass: Glass;
  after: boolean;
  size?: string;
}) {
  const clip = useId();
  const liquid = liquidIn(glass, after);
  const piece = after || glass.part === 3;
  const sign = after ? glass.sign : 'engin';
  const bubbles =
    sign === 'margar-bolur' ? BUBBLES : sign === 'faar-bolur' ? FEW.map((i) => BUBBLES[i]) : [];
  // The acid covers less of the tube than the 5 mL of salt solution.
  const level = glass.part === 2 ? 52 : 12;
  return (
    <figure
      className="flex flex-col items-center"
      data-glass={glass.key}
      data-sign={sign}
      data-after={after}
    >
      <svg
        viewBox="0 0 44 102"
        className={`h-auto ${size}`}
        role="img"
        aria-label={glassLabel(glass, after)}
      >
        <defs>
          <clipPath id={clip}>
            <path d={`${TUBE_OUTLINE} z`} />
          </clipPath>
        </defs>
        {liquid && (
          <rect
            x={0}
            y={level}
            width={44}
            height={102}
            fill={LIQUID_FILL[liquid]}
            clipPath={`url(#${clip})`}
          />
        )}
        {piece && (
          <rect
            x={18}
            y={sign === 'margar-bolur' ? 80 : 74}
            width={8}
            height={sign === 'margar-bolur' ? 12 : 18}
            rx={2}
            transform="rotate(14 22 84)"
            fill={glass.metal === 'Cu' ? COPPER : METAL}
            stroke={sign === 'kopar' ? COPPER : glass.metal === 'Cu' ? COPPER : '#94a3b8'}
            strokeWidth={sign === 'kopar' ? 3 : 1}
          />
        )}
        {bubbles.map((bubble) => (
          <circle
            key={`${bubble.x}-${bubble.y}`}
            cx={bubble.x}
            cy={bubble.y}
            r={bubble.r}
            fill="#ffffff"
            stroke={GLASS}
            strokeWidth={0.9}
          />
        ))}
        <path
          d={TUBE_OUTLINE}
          fill="none"
          stroke={GLASS}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1={7} y1={6} x2={37} y2={6} stroke={GLASS} strokeWidth={2.5} strokeLinecap="round" />
      </svg>
      <figcaption className="mt-1 text-center text-xs leading-tight text-warm-600">
        <span className="block font-bold text-warm-800">Glas {glass.number}</span>
        {glass.contents}
      </figcaption>
    </figure>
  );
}

/** The glasses of one part in the rack, in the worksheet's order. */
export function TubeRack({
  glasses,
  after,
  caption,
}: {
  glasses: Glass[];
  after: boolean;
  /** Says which moment the rack shows, where two racks stand on one screen. */
  caption?: string;
}) {
  return (
    <div data-tube-rack>
      {caption && (
        <p className="mb-1 text-center text-xs font-bold uppercase tracking-wide text-warm-600">
          {caption}
        </p>
      )}
      <div className="flex items-start justify-center gap-5 phone:gap-3">
        {glasses.map((glass) => (
          <TubeView key={glass.key} glass={glass} after={after} />
        ))}
      </div>
    </div>
  );
}

/** Two tools side by side on the bench. */
export function Tools({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

// ------------------------------------------------------------- data and text

/** A few numbers set beside the field they are needed for. */
export function Facts({ caption, rows }: { caption: string; rows: [string, string][] }) {
  return (
    <div data-facts>
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-warm-600">{caption}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="font-semibold text-warm-700">{name}</dt>
            <dd className="text-right tabular-nums text-warm-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** An equation the student has already settled, set beside the question about it. */
export function EquationLine({ caption, equation }: { caption: string; equation: string }) {
  return (
    <div data-equation-line>
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-warm-600">{caption}</p>
      <p className="font-semibold text-warm-900">{equation}</p>
    </div>
  );
}

/** A heading over the fields of one side of the equation. */
export function FieldGroup({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={heading} className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-warm-600">{heading}</p>
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ choosing

const CHOICE =
  'min-h-11 w-full rounded-xl border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed';
const CHOSEN = 'border-kvenno-orange bg-orange-50 text-warm-900';

/** The two salts of part 1: the group picks the one it was given. */
export function SaltPicker({
  salts,
  selected,
  onSelect,
  label,
}: {
  salts: Salt[];
  selected: SaltId | null;
  onSelect: (id: SaltId) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {salts.map((salt) => {
        const chosen = selected === salt.id;
        return (
          <button
            key={salt.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onSelect(salt.id)}
            className={`${CHOICE} ${
              chosen ? CHOSEN : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
            }`}
            data-salt={salt.id}
          >
            <span className="block font-bold text-warm-900">{salt.formula}</span>
            <span className="block text-sm">{salt.name}</span>
          </button>
        );
      })}
    </div>
  );
}
