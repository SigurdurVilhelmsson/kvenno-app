import { ball } from '@shared/components';

import { arrangementOf, blendedText, leftOver, needsD, type Hybrid } from '../data/hybrids';
import { bondDepth, project, SHAPE_SITES, type Point } from '../utils/dipoles';

/** The s and p orbitals carry the colours they have in Rafeindabygging. */
const PAINT = { s: '#0d9488', p: '#3b82f6', d: '#f59e0b', hybrid: '#8b5cf6' };
const NUCLEUS = '#dc2626';

type Lobe = { dx: number; dy: number; rx: number; ry: number };

/** The three directions a p orbital has: across, up and toward the reader. */
const P_LOBES: readonly Lobe[][] = [
  [
    { dx: -9, dy: 0, rx: 9, ry: 6.5 },
    { dx: 9, dy: 0, rx: 9, ry: 6.5 },
  ],
  [
    { dx: 0, dy: -9, rx: 6.5, ry: 9 },
    { dx: 0, dy: 9, rx: 6.5, ry: 9 },
  ],
  [
    { dx: 5, dy: -5, rx: 6, ry: 6 },
    { dx: -4.5, dy: 5, rx: 8, ry: 8 },
  ],
];
const D_LOBES: readonly Lobe[] = [
  { dx: -8, dy: -8, rx: 7, ry: 7 },
  { dx: 8, dy: -8, rx: 7, ry: 7 },
  { dx: -8, dy: 8, rx: 7, ry: 7 },
  { dx: 8, dy: 8, rx: 7, ry: 7 },
];

/** The orbitals that go into the blend, side by side. */
function Before({ hybrid }: { hybrid: Hybrid }) {
  const { s, p, d } = hybrid.from;
  const orbitals = [
    ...Array.from({ length: s }, () => ({
      kind: 's' as const,
      lobes: [{ dx: 0, dy: 0, rx: 14, ry: 14 }],
    })),
    ...P_LOBES.slice(0, p).map((lobes) => ({ kind: 'p' as const, lobes })),
    ...Array.from({ length: d }, () => ({ kind: 'd' as const, lobes: D_LOBES })),
  ];
  const step = 42;
  return (
    <svg
      viewBox={`0 0 ${orbitals.length * step} 54`}
      width={orbitals.length * step}
      height={54}
      className="block h-auto max-w-full"
      aria-hidden="true"
    >
      {orbitals.map(({ kind, lobes }, i) => (
        <g key={i} transform={`translate(${step * (i + 0.5)} 20)`} data-orbital={kind}>
          {lobes.map(({ dx, dy, rx, ry }) => (
            <ellipse key={`${dx} ${dy}`} cx={dx} cy={dy} rx={rx} ry={ry} fill={ball(PAINT[kind])} />
          ))}
          <circle r={2} fill={NUCLEUS} />
          <text y={32} textAnchor="middle" fontSize={13} fontWeight={600} fill="#44403c">
            {kind}
          </text>
        </g>
      ))}
    </svg>
  );
}

const n = (value: number) => Math.round(value * 100) / 100;

/**
 * One lobe from the nucleus out along `to`, as a path: a shape that is turned would turn its
 * light with it.
 */
function lobePath({ x, y }: Point, reach: number): string {
  const seen = Math.hypot(x, y);
  // A lobe toward the reader or away is seen shortened, and never as a dot.
  const length = reach * Math.max(seen, 0.62);
  const [ux, uy] = [x / seen, y / seen];
  const half = reach * 0.32;
  const at = (along: number, aside: number) =>
    `${n(ux * along - uy * aside)} ${n(uy * along + ux * aside)}`;
  return [
    'M0 0',
    `C${at(length * 0.3, half * 0.35)} ${at(length * 0.45, half)} ${at(length * 0.7, half)}`,
    `C${at(length * 0.88, half)} ${at(length, half * 0.6)} ${at(length, 0)}`,
    `C${at(length, -half * 0.6)} ${at(length * 0.88, -half)} ${at(length * 0.7, -half)}`,
    `C${at(length * 0.45, -half)} ${at(length * 0.3, -half * 0.35)} 0 0Z`,
  ].join(' ');
}

const REACH = 48;

/** The blendingssvigrúm, each pointing at its own region. */
function After({ hybrid }: { hybrid: Hybrid }) {
  const order = { back: 0, plane: 1, front: 2 };
  const lobes = SHAPE_SITES[hybrid.view]
    .map((site) => ({ depth: bondDepth(site), to: project(hybrid.view, site) }))
    .sort((a, b) => order[a.depth] - order[b.depth]);
  return (
    <svg
      viewBox="-56 -56 112 112"
      width={136}
      height={136}
      className="block h-auto max-w-full"
      aria-hidden="true"
    >
      {lobes.map(({ depth, to }, i) => (
        <path
          key={i}
          d={lobePath(to, REACH)}
          fill={ball(PAINT.hybrid)}
          stroke="#fff"
          strokeWidth={0.8}
          opacity={depth === 'back' ? 0.7 : 1}
          data-lobe={depth}
        />
      ))}
      <circle r={2.6} fill={NUCLEUS} />
    </svg>
  );
}

