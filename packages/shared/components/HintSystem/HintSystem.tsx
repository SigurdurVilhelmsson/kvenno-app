import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { useKept } from '../../hooks/useKept';
import {
  TieredHints,
  HintTierKey,
  HINT_TIER_ORDER,
  HINT_TIER_LABELS,
  HINT_MULTIPLIERS,
} from '../../types/hint.types';
import { focusTarget } from '../../utils/reveal';
import { HINT_COST_WORDS } from '../Practice/PracticeActions';
import { usePresenceExiting } from '../Transition/Transition';
import { HintTier } from './HintTier';

interface HintSystemProps {
  /** The 4-tier hints object */
  hints: TieredHints;
  /** Base points for the question (default: 20) */
  basePoints?: number;
  /** Called when a hint is revealed */
  onHintUsed?: (tier: 1 | 2 | 3 | 4, pointMultiplier: number) => void;
  /** Called when point multiplier changes */
  onPointsChange?: (multiplier: number) => void;
  /**
   * Freeze the component once the question is answered (e.g. while feedback
   * shows). No more tiers can be opened, but the ones already revealed stay
   * visible, read-only. With none revealed, nothing renders — and nothing
   * renders either while an enclosing Presence is fading the hints out, since
   * they are leaving anyway.
   */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Reset hint state (increment to reset) */
  resetKey?: number;
  /**
   * Show the "Stig: x / y" indicator that tells the student what the revealed
   * tiers have cost them. Defaults to true, which is what the games that
   * actually apply `onPointsChange` want. Pass false in a game where hints are
   * free — otherwise the indicator announces a penalty nothing deducts.
   */
  showPointCost?: boolean;
  /**
   * How many tiers are already open when the component mounts, and after each
   * `resetKey` change; 0 by default. For a game that renders its HintSystem in
   * one of two places (one on a phone, another on desktop) and so remounts it
   * when the layout changes: the game keeps the count (from `onHintUsed`) and
   * passes it back, so the student's open tiers survive the move. Neither
   * callback fires for tiers opened this way — they were paid for already.
   */
  startRevealed?: number;
  /**
   * The tier whose hint states the answer, where the game does not count a right
   * answer given after it. That tier's button says so under the tier's name,
   * before the student opens it, in the words `HintButton costs` uses
   * (`docs/game-ux-standard.md`). The other tiers' buttons are unchanged: an
   * earlier tier costs nothing, and after this one there is nothing left to lose.
   */
  costsAtTier?: 1 | 2 | 3 | 4;
}

/**
 * Tiered Hint System Component
 *
 * Provides a 4-tier progressive hint system:
 * 1. Topic reminder (80% points)
 * 2. Strategy hint (60% points)
 * 3. Formula/method (40% points)
 * 4. Worked solution (40% points)
 *
 * Usage:
 * ```tsx
 * <HintSystem
 *   hints={challenge.hints}
 *   onHintUsed={(tier) => setHintsUsed(tier)}
 *   onPointsChange={setHintMultiplier}
 *   disabled={showFeedback}
 * />
 * ```
 */
