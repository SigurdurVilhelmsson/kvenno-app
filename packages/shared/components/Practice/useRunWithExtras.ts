import { useCallback } from 'react';

import { useKept } from '../../hooks/useKept';
import { usePracticeRun } from './usePracticeRun';
import type { PracticeRun, RunStart } from './usePracticeRun';

/**
 * A counted section whose last items go beyond the course (`Ítarefni`).
 *
 * Siggi's ruling, 2026-12-23: a level counts its taught items only; the Ítarefni items
 * follow, marked, and a student may stop before them. So the taught items make one run that
 * ends in the section's result, `N af M rétt` over the taught items alone, and the result
 * offers the Ítarefni items (`ResultScreen`'s `extras`). They are a second run that is never
 * counted and leads back to the same result.
 */
export interface RunWithExtras {
  /** The run on screen: over the taught items, or over the Ítarefni items once opened. */
  run: PracticeRun;
  /** True while the Ítarefni items are on screen. Index them with `run.index`. */
  inExtras: boolean;
  /** True when the result is on screen: the taught items are done and no Ítarefni run is open. */
  showResult: boolean;
  /** The section's result: right answers among the taught items. */
  correctCount: number;
  /** How many taught items the section counts. */
  total: number;
  /** How many Ítarefni items follow. With none, `ResultScreen` gets no `extras`. */
  extraCount: number;
  /** From the result: starts the Ítarefni items at the first. */
  openExtras: () => void;
  /** `Æfa aftur`: the taught items again from the first, the count at nothing. As `usePracticeRun`'s. */
  restart: () => RunStart;
  /** Changes with every swap between the taught items, the result and the Ítarefni items. */
  screenKey: string;
}

export function useRunWithExtras(taughtCount: number, extraCount: number): RunWithExtras {
  const taught = usePracticeRun(taughtCount, { name: 'taught' });
  const extras = usePracticeRun(Math.max(extraCount, 1), { name: 'extras', counted: false });
  const [inExtras, setInExtras] = useKept('useRunWithExtras.inExtras', false);
  const [round, setRound] = useKept('useRunWithExtras.round', 0);

  const { restart: restartTaught } = taught;
  const { restart: restartExtras } = extras;

  const openExtras = useCallback(() => {
    if (extraCount === 0) return;
    restartExtras();
    setInExtras(true);
    setRound((n) => n + 1);
  }, [extraCount, restartExtras, setInExtras, setRound]);

  const restart = useCallback(() => {
    const start = restartTaught();
    setInExtras(false);
    setRound((n) => n + 1);
    return start;
  }, [restartTaught, setInExtras, setRound]);

  const playingExtras = inExtras && !extras.done;
  const showResult = taught.done && !playingExtras;

  return {
    run: playingExtras ? extras : taught,
    inExtras: playingExtras,
    showResult,
    correctCount: taught.correctCount,
    total: taught.total,
    extraCount,
    openExtras,
    restart,
    screenKey: showResult ? `result-${round}` : `${playingExtras ? 'extras' : 'taught'}-${round}`,
  };
}
