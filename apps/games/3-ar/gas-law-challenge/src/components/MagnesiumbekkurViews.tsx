import {
  Burner,
  Flame,
  GLASS_LINE,
  Shadow,
  Stick,
  Tongs,
  Tube,
  Vessel,
  WATER,
  matte,
  metal,
  pool,
  shine,
} from '@shared/components';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const INK = '#1c1917';
const ACID = '#cfe6f2';
const RIBBON = '#a9b4bc';
const RIBBON_EDGE = '#5b6872';
const GLOW = '#fde047';
const RULER = '#f0d9a0';
const WOOD = '#b9783a';
const ASH = '#f6f5f1';

// ------------------------------------------------------------------ the flame

/** Where the burning is: the roll uncut, a piece in the tongs, the piece alight, the ash, the ash in water. */
export type BurnStage = 'ribbon' | 'held' | 'burning' | 'ash' | 'ashWater';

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
        {!onGlass && <Burner x={32} y={95} height={72} />}
        {stage === 'ribbon' && (
          <g>
            {/* The roll, its loose end, and the tongs lying beside it */}
            <Shadow x={108} y={70} width={52} />
            <Stick x1={104} y1={67.5} x2={140} y2={67.5} color={RIBBON} width={4.5} />
            <circle cx={104} cy={52} r={18} fill={metal(RIBBON)} />
            <g fill="none" stroke={RIBBON_EDGE} strokeWidth={0.7} opacity={0.7}>
              <circle cx={104} cy={52} r={18} />
              <circle cx={104} cy={52} r={15.4} />
              <circle cx={104} cy={52} r={12.8} />
              <circle cx={104} cy={52} r={10.2} />
            </g>
            <circle cx={104} cy={52} r={7} fill="#ffffff" stroke={RIBBON_EDGE} />
            <Tongs x={78} y={90} toX={142} toY={90} />
          </g>
        )}
        {stage === 'held' && (
          <g>
            <Stick x1={54} y1={31} x2={76} y2={36} color={RIBBON} width={4} />
            <Tongs x={72} y={33.5} toX={150} toY={65} />
          </g>
        )}
        {stage === 'burning' && (
          <g>
            <Tongs x={56} y={24} toX={150} toY={58} />
            {/* The white light: magnesium shines by itself as it burns */}
            <circle cx={44} cy={24} r={24} fill={shine(GLOW)} />
            <circle cx={44} cy={24} r={5} fill="#ffffff" />
          </g>
        )}
        {onGlass && (
          <g>
            <Shadow x={82} y={86} width={96} />
            <path d="M30 70 Q80 96 130 70 Q80 78 30 70 Z" fill="#e9f1f5" opacity={0.8} />
            {stage === 'ashWater' && (
              <ellipse
                cx={80}
                cy={77.5}
                rx={35}
                ry={4.6}
                fill={pool(WATER)}
                stroke={GLASS_LINE}
                strokeWidth={0.6}
                data-water
              />
            )}
            <path
              d="M62 79 Q70 64 80 65 Q90 64 98 79 Q80 84 62 79 Z"
              fill={matte(ASH)}
              stroke="#a8a49a"
              strokeWidth={0.8}
            />
            <path
              d="M30 70 Q80 96 130 70"
              fill="none"
              stroke={GLASS_LINE}
              strokeWidth={2}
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
        {withCylinder && (
          <g data-cylinder>
            <Shadow x={49} y={94} width={44} />
            <Vessel
              outline="M40 22 V92 H56 V22"
              body={{ x: 40, width: 16 }}
              mouth={{ x: 48, y: 22, rx: 8.6, ry: 1.6 }}
              level={stage === 'cylinder' ? { x: 48, y: 62, rx: 7.4, ry: 1.4 } : null}
              bottom={92}
              color={ACID}
              glareAt={{ x: 42, y: 30, height: 54, width: 1.8 }}
              line={1.4}
            >
              {[32, 42, 52, 62, 72, 82].map((mark) => (
                <path
                  key={mark}
                  d={`M50 ${mark} H55.4`}
                  stroke="#5b6b76"
                  strokeWidth={0.9}
                  data-mark
                />
              ))}
            </Vessel>
            <rect x={32} y={91.5} width={32} height={3.4} rx={1.5} fill={matte('#c3d2da')} />
            {stage === 'cylinder' && <g data-acid="cylinder" />}
          </g>
        )}
        {stage === 'ruler' && (
          <g data-ruler>
            <rect
              x={RULER_X}
              y={60}
              width={3 * CM + 8}
              height={14}
              fill={matte(RULER)}
              stroke="#b08a45"
              strokeWidth={0.8}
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
              fill={metal(RIBBON, 'across')}
              stroke={RIBBON_EDGE}
              strokeWidth={0.6}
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
            <Tube
              x={96}
              y={24}
              width={20}
              height={70}
              level={acidInTube ? SURFACE_Y : null}
              color={ACID}
            >
              {stage === 'fizz' && (
                <g data-piece>
                  <rect
                    x={99}
                    y={85}
                    width={13}
                    height={3.5}
                    rx={1}
                    fill={metal(RIBBON, 'across')}
                    stroke={RIBBON_EDGE}
                    strokeWidth={0.6}
                    transform="rotate(-14 105 87)"
                  />
                  {BUBBLES.map(([cx, cy, r]) => (
                    <circle
                      key={`${cx}-${cy}`}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="white"
                      stroke={GLASS_LINE}
                      strokeWidth={0.6}
                    />
                  ))}
                </g>
              )}
            </Tube>
            {acidInTube && <g data-acid="tube" />}
          </g>
        )}
        {(stage === 'collected' || stage === 'match') && (
          <g data-collector>
            <Vessel
              outline={COLLECTOR}
              body={{ x: 94, width: 24 }}
              mouth={{ x: 106, y: 28, rx: 14, ry: 2.2 }}
              bottom={28}
              glareAt={{ x: 97.5, y: -24, height: 42, width: 2.2 }}
              line={1.4}
            />
          </g>
        )}
        {stage === 'match' && (
          <g data-match>
            {MIST.map(([mx, my]) => (
              <path
                key={`${mx}-${my}`}
                d={`M${mx} ${my} l2 5`}
                stroke={WATER}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            ))}
            <Stick x1={134} y1={46} x2={111} y2={37.6} color={WOOD} width={2.4} />
            <Flame x={109} y={38.5} height={14} />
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
