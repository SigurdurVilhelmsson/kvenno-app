import { useId } from 'react';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const GLASS = '#64748b';
const INK = '#1c1917';
const ACID = '#e0f2fe';
const WATER = '#bfdbfe';
const RIBBON = '#9ca3af';
const RIBBON_EDGE = '#4b5563';
const METAL = '#94a3b8';
const METAL_DARK = '#475569';
const GAS_FLAME = '#93c5fd';
const GAS_FLAME_CORE = '#dbeafe';
const GLOW = '#fef9c3';
const GLOW_EDGE = '#eab308';
const RULER = '#fef3c7';
const WOOD = '#b45309';
const MATCH_FLAME = '#f59e0b';

// ------------------------------------------------------------------ the flame

/** Where the burning is: the roll uncut, a piece in the tongs, the piece alight, the ash, the ash in water. */
export type BurnStage = 'ribbon' | 'held' | 'burning' | 'ash' | 'ashWater';

/** The rays of the white light, as ends of lines from its middle. */
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map((degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return {
    key: degrees,
    x1: 46 + 15 * Math.cos(angle),
    y1: 24 + 15 * Math.sin(angle),
    x2: 46 + 21 * Math.cos(angle),
    y2: 24 + 21 * Math.sin(angle),
  };
});

function Burner() {
  return (
    <g>
      <rect x={14} y={88} width={36} height={6} rx={2} fill={METAL_DARK} />
      <rect x={28} y={54} width={8} height={34} fill={METAL} stroke={METAL_DARK} />
      <path
        d="M32 24 C40 36 40 48 32 54 C24 48 24 36 32 24 Z"
        fill={GAS_FLAME}
        stroke={METAL_DARK}
        strokeWidth={0.8}
      />
      <path d="M32 37 C36 43 36 50 32 54 C28 50 28 43 32 37 Z" fill={GAS_FLAME_CORE} />
    </g>
  );
}

/** The tongs, from their tip out to the hand. */
function Tongs({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={METAL_DARK} strokeWidth={2.2} strokeLinecap="round">
      <line x1={x} y1={y} x2={150} y2={y + 26} />
      <line x1={x} y1={y + 3} x2={150} y2={y + 38} />
    </g>
  );
}

export interface BurnViewProps {
  stage: BurnStage;
  /** What the drawing shows, read out in its place. */
  label: string;
}

/**
 * The magnesíumborði at the gas flame, and the ash on its úrgler. A still picture: the
 * screen says in words what happens between two of them.
 */
