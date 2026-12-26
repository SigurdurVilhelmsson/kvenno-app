import { useIsPhone } from '@shared/utils';

import { KIND_LABELS, KIND_STYLES } from '../data/ratios';
import {
  sideValue,
  type Equivalence,
  type EquivalenceSide,
  type OrientedRatio,
} from '../engine/units';

// A card states a fact, so it prints the value exactly as the engine uses it.
const sideLabel = (side: EquivalenceSide): string =>
  `${sideValue(side)} ${side.unit}${side.species ? ` ${side.species}` : ''}`;

/**
 * One side of a ratio, as text that wraps only between the number and the unit.
 *
 * On a phone a side can be wider than its card (`6,022 × 10²³ formúlueiningar
 * NaCl`), and a free wrap splits the number from its power of ten or the unit
 * from its substance. Each half is kept whole instead.
 */
function SideText({ side }: { side: EquivalenceSide }) {
  return (
    <>
      <span className="whitespace-nowrap">{sideValue(side)}</span>{' '}
      <span className="whitespace-nowrap">
        {side.unit}
        {side.species ? ` ${side.species}` : ''}
      </span>
    </>
  );
}

interface PoolCardProps {
  equivalence: Equivalence;
  onAdd: () => void;
  disabled?: boolean;
  /** Extra classes, for the pool's phone layout. */
  className?: string;
}

/**
 * A card in the pool, shown as an *equivalence* rather than a fraction.
 *
 * 24,31 g Mg = 1 mol Mg is a fact about magnesium; which way up to write it is a
 * decision the student makes when placing it. Keeping the pool un-oriented is
 * what makes "the ratio is upside down" a move inside the game rather than a
 * different card they should have picked.
 */
export function PoolCard({ equivalence, onAdd, disabled, className = '' }: PoolCardProps) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      className={`game-btn w-full rounded-lg border-2 p-3 text-left transition hover:shadow-md disabled:opacity-40 phone:flex phone:flex-col phone:p-2 ${KIND_STYLES[equivalence.kind]} ${className}`}
      aria-label={`Bæta við hlutfalli: ${sideLabel(equivalence.left)} jafngildir ${sideLabel(equivalence.right)}`}
    >
      <span className="mb-1 block text-[12px] font-semibold uppercase tracking-wide opacity-70 md:text-[11px]">
        {KIND_LABELS[equivalence.kind]}
      </span>
      <span className="block text-sm font-medium">
        {/* A narrow card breaks at the equals sign before it breaks inside a side. */}
        <span className="inline-block">
          <SideText side={equivalence.left} /> <span className="opacity-60">=</span>
        </span>{' '}
        <span className="inline-block">
          <SideText side={equivalence.right} />
        </span>
      </span>
      {equivalence.source && (
        <span className="mt-1 block text-xs opacity-70">{equivalence.source}</span>
      )}
    </button>
  );
}

interface RatioFractionProps {
  ratio: OrientedRatio;
  /** Whether this step cancelled the ratio's numerator / denominator. */
  marks?: { num: boolean; den: boolean };
  className?: string;
}

/**
 * An oriented ratio drawn as a real fraction, with a rule between the halves.
 *
 * Which way up it is *is* the skill, and the rule alone says nothing to a
 * screen reader, so the bar is also spoken.
 */
export function RatioFraction({ ratio, marks, className }: RatioFractionProps) {
  return (
    <span className={`inline-flex flex-col items-center leading-tight ${className ?? ''}`}>
      <span className={`px-2 text-center ${marks?.num ? 'unit-cancelled' : ''}`}>
        <SideText side={ratio.num} />
      </span>
      <span className="sr-only"> deilt með </span>
      <span className="w-full border-t-2 border-current" aria-hidden="true" />
      <span className={`px-2 text-center ${marks?.den ? 'unit-cancelled' : ''}`}>
        <SideText side={ratio.den} />
      </span>
    </span>
  );
}

interface ChainCardProps {
  ratio: OrientedRatio;
  position: number;
  /**
   * Turn the card over and take it back out. Without them the card is shown
   * read-only, as the chain is while the student predicts its outcome.
   */
  onFlip?: () => void;
  onRemove?: () => void;
}

/**
 * A placed card: a fraction the student can turn over or take back out.
 *
 * On a phone its two buttons sit beside the fraction rather than under it, so
 * the card is one button tall: the chain is a single row there (`ChainRow`),
 * and its height is what a pinned strip costs.
 */
export function ChainCard({ ratio, position, onFlip, onRemove }: ChainCardProps) {
  const { equivalence } = ratio;
  // On a phone the turn button shows its arrow only, so the card stays one
  // row narrow; its name, from aria-label, is the same everywhere.
  const phone = useIsPhone();

  return (
    <div
      className={`rounded-lg border-2 p-2 text-sm phone:flex phone:items-center phone:gap-1 phone:p-1 ${KIND_STYLES[equivalence.kind]}`}
    >
      <div className="flex items-center justify-center px-1 py-1 phone:py-0">
        <RatioFraction ratio={ratio} />
      </div>
      {onFlip && onRemove && (
        <div className="mt-1 flex gap-1 phone:mt-0">
          <button
            type="button"
            onClick={onFlip}
            className="game-btn flex-1 rounded border border-current/30 px-2 py-1 text-xs font-medium hover:bg-white/60 pointer-coarse:min-h-11 phone:min-w-11 phone:text-sm"
            aria-label={`Snúa við hlutfalli númer ${position}`}
          >
            {phone ? '⇅' : '⇅ Snúa við'}
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="game-btn rounded border border-current/30 px-2 py-1 text-xs font-medium hover:bg-white/60 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
            aria-label={`Fjarlægja hlutfall númer ${position}`}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
