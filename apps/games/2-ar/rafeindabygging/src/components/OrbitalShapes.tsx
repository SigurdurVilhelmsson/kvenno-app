import { ball } from '@shared/components';

const S = '#0d9488';
const P = '#3b82f6';
const NUCLEUS = '#dc2626';

/** Two lobes of one p orbital, on either side of the nucleus. No shape is turned (its light would). */
const P_ORBITALS: { x: number; lobes: { dx: number; dy: number; rx: number; ry: number }[] }[] = [
  {
    x: 150,
    lobes: [
      { dx: -17, dy: 0, rx: 17, ry: 12 },
      { dx: 17, dy: 0, rx: 17, ry: 12 },
    ],
  },
  {
    x: 217,
    lobes: [
      { dx: 0, dy: -17, rx: 12, ry: 17 },
      { dx: 0, dy: 17, rx: 12, ry: 17 },
    ],
  },
  // Towards the reader and away: the near lobe is larger and lies over the far one.
  {
    x: 280,
    lobes: [
      { dx: 9, dy: -9, rx: 11, ry: 11 },
      { dx: -8, dy: 9, rx: 15, ry: 15 },
    ],
  },
];

const MIDDLE = 42;

/**
 * What an orbital looks like (Efnafræði 2e, kafli 6.3): one s orbital, a ball, and the three p
 * orbitals of a shell, each two lobes in a direction of its own. The red dot is the nucleus.
 */
export function OrbitalShapes() {
  return (
    <figure data-orbital-shapes>
      <svg
        viewBox="0 0 320 84"
        className="mx-auto block h-auto w-full max-w-md"
        role="img"
        aria-label="s-svigrúm er kúla með kjarnann í miðju. p-svigrúmin eru þrjú. Hvert þeirra er í laginu eins og handlóð með kjarnann í miðju og þau snúa hvert í sína átt."
      >
        <circle cx={48} cy={MIDDLE} r={28} fill={ball(S)} opacity={0.85} />
        <circle cx={48} cy={MIDDLE} r={3} fill={NUCLEUS} />
        {P_ORBITALS.map(({ x, lobes }) => (
          <g key={x}>
            {lobes.map(({ dx, dy, rx, ry }) => (
              <ellipse
                key={`${dx} ${dy}`}
                cx={x + dx}
                cy={MIDDLE + dy}
                rx={rx}
                ry={ry}
                fill={ball(P)}
                opacity={0.9}
              />
            ))}
            <circle cx={x} cy={MIDDLE} r={3} fill={NUCLEUS} />
          </g>
        ))}
      </svg>
      <figcaption
        aria-hidden="true"
        className="mx-auto grid max-w-md grid-cols-[3fr_7fr] text-center text-xs font-semibold text-warm-800"
      >
        <span>
          s-svigrúm: kúla
          <span className="block font-normal text-warm-600">eitt í undirhvolfi</span>
        </span>
        <span>
          p-svigrúm: eins og handlóð
          <span className="block font-normal text-warm-600">þrjú í undirhvolfi</span>
        </span>
        <span className="col-span-2 mt-1 font-normal text-warm-600">
          Rauði punkturinn er kjarninn. Þriðja p-svigrúmið snýr beint að þér.
        </span>
      </figcaption>
    </figure>
  );
}