export function BurnView({ stage, label }: BurnViewProps) {
  const onGlass = stage === 'ash' || stage === 'ashWater';
  return (
    <figure className="mx-auto w-40 phone:w-32" data-burn={stage}>
      <svg
        viewBox={onGlass ? '0 50 160 46' : '0 0 160 100'}
        className="h-auto w-full"
        role="img"
        aria-label={label}
      >
        {!onGlass && <Burner />}
        {stage === 'ribbon' && (
          <g>
            <circle cx={104} cy={52} r={15} fill="none" stroke={RIBBON} strokeWidth={5} />
            <circle cx={104} cy={52} r={5} fill="none" stroke={RIBBON_EDGE} />
            <line
              x1={104}
              y1={69.5}
              x2={140}
              y2={69.5}
              stroke={RIBBON}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <g stroke={METAL_DARK} strokeWidth={2.2} strokeLinecap="round">
              <line x1={78} y1={91} x2={140} y2={86} />
              <line x1={78} y1={92} x2={140} y2={95} />
            </g>
          </g>
        )}
        {stage === 'held' && (
          <g>
            <Tongs x={72} y={34} />
            <line
              x1={56}
              y1={32}
              x2={74}
              y2={35.5}
              stroke={RIBBON}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        )}
        {stage === 'burning' && (
          <g>
            <Tongs x={58} y={24} />
            {RAYS.map(({ key, ...ends }) => (
              <line
                key={key}
                {...ends}
                stroke={GLOW_EDGE}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            ))}
            <circle cx={46} cy={24} r={12} fill={GLOW} stroke={GLOW_EDGE} strokeWidth={1.2} />
            <circle cx={46} cy={24} r={5} fill="white" />
          </g>
        )}
        {onGlass && (
          <g>
            {stage === 'ashWater' && (
              <ellipse
                cx={80}
                cy={78}
                rx={34}
                ry={4.5}
                fill={WATER}
                stroke={GLASS}
                strokeWidth={0.8}
                data-water
              />
            )}
            <path
              d="M62 79 Q70 64 80 65 Q90 64 98 79 Q80 84 62 79 Z"
              fill="white"
              stroke={GLASS}
              strokeWidth={1.2}
            />
            <path
              d="M30 70 Q80 96 130 70"
              fill="none"
              stroke={GLASS}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </figure>
  );
}

// ------------------------------------------------------------- the test tube

/**
 * Where the acid and the piece are: nothing measured, the acid in the mæliglas, the acid
 * in the tube, the piece at the ruler, the piece in the acid, the gas collected, the match.
 */
export type TubeStage = 'empty' | 'cylinder' | 'acid' | 'ruler' | 'fizz' | 'collected' | 'match';

/** The reaction tube's inside, from its mouth round to its mouth. */
const TUBE = 'M96 24 V84 A10 10 0 0 0 116 84 V24';
/** Where the surface of the acid stands in it. */
const SURFACE_Y = 66;
/** The tube the gas is collected in, mouth down over the other. */
const COLLECTOR = 'M94 28 V-26 A12 12 0 0 1 118 -26 V28';
/** One centimetre of the ruler, in the drawing's units. */
const CM = 20;
const RULER_X = 12;

/** Which part of the drawing each stage shows: x, y, width, height. */
const FRAME: Record<TubeStage, [number, number, number, number]> = {
  empty: [0, 16, 160, 84],
  cylinder: [0, 16, 160, 84],
  ruler: [0, 16, 160, 84],
  acid: [76, 16, 60, 84],
  fizz: [76, 16, 60, 84],
  collected: [76, -42, 60, 142],
  match: [70, -42, 72, 92],
};
/** The figure's width for each frame's width, so every stage is drawn to one scale. */
const WIDTH: Record<number, string> = {
  160: 'w-40 phone:w-32',
  72: 'w-[72px] phone:w-[58px]',
  60: 'w-[60px] phone:w-12',
};

const BUBBLES: [number, number, number][] = [
  [102, 80, 1.6],
  [108, 74, 1.3],
  [104, 70, 1.8],
  [111, 82, 1.2],
  [106, 86, 1.4],
];
/** The móða on the glass: short strokes inside the collecting tube. */
const MIST: [number, number][] = [
  [99, -14],
  [113, -6],
  [100, 2],
  [112, 12],
  [101, 18],
];

export interface TubeViewProps {
  stage: TubeStage;
  /** The piece's length in cm: its value draws it to the ruler's scale, its text is what is read. */
  strip: { value: number; text: string };
  /** What the drawing shows, read out in its place. */
  label: string;
}

/**
 * The tilraunaglas with the saltsýra, the mæliglas it is measured in, the piece at the
 * ruler, and the tube the gas is collected in. A still picture.
 */
export function TubeView({ stage, strip, label }: TubeViewProps) {
  const clip = useId();
  const stripWidth = strip.value * CM;
  const [x, y, width, height] = FRAME[stage];
  const withCylinder = stage === 'empty' || stage === 'cylinder';
  const acidInTube = stage !== 'empty' && stage !== 'cylinder' && stage !== 'match';
  return (
    <figure className={`mx-auto ${WIDTH[width]}`} data-tube={stage}>
      <svg
        viewBox={`${x} ${y} ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={label}
      >
        <defs>
          <clipPath id={clip}>
            <path d={`${TUBE} Z`} />
          </clipPath>
        </defs>
        {withCylinder && (
          <g data-cylinder>
            {stage === 'cylinder' && (
              <rect x={41} y={62} width={14} height={30} fill={ACID} data-acid="cylinder" />
            )}
            <path d="M40 22 V92 H56 V22" fill="none" stroke={GLASS} strokeWidth={1.6} />
            <line x1={32} y1={93} x2={64} y2={93} stroke={GLASS} strokeWidth={3} />
            {[32, 42, 52, 62, 72, 82].map((mark) => (
              <line key={mark} x1={50} y1={mark} x2={56} y2={mark} stroke={GLASS} strokeWidth={1} />
            ))}
            {stage === 'cylinder' && (
              <line x1={40} y1={62} x2={56} y2={62} stroke={GLASS} strokeWidth={1} />
            )}
          </g>
        )}
        {stage === 'ruler' && (
          <g data-ruler>
            <rect
              x={RULER_X}
              y={60}
              width={3 * CM + 8}
              height={14}
              fill={RULER}
              stroke={GLASS}
              strokeWidth={1}
            />
            {Array.from({ length: 7 }, (_, half) => (
              <line
                key={half}
                x1={RULER_X + 4 + (half * CM) / 2}
                y1={60}
                x2={RULER_X + 4 + (half * CM) / 2}
                y2={half % 2 === 0 ? 68 : 65}
                stroke={INK}
                strokeWidth={0.8}
              />
            ))}
            <rect
              x={RULER_X + 4}
              y={52}
              width={stripWidth}
              height={5}
              rx={1}
              fill={RIBBON}
              stroke={RIBBON_EDGE}
              strokeWidth={0.8}
            />
            <text
              x={RULER_X + 4 + stripWidth / 2}
              y={46}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              fill={INK}
            >
              {strip.text} cm
            </text>
          </g>
        )}
        {stage !== 'match' && (
          <g data-reaction-tube>
            {acidInTube && (
              <g clipPath={`url(#${clip})`}>
                <rect x={94} y={SURFACE_Y} width={24} height={30} fill={ACID} data-acid="tube" />
                <line
                  x1={94}
                  y1={SURFACE_Y}
                  x2={118}
                  y2={SURFACE_Y}
                  stroke={GLASS}
                  strokeWidth={1}
                />
                {stage === 'fizz' && (
                  <g data-piece>
                    <rect
                      x={99}
                      y={87}
                      width={13}
                      height={3.5}
                      rx={1}
                      fill={RIBBON}
                      stroke={RIBBON_EDGE}
                      strokeWidth={0.8}
                      transform="rotate(-14 105 89)"
                    />
                    {BUBBLES.map(([cx, cy, r]) => (
                      <circle
                        key={`${cx}-${cy}`}
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill="white"
                        stroke={GLASS}
                        strokeWidth={0.8}
                      />
                    ))}
                  </g>
                )}
              </g>
            )}
            <path d={TUBE} fill="none" stroke={GLASS} strokeWidth={1.6} />
            <line x1={93} y1={24} x2={119} y2={24} stroke={GLASS} strokeWidth={2} />
          </g>
        )}
        {(stage === 'collected' || stage === 'match') && (
          <g data-collector>
            <path d={COLLECTOR} fill="none" stroke={GLASS} strokeWidth={1.6} />
            <line x1={91} y1={28} x2={121} y2={28} stroke={GLASS} strokeWidth={2} />
          </g>
        )}
        {stage === 'match' && (
          <g data-match>
            {MIST.map(([mx, my]) => (
              <line
                key={`${mx}-${my}`}
                x1={mx}
                y1={my}
                x2={mx + 2}
                y2={my + 5}
                stroke={WATER}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            ))}
            <line
              x1={134}
              y1={46}
              x2={112}
              y2={38}
              stroke={WOOD}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <path
              d="M110 38 C105 36 105 30 109 27 C112 31 114 35 110 38 Z"
              fill={MATCH_FLAME}
              stroke={WOOD}
              strokeWidth={0.8}
            />
            <g stroke={INK} strokeWidth={1.2} strokeLinecap="round">
              <line x1={88} y1={32} x2={82} y2={35} />
              <line x1={92} y1={38} x2={88} y2={44} />
              <line x1={124} y1={30} x2={130} y2={27} />
            </g>
          </g>
        )}
      </svg>
    </figure>
  );
}
