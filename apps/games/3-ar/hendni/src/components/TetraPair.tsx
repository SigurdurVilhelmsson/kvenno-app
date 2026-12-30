import { type ReactNode } from 'react';

import { useKept } from '@shared/hooks';

import { SNUA, turned, VELTA, type Groups, type Turn } from '../engine/tetra';
import { TetraView } from './TetraView';

export const PLAIN_BUTTON =
  'min-h-11 rounded-lg border-2 border-warm-300 bg-white px-3 text-sm font-semibold text-warm-800 transition-colors hover:border-warm-400';

export interface Turning {
  groups: Groups;
  spin: { turn: Turn; count: number };
  turn: (turn: Turn) => void;
  /** Puts it in another position, with no turn shown. */
  put: (groups: Groups) => void;
}

/** A molecule the student can turn, a third of a circle at a time. */
export function useTurning(start: Groups): Turning {
  const [now, setNow] = useKept('useTurning.now', {
    groups: start,
    spin: { turn: SNUA, count: 0 },
  });
  return {
    ...now,
    turn: (turn) =>
      setNow(({ groups, spin }) => ({
        groups: turned(groups, turn),
        spin: { turn, count: spin.count + 1 },
      })),
    put: (groups) => setNow({ groups, spin: { turn: SNUA, count: 0 } }),
  };
}

/** The two turns: round the upright bond, and over on its side. */
export function TurnButtons({ turning, onTurn }: { turning: Turning; onTurn?: () => void }) {
  const press = (turn: Turn) => () => {
    turning.turn(turn);
    onTurn?.();
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={PLAIN_BUTTON} onClick={press(SNUA)}>
        Snúa
      </button>
      <button type="button" className={PLAIN_BUTTON} onClick={press(VELTA)}>
        Velta
      </button>
    </div>
  );
}

interface TetraPairProps {
  one: Groups;
  other: Turning | Groups;
  captions: readonly [string, string];
  /** The line of a mirror between them. */
  mirror?: boolean;
  matched?: readonly boolean[];
  onBall?: (place: number) => void;
  /** Under each of the two. */
  below?: readonly [ReactNode, ReactNode];
}

/** Two models side by side, the one on the right turned by the student where it can be. */
export function TetraPair({
  one,
  other,
  captions,
  mirror = false,
  matched,
  onBall,
  below,
}: TetraPairProps) {
  const right = 'groups' in other ? other : null;
  const side = (caption: string, view: ReactNode, under: ReactNode) => (
    <figure className="flex min-w-0 flex-col">
      <figcaption className="text-center text-xs font-semibold text-warm-600">{caption}</figcaption>
      {view}
      {under}
    </figure>
  );
  return (
    <div
      className={`mx-auto grid max-w-md grid-cols-2 gap-x-4 phone:gap-x-2 ${
        mirror
          ? 'relative before:absolute before:inset-y-0 before:left-1/2 before:border-l-2 before:border-dashed before:border-teal-600'
          : ''
      }`}
    >
      {side(captions[0], <TetraView groups={one} matched={matched} onBall={onBall} />, below?.[0])}
      {side(
        captions[1],
        <TetraView
          groups={right ? right.groups : (other as Groups)}
          spin={right?.spin}
          matched={matched}
        />,
        below?.[1]
      )}
    </div>
  );
}