/**
 * What svigrúmablöndun is: the orbitals that go in, and as many blendingssvigrúm that come out,
 * one pointing at each region of electron density.
 */
export function HybridPicture({ hybrid }: { hybrid: Hybrid }) {
  const { regions, name, angle } = hybrid;
  const note = leftOver(hybrid) ?? needsD(hybrid);
  return (
    <figure
      data-hybrid={name}
      role="group"
      aria-label={`${blendedText(hybrid)} blandast og verða ${regions} ${name}-blendingssvigrúm.`}
      className="flex flex-col items-center gap-2 text-center text-sm text-warm-700 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-5 phone-land:flex-row"
    >
      <div className="flex flex-col items-center gap-1">
        <Before hybrid={hybrid} />
        <p>{blendedText(hybrid)}</p>
        {note && <p className="max-w-60 text-xs text-warm-600">{note}</p>}
      </div>
      <p className="flex items-center gap-2 font-semibold text-warm-700 sm:flex-col sm:gap-0">
        blandast
        <span aria-hidden="true" className="text-xl leading-none sm:hidden">
          ↓
        </span>
        <span aria-hidden="true" className="hidden text-xl leading-none sm:inline">
          →
        </span>
      </p>
      <div className="flex flex-col items-center">
        <After hybrid={hybrid} />
        <p className="font-bold text-warm-800">
          {regions} {name}-blendingssvigrúm
        </p>
        <p>
          {arrangementOf(hybrid)}, {angle}
        </p>
      </div>
    </figure>
  );
}

/** Two nuclei and the axis between them, the ground both bonds are drawn on. */
const LEFT = -34;
const RIGHT = 34;

function Axis() {
  return (
    <line x1={-76} y1={0} x2={76} y2={0} stroke="#78716c" strokeWidth={1} strokeDasharray="4 3" />
  );
}

const Nuclei = () => (
  <>
    <circle cx={LEFT} r={3} fill={NUCLEUS} />
    <circle cx={RIGHT} r={3} fill={NUCLEUS} />
  </>
);

const VIEW = {
  viewBox: [-80, -44, 160, 88].join(' '),
  width: 200,
  height: 110,
  className: 'block h-auto max-w-full',
};

/** End to end on the axis: the two lobes meet between the nuclei. */
function SigmaDrawing() {
  return (
    <svg {...VIEW} aria-hidden="true" data-overlap="sigma">
      <path
        d={lobePath({ x: 1, y: 0 }, 46)}
        transform={`translate(${LEFT} 0)`}
        fill={ball(PAINT.hybrid)}
      />
      <path
        d={lobePath({ x: -1, y: 0 }, 46)}
        transform={`translate(${RIGHT} 0)`}
        fill={ball(PAINT.hybrid)}
        opacity={0.8}
      />
      <Axis />
      <Nuclei />
    </svg>
  );
}

/** Side by side: the overlap is above the axis and below it, and none on it. */
function PiDrawing() {
  return (
    <svg {...VIEW} aria-hidden="true" data-overlap="pi">
      {[-1, 1].map((side) => (
        <ellipse key={side} cx={0} cy={side * 24} rx={46} ry={11} fill={PAINT.p} opacity={0.28} />
      ))}
      {[LEFT, RIGHT].flatMap((x) =>
        [-1, 1].map((side) => (
          <ellipse
            key={`${x} ${side}`}
            cx={x}
            cy={side * 20}
            rx={13}
            ry={19}
            fill={ball(PAINT.p)}
            opacity={0.9}
          />
        ))
      )}
      <Axis />
      <Nuclei />
    </svg>
  );
}

/** The two ways orbitals of two atoms overlap (Efnafræði 2e, kafli 8, m68744). */
export function OverlapPictures() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 phone-land:grid-cols-2">
      <figure className="flex flex-col items-center gap-1 rounded-xl border border-warm-200 p-3 text-center text-sm text-warm-700 phone:p-2">
        <SigmaDrawing />
        <figcaption>
          <strong className="text-warm-800">σ-tengi (sigma):</strong> svigrúmin skarast enda á enda,
          á tengiásnum.
        </figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-1 rounded-xl border border-warm-200 p-3 text-center text-sm text-warm-700 phone:p-2">
        <PiDrawing />
        <figcaption>
          <strong className="text-warm-800">π-tengi (pí):</strong> óblönduð p-svigrúm, eitt á hvoru
          atómi, skarast hlið við hlið. Þau skarast bæði fyrir ofan og neðan tengiásinn, en það er
          samt eitt <span className="whitespace-nowrap">π-tengi</span>.
        </figcaption>
      </figure>
    </div>
  );
}
