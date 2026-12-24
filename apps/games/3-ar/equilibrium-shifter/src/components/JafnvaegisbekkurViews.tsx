import { useId } from 'react';

import type { Shade } from '../engine/jafnvaegisbekkur';

// Drawing colours. The solutions keep their own colours: FeSCN²⁺ is red, and how red a
// glass is, is what the class reads off it. No colour here marks an answer right or wrong.
const GLASS = '#64748b';
const INK = '#1c1917';
const STAND = '#cbd5e1';
const SOLID = '#ffffff';
const SOLID_EDGE = '#64748b';
const BATH_WATER = '#dbeafe';
export const SHADE_FILL: Record<Shade, string> = {
  litlaus: '#eef2f7',
  fol: '#fdf3d7',
  ljos: '#f8c96c',
  vidmid: '#e8792b',
  dokk: '#a61b1b',
};

/** A tilraunaglas from its rim down, as a path that starts at the top left. */
const tube = (x: number, top: number, bottom: number, width: number): string => {
  const r = width / 2;
  return `M${x} ${top} V${bottom - r} A${r} ${r} 0 0 0 ${x + width} ${bottom - r} V${top}`;
};

/** The white solid at the bottom of a glass: grains with an edge, so they show on white. */
function Precipitate({ x, bottom, width }: { x: number; bottom: number; width: number }) {
  const cx = x + width / 2;
  return (
    <g data-precipitate>
      {[
        [cx - 3, bottom - 4],
        [cx + 3, bottom - 4],
        [cx, bottom - 7],
        [cx - 2.5, bottom - 10],
        [cx + 2.5, bottom - 10],
      ].map(([px, py]) => (
        <circle
          key={`${px}:${py}`}
          cx={px}
          cy={py}
          r={2}
          fill={SOLID}
          stroke={SOLID_EDGE}
          strokeWidth={0.7}
        />
      ))}
    </g>
  );
}

interface GlassProps {
  x: number;
  top: number;
  bottom: number;
  width: number;
  /** Where the solution's surface is. */
  surface: number;
  shade: Shade;
  cloudy?: boolean;
}

/** One tilraunaglas with its solution. */
function Glass({ x, top, bottom, width, surface, shade, cloudy = false }: GlassProps) {
  const clip = useId();
  const outline = tube(x, top, bottom, width);
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={`${outline} Z`} />
        </clipPath>
      </defs>
      <rect
        x={x}
        y={surface}
        width={width}
        height={bottom - surface}
        fill={SHADE_FILL[shade]}
        clipPath={`url(#${clip})`}
      />
      {cloudy && <Precipitate x={x} bottom={bottom} width={width} />}
      <path d={outline} fill="none" stroke={GLASS} strokeWidth={1.6} />
      <line x1={x} y1={surface} x2={x + width} y2={surface} stroke={GLASS} strokeWidth={0.8} />
    </g>
  );
}

// ---------------------------------------------------------------- the beaker

/** The bikarglas: empty, with the colourless solution, with some set aside, and red. */
export type BeakerStage = 'empty' | 'clear' | 'kept' | 'red';

interface BeakerViewProps {
  stage: BeakerStage;
  /** What the drawing shows, read out in its place. */
  label: string;
}

export function BeakerView({ stage, label }: BeakerViewProps) {
  const shade: Shade = stage === 'red' ? 'vidmid' : 'litlaus';
  const withTube = stage === 'kept' || stage === 'red';
  return (
    <figure className="mx-auto w-44 phone:w-36" data-beaker={stage}>
      <svg viewBox="0 0 150 96" className="h-auto w-full" role="img" aria-label={label}>
        {stage !== 'empty' && (
          <rect x={21} y={48} width={68} height={41} fill={SHADE_FILL[shade]} data-solution />
        )}
        <path d="M20 22 V90 H90 V22" fill="none" stroke={GLASS} strokeWidth={1.8} />
        <line x1={14} y1={22} x2={20} y2={22} stroke={GLASS} strokeWidth={1.8} />
        {stage !== 'empty' && (
          <line x1={20} y1={48} x2={90} y2={48} stroke={GLASS} strokeWidth={0.8} />
        )}
        {[36, 50, 64, 78].map((mark) => (
          <line key={mark} x1={82} y1={mark} x2={90} y2={mark} stroke={GLASS} strokeWidth={1} />
        ))}
        {withTube && (
          <g data-kept>
            <Glass x={116} top={26} bottom={90} width={16} surface={62} shade="litlaus" />
          </g>
        )}
      </svg>
    </figure>
  );
}

// -------------------------------------------------------- the glass set aside

interface KeptViewProps {
  cloudy: boolean;
  label: string;
}

/** The glass of KSCN solution that was set aside, before and after the silver salt. */
export function KeptView({ cloudy, label }: KeptViewProps) {
  return (
    <figure className="mx-auto w-20 phone:w-16" data-kept-glass={cloudy ? 'cloudy' : 'clear'}>
      <svg viewBox="0 0 60 96" className="h-auto w-full" role="img" aria-label={label}>
        <Glass x={20} top={8} bottom={90} width={20} surface={48} shade="litlaus" cloudy={cloudy} />
      </svg>
    </figure>
  );
}

// ----------------------------------------------------------- the five glasses

const GLASS_X = [14, 52, 90, 128, 166];
const GLASS_WIDTH = 18;

interface RackViewProps {
  /** How the solution in each glass looks, glass 1 first. */
  shades: readonly Shade[];
  /** Which glasses hold a white precipitate. */
  cloudy: readonly boolean[];
  /** The number of the glass that stands in the hot water, where one does. */
  bath?: number | null;
  label: string;
}

/** The five tilraunaglös side by side, each with its number under it. */
export function RackView({ shades, cloudy, bath = null, label }: RackViewProps) {
  return (
    <figure className="mx-auto w-64 phone:w-56" data-rack>
      <svg viewBox="0 0 200 100" className="h-auto w-full" role="img" aria-label={label}>
        {bath !== null && (
          <g data-bath={bath}>
            <rect
              x={GLASS_X[bath - 1] - 7}
              y={42}
              width={GLASS_WIDTH + 14}
              height={39}
              fill={BATH_WATER}
            />
            <path
              d={`M${GLASS_X[bath - 1] - 8} 32 V82 H${GLASS_X[bath - 1] + GLASS_WIDTH + 8} V32`}
              fill="none"
              stroke={GLASS}
              strokeWidth={1.4}
            />
          </g>
        )}
        <line x1={4} y1={82} x2={196} y2={82} stroke={STAND} strokeWidth={3} />
        {shades.map((shade, i) => (
          <g key={GLASS_X[i]} data-glass={i + 1} data-shade={shade}>
            <Glass
              x={GLASS_X[i]}
              top={8}
              bottom={78}
              width={GLASS_WIDTH}
              surface={34}
              shade={shade}
              cloudy={cloudy[i]}
            />
            <text
              x={GLASS_X[i] + GLASS_WIDTH / 2}
              y={97}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill={INK}
            >
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
