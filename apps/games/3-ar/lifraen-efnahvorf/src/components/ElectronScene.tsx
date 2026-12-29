import { useMemo, type Ref } from 'react';

import {
  atomOf,
  bondKey,
  chargeOf,
  isOverfull,
  type Arrow,
  type Scene,
  type SceneAtom,
  type Source,
} from '../engine/push';
import {
  away,
  boundsOf,
  CHARGE_REACH,
  chargeAngle,
  alongArrow,
  drawArrows,
  HYDROGEN_REACH,
  LETTER,
  PAIR_REACH,
  pairAngles,
  partialAngle,
} from '../engine/sceneLayout';
import { atomInWords, bondInWords } from '../engine/sceneWords';

/**
 * Molecules and ions as Lewis formulas, with the electrons an arrow can move: every lone pair
 * as two blue dots, every charge written on its atom. Curved arrows are drawn over them in the
 * same blue, since an arrow is a pair of electrons on its way.
 *
 * With `onAtom` or `onBond` the atoms or the bonds are buttons. What the student has picked has
 * an orange ring, as everywhere. An atom with more electrons than its shell holds has an amber
 * one, with the number of its bonds, so that a wrong arrow is seen for what it makes.
 */

export interface ElectronSceneProps {
  scene: Scene;
  /** What the drawing shows, for a screen reader. */
  label: string;
  arrows?: readonly Arrow[];
  /** The atom or bond the arrow being drawn starts from. */
  picked?: Source | null;
  /** An atom or a bond the question is about. */
  marked?: Source | null;
  /** Leaves the lone pairs out, for a question about where they are. */
  hidePairs?: boolean;
  /** Partial charges, by atom. */
  partial?: Readonly<Record<string, 'δ+' | 'δ−'>>;
  onAtom?: (id: string) => void;
  onBond?: (key: string) => void;
  /** Draw it at this size. The letters shrink no further than 12 px. */
  scale?: number;
  rootRef?: Ref<HTMLDivElement>;
}

const HYDROGENS = ['', 'H', 'H₂', 'H₃'];
/** The ring round a pressed, marked or overfull atom. */
const RING = 14;

/** Half the width of an element's letters, in px at full size. */
const half = (atom: SceneAtom) =>
  atom.element === 'I' ? 3 : atom.element.length === 2 ? LETTER * 0.56 : LETTER * 0.38;

