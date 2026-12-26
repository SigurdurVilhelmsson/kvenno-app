import type { ReactNode } from 'react';

import {
  Beaker,
  CardPicture,
  Flame,
  SmallMolecule,
  Unknown,
  WATER,
  darker,
  matte,
  metal,
} from '@shared/components';

/**
 * The picture on Nærmynd's opening card: water boiling in a pot, and one of its bubbles seen
 * close up. What the bubble holds is the question, so it is a question mark until the prediction
 * is in, and then whole H₂O molecules.
 */

const WIDTH = 480;
const HEIGHT = 168;
const POT = { x: 62, y: 38, width: 132, height: 86, level: 56 };
/** The bubble close up. */
const LENS = { x: 356, y: 84, r: 74 };
/** The bubble in the pot that the close-up shows. */
const ONE = { x: 168, y: 78, r: 7.5 };
const RISING = [
  { x: 88, y: 116, r: 3 },
  { x: 104, y: 104, r: 4.4 },
  { x: 122, y: 115, r: 3.2 },
  { x: 142, y: 108, r: 4.2 },
  { x: 92, y: 84, r: 5.6 },
  { x: 130, y: 88, r: 6 },
  { x: 112, y: 70, r: 6.6 },
  { x: 176, y: 113, r: 3.4 },
  { x: 146, y: 68, r: 6 },
];
/** Whole molecules, far apart as in a gas. */
const VAPOUR = [
  { x: -36, y: -34, turn: 20 },
  { x: 18, y: -46, turn: 160 },
  { x: 42, y: -8, turn: 75 },
  { x: -6, y: 0, turn: 250 },
  { x: -48, y: 16, turn: 110 },
  { x: 22, y: 40, turn: 320 },
  { x: -18, y: 46, turn: 40 },
];

/** A bubble in water: light inside, with its edge and a glint. */
export function Bubble({
  x,
  y,
  r,
  children,
}: {
  x: number;
  y: number;
  r: number;
  children?: ReactNode;
}) {
  return (
    <g data-bubble>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="#f6fcfe"
        stroke={darker(WATER, 0.28)}
        strokeWidth={Math.max(0.7, Math.min(2, r * 0.09))}
      />
      <path
        d={`M${x - r * 0.7} ${y - r * 0.26} A${r * 0.76} ${r * 0.76} 0 0 1 ${x - r * 0.22} ${y - r * 0.72}`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(0.7, Math.min(4, r * 0.16))}
        strokeLinecap="round"
      />
      {children}
    </g>
  );
}

export function OpeningPicture({ revealed }: { revealed: boolean }) {
  return (
    <CardPicture
      width={WIDTH}
      height={HEIGHT}
      label={`Vatn sýður í potti við 100 °C og bólur stíga upp í gegnum það. Ein bólan er sýnd í nærmynd: ${
        revealed
          ? `í henni eru ${VAPOUR.length} heilar H₂O-sameindir`
          : 'það sem er inni í henni er það sem spurt er um'
      }.`}
      columns={[
        { at: POT.x + POT.width / 2, name: 'Vatn sýður', value: '100 °C' },
        {
          at: LENS.x,
          name: 'Ein bóla í nærmynd',
          value: revealed ? 'Heilar H₂O-sameindir' : '?',
          asked: !revealed,
        },
      ]}
    >
      {/* The hob and the flames under the pot. */}
      {[92, 116, 140, 164].map((x) => (
        <Flame key={x} x={x} y={150} height={24} kind="gas" />
      ))}
      <rect x={70} y={150} width={116} height={10} rx={3} fill={matte('#4b5a64')} />
      <path d="M74 150 V130 H182 V150" fill="none" stroke="#4b5a64" strokeWidth={4} />
      {/* The pot is glass, so the bubbles show; its handles are metal. */}
      <rect x={36} y={62} width={28} height={9} rx={4} fill={metal('#94a3ad', 'across')} />
      <rect x={192} y={62} width={28} height={9} rx={4} fill={metal('#94a3ad', 'across')} />
      <Beaker {...POT} standing={false} line={2}>
        {RISING.map((b) => (
          <Bubble key={`${b.x}-${b.y}`} {...b} />
        ))}
        <Bubble {...ONE} />
      </Beaker>
      {/* Steam over the water. */}
      {[96, 126, 156].map((x) => (
        <path
          key={x}
          d={`M${x} 34 q-7 -8 0 -15 t0 -15`}
          fill="none"
          stroke="#c3d2da"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      <path
        d={`M${ONE.x + 1} ${ONE.y - ONE.r} L${LENS.x - LENS.r * 0.56} ${LENS.y - LENS.r * 0.83} M${ONE.x + 1} ${ONE.y + ONE.r} L${LENS.x - LENS.r * 0.56} ${LENS.y + LENS.r * 0.83}`}
        stroke="#7a7168"
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <Bubble {...LENS}>
        {revealed ? (
          VAPOUR.map((m) => (
            <g key={`${m.x}-${m.y}`} data-particle="H₂O">
              <SmallMolecule
                name="H2O"
                x={LENS.x + m.x}
                y={LENS.y + m.y}
                turn={m.turn}
                scale={1.9}
              />
            </g>
          ))
        ) : (
          <Unknown x={LENS.x} y={LENS.y} size={64} />
        )}
      </Bubble>
    </CardPicture>
  );
}
