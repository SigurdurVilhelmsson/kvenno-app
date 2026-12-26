import { Ball, Beaker, Tube, matte } from '@shared/components';

import type { Shade } from '../engine/jafnvaegisbekkur';

// Drawing colours (docs/drawing-style.md). The solutions keep their own colours: FeSCN²⁺ is red,
// and how red a glass is, is what the class reads off it. No colour here marks an answer right or
// wrong.
const INK = '#1c1917';
const SOLID = '#ffffff';
const SOLID_EDGE = '#64748b';
export const SHADE_FILL: Record<Shade, string> = {
  litlaus: '#e3edf1',
  fol: '#fbeec2',
  ljos: '#f8c96c',
  vidmid: '#e8792b',
  dokk: '#a61b1b',
};

/** The white solid in the round foot of a glass, with a few grains still on their way down. */
function Precipitate({ x, bottom, width }: { x: number; bottom: number; width: number }) {
  const r = width / 2 - 0.8;
  const left = x + 0.8;
  const top = bottom - 0.8 - r;
  return (
    <g data-precipitate>
      <path
        d={`M${left} ${top} q${r * 0.5} ${-r * 0.3} ${r} 0 t${r} 0 A${r} ${r} 0 0 1 ${left} ${top} Z`}
        fill={matte(SOLID)}
        stroke={SOLID_EDGE}
        strokeWidth={0.7}
      />
      {[
        [0.32, 0.75],
        [0.68, 0.55],
        [0.5, 1.35],
      ].map(([across, up]) => (
        <Ball
          key={across}
          x={x + width * across}
          y={top - r * up}
          r={1.4}
          color={SOLID}
          stroke={SOLID_EDGE}
          strokeWidth={0.5}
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
  return (
    <Tube
      x={x}
      y={top}
      width={width}
      height={bottom - top}
      level={surface}
      color={SHADE_FILL[shade]}
    >
      {cloudy && <Precipitate x={x} bottom={bottom} width={width} />}
    </Tube>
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
        <Beaker
          x={18}
          y={18}
          width={74}
          height={72}
          level={stage === 'empty' ? null : 48}
          color={SHADE_FILL[shade]}
          marks
        />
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

/** The wooden stand: a rail behind the glasses, and the foot they rest in. */
function Stand({ to }: { to: number }) {
  return (
    <g>
      <rect x={4} y={20} width={to - 4} height={5} rx={1.5} fill={matte('#d8b98c')} />
      <rect x={4} y={79} width={to - 4} height={6} rx={1.5} fill={matte('#c9a570')} />
    </g>
  );
}

/** The five tilraunaglös side by side, each with its number under it. */
export function RackView({ shades, cloudy, bath = null, label }: RackViewProps) {
  return (
    <figure className="mx-auto w-64 phone:w-56" data-rack>
      <svg viewBox="0 0 200 100" className="h-auto w-full" role="img" aria-label={label}>
        <Stand to={bath === null ? 196 : GLASS_X[bath - 1] - 13} />
        {bath !== null && (
          <g data-bath={bath}>
            <Beaker
              x={GLASS_X[bath - 1] - 9}
              y={34}
              width={GLASS_WIDTH + 18}
              height={50}
              level={46}
              line={1.2}
            />
          </g>
        )}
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