export function HintSystem({
  hints,
  basePoints = 20,
  onHintUsed,
  onPointsChange,
  disabled = false,
  showPointCost = true,
  className = '',
  resetKey = 0,
  startRevealed = 0,
  costsAtTier,
}: HintSystemProps) {
  const start = Math.max(0, Math.min(HINT_TIER_ORDER.length, Math.floor(startRevealed)));
  const [revealedTiers, setRevealedTiers] = useKept<HintTierKey[]>('HintSystem.revealedTiers', () =>
    HINT_TIER_ORDER.slice(0, start)
  );
  const [currentTierIndex, setCurrentTierIndex] = useKept('HintSystem.currentTierIndex', start);
  const leaving = usePresenceExiting();
  // Read by the reset below, which must run only when resetKey changes.
  const startRef = useRef(start);
  startRef.current = start;

  // Reset state when resetKey changes (to `startRevealed` tiers, 0 by default)
  // and only then: on mount the opened tiers may be those a reload brought back.
  const resetFor = useRef(resetKey);
  useEffect(() => {
    if (resetFor.current === resetKey) return;
    resetFor.current = resetKey;
    setRevealedTiers(HINT_TIER_ORDER.slice(0, startRef.current));
    setCurrentTierIndex(startRef.current);
  }, [resetKey, setCurrentTierIndex, setRevealedTiers]);

  const allRevealed = currentTierIndex >= HINT_TIER_ORDER.length;
  const nextTier = allRevealed ? null : HINT_TIER_ORDER[currentTierIndex];
  const nextTierNumber = (currentTierIndex + 1) as 1 | 2 | 3 | 4;

  // Opening a tier moves focus to it, at every width (design P3.5, and the
  // pattern kinetics' single hint uses). Without this, opening the last tier
  // unmounted the focused button and dropped focus to <body>. Only a reveal the
  // student asked for moves focus — not `startRevealed` or a reset. The tier is
  // not in the tab order, so one Tab still reaches the next tier's button.
  const tiersRef = useRef<HTMLDivElement>(null);
  const focusNewTier = useRef(false);
  useLayoutEffect(() => {
    if (!focusNewTier.current) return;
    focusNewTier.current = false;
    const tiers = tiersRef.current?.children;
    const last = tiers?.[tiers.length - 1];
    focusTarget(last instanceof HTMLElement ? last : null);
  }, [revealedTiers.length]);

  const handleRevealHint = useCallback(() => {
    if (allRevealed || !nextTier) return;
    focusNewTier.current = true;

    const newTierIndex = currentTierIndex + 1;
    const tierKey = HINT_TIER_ORDER[currentTierIndex];
    const multiplier = HINT_MULTIPLIERS[newTierIndex];

    setRevealedTiers((prev) => [...prev, tierKey]);
    setCurrentTierIndex(newTierIndex);

    onHintUsed?.(newTierIndex as 1 | 2 | 3 | 4, multiplier);
    onPointsChange?.(multiplier);
  }, [
    allRevealed,
    nextTier,
    currentTierIndex,
    setRevealedTiers,
    setCurrentTierIndex,
    onHintUsed,
    onPointsChange,
  ]);

  // Disabled means the question has been answered: no more tiers can be opened.
  // The tiers the student already opened stay on screen, read-only. Removing
  // them took away text the student had just been reading and pulled the
  // feedback below up by their height. With nothing revealed there is nothing
  // to keep, so the component renders nothing, as it always has.
  //
  // The one exception is a HintSystem whose own Presence is fading it out
  // (ph-titration part 1 and equilibrium-shifter swap it for the feedback that
  // way). The tiers are leaving regardless, and keeping them through the fade
  // only lands the feedback below them and then jumps it up by their height
  // when the fade ends. There they go at once, exactly as before.
  if (disabled && (revealedTiers.length === 0 || leaving)) {
    return null;
  }

  return (
    <div className={`hint-system ${className}`}>
      {/* Revealed hints. The element stays in the same place when `disabled`
          flips, so React keeps the tiers mounted and their fade-in does not
          replay. */}
      {revealedTiers.length > 0 && (
        <div ref={tiersRef} className={disabled ? undefined : 'mb-3'}>
          {revealedTiers.map((tierKey, index) => (
            <HintTier
              key={tierKey}
              tier={tierKey}
              content={hints[tierKey]}
              animationDelay={index * 100}
            />
          ))}
        </div>
      )}

      {/* Hint button */}
      {!disabled && !allRevealed && nextTier && (
        <button
          onClick={handleRevealHint}
          className="
            w-full bg-yellow-100 hover:bg-yellow-200
            text-yellow-800 font-semibold
            py-3 px-4 rounded-xl
            transition-colors
            flex items-center justify-center gap-2
          "
          type="button"
          data-hint-costs={nextTierNumber === costsAtTier ? 'answer' : undefined}
        >
          <span>💡</span>
          <span>
            Vísbending {nextTierNumber}/4: {HINT_TIER_LABELS[nextTier]}
            {nextTierNumber === costsAtTier && (
              <>
                {' '}
                <span className="block text-xs font-normal">{HINT_COST_WORDS.answer.warning}</span>
              </>
            )}
          </span>
        </button>
      )}

      {/* All hints used message */}
      {!disabled && allRevealed && (
        <div className="text-center text-gray-600 text-sm py-2">Allar vísbendingar notaðar</div>
      )}

      {/* Point indicator */}
      {!disabled && showPointCost && revealedTiers.length > 0 && (
        <div className="text-center text-xs text-gray-600 mt-2">
          Stig: {Math.round(basePoints * HINT_MULTIPLIERS[currentTierIndex])} / {basePoints}
        </div>
      )}
    </div>
  );
}

export default HintSystem;
