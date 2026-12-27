import type { ReactNode } from 'react';

import {
  GLASS_LINE,
  Scattered,
  Vessel,
  darker,
  glare,
  glass,
  liquid as liquidPaint,
  matte,
} from '@shared/components';
import type { ScatterRegion } from '@shared/components';

import { sheetLabel, type Salt, type Surface } from '../data/lausnabekkur';
import type { SheetId } from '../utils/lausnabekkur';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const INK = '#1c1917';

// ------------------------------------------------------------------ the neck

/** Where the bottom of the curved surface stands, and its rim, in the neck's close-up. */
const SURFACE: Record<Surface, { rim: number; bottom: number }> = {
  undir: { rim: 26, bottom: 34 },
  a: { rim: 18, bottom: 26 },
  yfir: { rim: 8, bottom: 16 },
};
/** The mark on the neck, in the close-up's coordinates. */
const MARK_Y = 26;

/**
 * A close-up of the flask's neck: the mark and the curved surface of the
 * liquid. It is drawn beside an option whose text says the same, so it is
 * hidden from a screen reader.
 */
export function NeckView({ surface, liquid }: { surface: Surface; liquid: string }) {
  const { rim, bottom } = SURFACE[surface];
  const dip = 2 * bottom - rim;
  return (
    <svg
      viewBox="0 0 44 52"
      className="h-13 w-11 shrink-0 sm:h-16 sm:w-13.5 phone:h-13 phone:w-11"
      aria-hidden="true"
      data-neck
      data-surface={surface}
    >
      <rect x={9} width={26} height={52} fill={glass()} />
      <path d={`M9 ${rim} Q22 ${dip} 35 ${rim} V52 H9 Z`} fill={liquidPaint(liquid)} />
      <rect x={12} width={3} height={52} fill={glare()} />
      <path d="M9 0 V52 M35 0 V52" fill="none" stroke={GLASS_LINE} strokeWidth={2.2} />
      <line x1={5} y1={MARK_Y} x2={39} y2={MARK_Y} stroke={INK} strokeWidth={1.5} />
    </svg>
  );
}

// --------------------------------------------------------------- the pipette

const PIPETTE_TUBE =
  'M17 22 V46 C17 50 12 52 12 58 V76 C12 82 17 84 17 88 V104 L20 112 L23 104 V88 C23 84 28 82 28 76 V58 C28 52 23 50 23 46 V22';
/** The mark on the pipette's stem, above its belly. */
const PIPETTE_MARK = 32;

/** The pipette with its rubber bulb, empty or drawn up to its mark. */
export function PipetteView({
  filled,
  liquid,
  label,
}: {
  filled: boolean;
  liquid: string;
  label: string;
}) {
  return (
    <figure className="flex flex-col items-center" data-pipette data-filled={filled}>
      <svg viewBox="0 0 40 116" className="h-auto w-10 phone:w-8" role="img" aria-label={label}>
        <ellipse cx={20} cy={12} rx={9} ry={10} fill={matte('#7d8791')} />
        <rect x={16} y={18} width={8} height={6} rx={1.5} fill={matte('#7d8791')} />
        <Vessel
          outline={PIPETTE_TUBE}
          body={{ x: 12, width: 16 }}
          level={filled ? { y: PIPETTE_MARK, x: 20, rx: 2.6, ry: 0.7 } : null}
          bottom={112}
          color={liquid}
          glareAt={{ x: 14.4, y: 57, height: 18, width: 1.8 }}
          line={1.6}
        />
        <line x1={14} y1={PIPETTE_MARK} x2={26} y2={PIPETTE_MARK} stroke={INK} strokeWidth={1.5} />
      </svg>
    </figure>
  );
}

// ------------------------------------------------------------------ the prediction

/** Balls of salt in each flask of the prediction: as many before the water as after it. */
export const SALT_BALLS = 10;

/** Where the salt lies in a flask filled to each stage, for a ball of this radius. */
const SALT_ROOM: Record<'botn' | 'full', (r: number) => ScatterRegion> = {
  botn: (r) => ({ left: 19, right: 61, top: 101 + r, bottom: 108.6 - r }),
  full: (r) => ({
    left: 12 + r,
    right: 68 - r,
    top: 68,
    bottom: 108 - r,
    inside: (x, y) => ((x - 40) / (27 - r)) ** 2 + ((y - 89) / (20 - r)) ** 2 < 1,
  }),
};

/** The salt in the mæliflaska, handed to `FlaskView` as what lies in its liquid. */
export function SaltInFlask({ stage, color }: { stage: 'botn' | 'full'; color: string }) {
  return (
    <Scattered
      groups={[{ kind: 'salt', count: SALT_BALLS, color: darker(color, 0.4), r: 2.3 }]}
      room={SALT_ROOM[stage]}
      seed={3}
    />
  );
}

// ------------------------------------------------------------------ the bench

/** The tools of a station side by side. */
export function Tools({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

/** A tool with a word under it, where two flasks stand side by side. */
export function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      {children}
      <p className="mt-1 text-xs font-semibold text-warm-600">{name}</p>
    </div>
  );
}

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

// ------------------------------------------------------------------ choosing

const CHOICE =
  'min-h-11 w-full rounded-xl border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed';
const CHOSEN = 'border-kvenno-orange bg-orange-50 text-warm-900';

/** The two worksheets: the group picks the one it was given. */
export function SheetPicker({
  salts,
  selected,
  onSelect,
  label,
}: {
  salts: Salt[];
  selected: SheetId | null;
  onSelect: (id: SheetId) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {salts.map((salt) => {
        const chosen = selected === salt.id;
        const { title, detail } = sheetLabel(salt);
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
            data-sheet={salt.id}
          >
            <span className="block font-bold text-warm-900">{title}</span>
            <span className="block text-sm">{detail}</span>
          </button>
        );
      })}
    </div>
  );
}
