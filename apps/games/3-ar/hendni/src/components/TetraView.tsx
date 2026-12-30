import { useEffect, useRef, useState } from 'react';

import { ELEMENT_VISUALS } from '@shared/components/AnimatedMolecule/molecule.constants';
import { Ball, Stick } from '@shared/components/Shaded';

import {
  inWords,
  PLACE_NAMES,
  PLACES,
  rotate,
  seen,
  THIRD,
  type Groups,
  type Turn,
} from '../engine/tetra';

const WIDTH = 150;
const HEIGHT = 158;
const BOND = 58;
const CENTRE = { x: WIDTH / 2, y: 76 };
const TURN_MS = 420;

const RADIUS: Record<string, number> = { H: 15, F: 17, Cl: 21, Br: 23 };
const BLACK = '#1c1917';

interface TetraViewProps {
  groups: Groups;
  label?: string;
  /** The last turn, and how many there have been: a new count plays the turn. */
  spin?: { turn: Turn; count: number };
  /** Places that hold the same group as the other molecule. */
  matched?: readonly boolean[];
  /** Every ball is a button. */
  onBall?: (place: number) => void;
}

/** How far into the turn the picture is, 1 when it stands still. */
function useTurn(count: number): number {
  const [share, setShare] = useState(1);
  const played = useRef(count);
  useEffect(() => {
    if (played.current === count) return undefined;
    played.current = count;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (count === 0 || still) {
      setShare(1);
      return undefined;
    }
    let frame = 0;
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const at = Math.min(1, (now - start) / TURN_MS);
      setShare(1 - (1 - at) ** 3);
      if (at < 1) frame = requestAnimationFrame(step);
    };
    setShare(0);
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      setShare(1);
    };
  }, [count, setShare]);
  return share;
}

/** A carbon with four groups as a ball-and-stick model, seen from a little above. */
export function TetraView({ groups, label, spin, matched, onBall }: TetraViewProps) {
  const share = useTurn(spin?.count ?? 0);
  // The groups are already where the turn takes them, so the picture starts a third of a turn back.
  const back = spin && share < 1 ? (share - 1) * THIRD : 0;
  const balls = groups.map((group, place) => {
    const at = seen(
      back === 0 ? PLACES[place] : rotate(PLACES[place], PLACES[spin!.turn.about], back)
    );
    return { group, place, x: CENTRE.x + at.x * BOND, y: CENTRE.y + at.y * BOND, near: at.near };
  });
  const behind = balls.filter(({ near }) => near <= 0).sort((a, b) => a.near - b.near);
  const before = balls.filter(({ near }) => near > 0).sort((a, b) => a.near - b.near);

  const stick = ({ place, x, y }: (typeof balls)[number]) => (
    <Stick key={`s${place}`} x1={CENTRE.x} y1={CENTRE.y} x2={x} y2={y} color="#8b8f98" width={7} />
  );
  const ball = ({ group, place, x, y, near }: (typeof balls)[number]) => {
    // A nearer ball is drawn a little larger.
    const r = RADIUS[group] * (1 + near * 0.08);
    return (
      <g key={`b${place}`} data-ball={group}>
        {matched?.[place] && share === 1 && (
          <circle cx={x} cy={y} r={r + 4} fill="none" className="stroke-teal-600" strokeWidth={3} />
        )}
        <Ball
          x={x}
          y={y}
          r={r}
          color={ELEMENT_VISUALS[group].color}
          text={group}
          textSize={13}
          textColor={group === 'Br' ? '#ffffff' : BLACK}
          stroke={group === 'H' ? '#9CA3AF' : undefined}
        />
      </g>
    );
  };

  return (
    <div
      {...(onBall ? { role: 'group' } : { role: 'img' })}
      aria-label={label ?? inWords(groups)}
      data-tetra={groups.join('-')}
      className="relative mx-auto"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        width={WIDTH}
        height={HEIGHT}
      >
        {behind.map(stick)}
        {behind.map(ball)}
        <Ball x={CENTRE.x} y={CENTRE.y} r={16} color={ELEMENT_VISUALS.C.color} />
        {before.map(stick)}
        {before.map(ball)}
      </svg>
      {onBall &&
        balls.map(({ group, place, x, y }) => (
          <button
            key={place}
            type="button"
            data-press-ball={place}
            aria-label={`${PLACE_NAMES[place]}: ${group}. Skipta um atóm`}
            onClick={() => onBall(place)}
            className="absolute rounded-full"
            style={{ left: x - 23, top: y - 23, width: 46, height: 46 }}
          />
        ))}
    </div>
  );
}
