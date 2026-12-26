/**
 * The subshells by energy, 1s at the bottom: a column for each kind and a box for each orbital,
 * as the book draws them (Efnafræði 2e, kafli 6.4). Read from the bottom up it is the order they
 * fill in, which is how `level2-feedback.test.tsx` reads it. The order is the point, so the steps
 * are all the same height, and the caption says that they are not to scale.
 */
export const LADDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s'] as const;

const ORBITALS: Record<string, number> = { s: 1, p: 3, d: 5 };
/** Where each kind's column starts. */
const COLUMN: Record<string, number> = { s: 78, p: 140, d: 238 };
const BOX = 15;
const STEP = 23;
const TOP = 18;
const BASE = TOP + STEP * LADDER.length;
/** The one place where a shell is overtaken: 4s lies under 3d. */
const CROSSING = new Set(['4s', '3d']);

export function EnergyLadder() {
  return (
    <figure className="mx-auto w-full max-w-sm" data-energy-ladder>
      <svg
        viewBox={`0 0 320 ${BASE + 8}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`Undirhvolfin eftir orku, það lægsta fyrst: ${LADDER.join(', ')}.`}
      >
        <path
          d={`M22 ${BASE + 2}V${TOP + 4}m-5 7l5 -7l5 7`}
          fill="none"
          stroke="#57534e"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="22" y="12" textAnchor="middle" fontSize="11" fontWeight="600" fill="#44403c">
          Orka
        </text>
        {LADDER.map((name, i) => {
          const kind = name[1];
          const y = BASE - STEP * (i + 1) + 6;
          const x = COLUMN[kind];
          const crossing = CROSSING.has(name);
          return (
            <g key={name} data-subshell={name}>
              <text
                x={x - 5}
                y={y + BOX - 3}
                textAnchor="end"
                fontSize="12"
                fontWeight={crossing ? 700 : 500}
                fill={crossing ? '#92400e' : '#44403c'}
              >
                {name}
              </text>
              {Array.from({ length: ORBITALS[kind] }, (_, b) => (
                <rect
                  key={b}
                  x={x + b * BOX}
                  y={y}
                  width={BOX}
                  height={BOX}
                  fill={crossing ? '#fef3c7' : '#fff'}
                  stroke={crossing ? '#b45309' : '#78716c'}
                  strokeWidth="1.2"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-warm-600">
        Hver kassi er eitt svigrúm. Bilin eru ekki í réttum hlutföllum.
      </figcaption>
    </figure>
  );
}
