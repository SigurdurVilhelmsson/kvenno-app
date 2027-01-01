import { useCallback, useEffect } from 'react';

import { useKept } from '../../hooks/useKept';

/**
 * Which version of its tasks a section poses. A calculation is written out two or three times
 * with other numbers, each with its own checked answer, and a run poses one set of them: the
 * first run always the first, the next one the second, and so on round again. One count serves
 * the whole section, so two tasks about the same cell change together.
 */

/** The games share an origin, so each keeps its counts under its own address. */
const keyOf = () => `kvenno-utgafur:${window.location.pathname}`;

function readRounds(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyOf()) ?? '{}');
    return saved && typeof saved === 'object' ? (saved as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/** The round a section opens on. A browser that keeps nothing always gets the first. */
export function nextRound(section: string): number {
  const round: unknown = readRounds()[section];
  return typeof round === 'number' && Number.isInteger(round) && round >= 0 ? round : 0;
}

/** A question of this round has been answered, so the next run poses the next one. */
export function markRound(section: string, round: number): void {
  try {
    localStorage.setItem(keyOf(), JSON.stringify({ ...readRounds(), [section]: round + 1 }));
  } catch {
    // Without storage the first versions stand again, which is no worse than one version.
  }
}

/** The one of `versions` that round `round` poses. */
export const versionAt = <T>(versions: readonly T[], round: number): T =>
  versions[round % versions.length];

/** Under the result of a section whose tasks have versions. */
export const NEW_NUMBERS_NOTE = 'Ef þú æfir aftur eru aðrar tölur í sumum verkefnunum.';

/**
 * The round of a run, kept through a reload. `answered` says that a question has been answered;
 * `renew` is for a fresh run, never for one that asks the missed questions again, since those are
 * to be the same questions. A section that mounts its run anew for `Æfa aftur` has no use for
 * `renew`: it passes `repeating`, whether this run asks the missed questions again, and a run that
 * does opens on the round just played.
 */
export function useVersions(
  section: string,
  answered: boolean,
  repeating = false
): { round: number; renew: () => void } {
  const [round, setRound] = useKept('useVersions.round', () =>
    Math.max(0, nextRound(section) - (repeating ? 1 : 0))
  );
  useEffect(() => {
    if (answered) markRound(section, round);
  }, [answered, section, round]);
  const renew = useCallback(() => setRound(nextRound(section)), [section, setRound]);
  return { round, renew };
}