export function ElectronScene({
  scene,
  label,
  arrows = [],
  picked,
  marked,
  hidePairs = false,
  partial = {},
  onAtom,
  onBond,
  scale = 1,
  rootRef,
}: ElectronSceneProps) {
  const box = useMemo(() => boundsOf(scene), [scene]);
  // The bow of an arrow may leave the box of the letters.
  const drawn = drawArrows(scene, arrows);
  const heights = drawn.flatMap(alongArrow).map(({ y }) => y);
  const top = Math.min(box.top, ...heights.map((y) => y - 6));
  const bottom = Math.max(box.top + box.height, ...heights.map((y) => y + 6));
  const height = bottom - top;
  const pressable = onAtom !== undefined || onBond !== undefined;
  const isPicked = (source: Source | null | undefined, atom?: string, bond?: string) =>
    source !== null &&
    source !== undefined &&
    ('atom' in source ? source.atom === atom : source.bond === bond);
  const place = (x: number, y: number, size: number) => ({
    left: (x - box.left) * scale - size / 2,
    top: (y - top) * scale - size / 2,
    width: size,
    height: size,
  });

  return (
    <div
      ref={rootRef}
      {...(pressable ? { role: 'group' } : { role: 'img' })}
      aria-label={label}
      data-electron-scene
      className="relative mx-auto outline-none"
      style={{ width: box.width * scale, height: height * scale }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-visible"
        width={box.width * scale}
        height={height * scale}
        viewBox={`${box.left} ${top} ${box.width} ${height}`}
      >
        {scene.bonds.map((bond) => {
          const [a, b] = [atomOf(scene, bond.a), atomOf(scene, bond.b)];
          const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
          const across = { x: -along.y, y: along.x };
          const offsets = bond.order === 1 ? [0] : bond.order === 2 ? [-3.5, 3.5] : [-6, 0, 6];
          const isMarked = isPicked(marked, undefined, bondKey(bond));
          const isChosen = isPicked(picked, undefined, bondKey(bond));
          return (
            <g key={bondKey(bond)} data-scene-bond={bondKey(bond)}>
              {(isMarked || isChosen) && (
                <ellipse
                  cx={(a.x + b.x) / 2}
                  cy={(a.y + b.y) / 2}
                  rx={length * 0.33}
                  ry={13}
                  transform={`rotate(${(Math.atan2(along.y, along.x) * 180) / Math.PI} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}
                  className={
                    isChosen
                      ? 'fill-orange-50 stroke-kvenno-orange'
                      : 'fill-teal-50 stroke-teal-700'
                  }
                  strokeWidth={2.5}
                />
              )}
              {offsets.map((offset) => (
                <line
                  key={offset}
                  x1={a.x + along.x * 13 + across.x * offset}
                  y1={a.y + along.y * 13 + across.y * offset}
                  x2={b.x - along.x * 13 + across.x * offset}
                  y2={b.y - along.y * 13 + across.y * offset}
                  className="stroke-warm-600"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              ))}
            </g>
          );
        })}
        {scene.atoms.map((atom) => {
          const charge = chargeOf(scene, atom.id);
          const full = isOverfull(scene, atom.id);
          const chosen = isPicked(picked, atom.id);
          const ringed = isPicked(marked, atom.id);
          // The hydrogens written beside a letter step out of its ring.
          const circled = full || chosen || ringed;
          const badge = away(atom, chargeAngle(scene, atom), CHARGE_REACH);
          const share = away(atom, partialAngle(scene, atom, drawn), CHARGE_REACH);
          const left = atom.side === 'left';
          return (
            <g key={atom.id} data-scene-atom={atom.id} data-charge={charge}>
              {circled && (
                <circle
                  cx={atom.x}
                  cy={atom.y}
                  r={RING}
                  data-overfull={full || undefined}
                  className={
                    full
                      ? 'fill-amber-100 stroke-amber-600'
                      : chosen
                        ? 'fill-orange-50 stroke-kvenno-orange'
                        : 'fill-teal-50 stroke-teal-700'
                  }
                  strokeWidth={2.5}
                />
              )}
              {(atom.drawn ?? []).map((angle) => {
                const [from, to, at] = [13, HYDROGEN_REACH - 7, HYDROGEN_REACH].map((by) =>
                  away(atom, angle, by)
                );
                return (
                  <g key={angle}>
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      className="stroke-warm-600"
                      strokeWidth={2}
                    />
                    <text
                      x={at.x}
                      y={at.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-warm-900 font-bold"
                      fontSize={13}
                    >
                      H
                    </text>
                  </g>
                );
              })}
              <text
                x={atom.x}
                y={atom.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-warm-900 font-bold"
                fontSize={LETTER}
              >
                {atom.element}
              </text>
              {atom.hydrogens > 0 && !atom.drawn && (
                <text
                  x={atom.x + (left ? -1 : 1) * (circled ? RING + 2 : half(atom) + 1)}
                  y={atom.y}
                  textAnchor={left ? 'end' : 'start'}
                  dominantBaseline="central"
                  className="fill-warm-900 font-bold"
                  fontSize={LETTER}
                >
                  {HYDROGENS[atom.hydrogens]}
                </text>
              )}
              {(hidePairs ? [] : pairAngles(scene, atom)).map((angle) => {
                const middle = away(atom, angle, PAIR_REACH);
                return [-4, 4].map((by) => {
                  const dot = away(middle, angle + 90, by);
                  return (
                    <circle
                      key={`${angle}${by}`}
                      data-pair-dot
                      cx={dot.x}
                      cy={dot.y}
                      r={2.4}
                      className="fill-blue-600"
                    />
                  );
                });
              })}
              {charge !== 0 && (
                <text
                  x={badge.x}
                  y={badge.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-warm-900 font-bold"
                  fontSize={18}
                >
                  {charge > 0 ? '+' : '−'}
                  {Math.abs(charge) > 1 ? Math.abs(charge) : ''}
                </text>
              )}
              {partial[atom.id] && (
                <text
                  x={share.x + (share.x > atom.x ? 3 : -3)}
                  y={share.y - (share.y < atom.y ? 2 : 0)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-warm-700 font-bold"
                  fontSize={14}
                >
                  {partial[atom.id]}
                </text>
              )}
            </g>
          );
        })}
        {drawn.map(({ start, bend, end }, index) => {
          const heading = Math.atan2(end.y - bend.y, end.x - bend.x);
          const wing = (by: number) => ({
            x: end.x - 11 * Math.cos(heading + by),
            y: end.y - 11 * Math.sin(heading + by),
          });
          const [one, other] = [wing(0.42), wing(-0.42)];
          const neck = { x: end.x - 7 * Math.cos(heading), y: end.y - 7 * Math.sin(heading) };
          return (
            <g key={index} data-curved-arrow>
              <path
                d={`M ${start.x} ${start.y} Q ${bend.x} ${bend.y} ${neck.x} ${neck.y}`}
                fill="none"
                className="stroke-blue-600"
                strokeWidth={2.75}
                strokeLinecap="round"
              />
              <path
                d={`M ${end.x} ${end.y} L ${one.x} ${one.y} L ${other.x} ${other.y} Z`}
                className="fill-blue-600"
              />
            </g>
          );
        })}
      </svg>
      {onBond &&
        scene.bonds.map((bond) => {
          const [a, b] = [atomOf(scene, bond.a), atomOf(scene, bond.b)];
          const key = bondKey(bond);
          return (
            <button
              key={key}
              type="button"
              data-press-bond={key}
              aria-pressed={isPicked(picked, undefined, key)}
              aria-label={bondInWords(scene, key)}
              onClick={() => onBond(key)}
              className="absolute rounded-full"
              style={place((a.x + b.x) / 2, (a.y + b.y) / 2, 32)}
            />
          );
        })}
      {onAtom &&
        scene.atoms.map((atom) => (
          <button
            key={atom.id}
            type="button"
            data-press-atom={atom.id}
            aria-pressed={isPicked(picked, atom.id)}
            aria-label={atomInWords(scene, atom.id)}
            onClick={() => onAtom(atom.id)}
            className="absolute rounded-full"
            style={place(atom.x, atom.y, 40)}
          />
        ))}
    </div>
  );
}
