import { Balloon, GLASS_LINE, Shadow, Vessel, ball, darker, matte } from '@shared/components';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const INK = '#1c1917';
const VINEGAR = '#cfe3ee';
const RUBBER = '#a78bfa';
const RUBBER_EDGE = darker(RUBBER, 0.3);
const TAPE = '#eab308';

// ---------------------------------------------------------------- the bottle

/** What the balloon is doing: not on the bottle yet, on it with the matarsódi inside, or blown up. */
export type BalloonStage = 'none' | 'limp' | 'full';

/** The bottle's inside, from its mouth round to its mouth. */
const BOTTLE =
  'M54 84 V96 C54 104 44 104 44 114 V170 Q44 176 50 176 H70 Q76 176 76 170 V114 C76 104 66 104 66 96 V84';
/** The mouth of the bottle, where the balloon sits. */
const MOUTH_Y = 84;
/** Where the surface of 100 mL stands in a 500 mL bottle. */
const SURFACE_Y = 160;
/** The blown-up balloon's radius in the drawing, and where it ends above the mouth. */
const BALLOON_R = 30;
const BALLOON_FOOT = MOUTH_Y - 6;
/**
 * The drawing's height, and where it starts while nothing stands above the
 * mouth: the room a blown-up balloon needs is left out until there is one, so
 * the bottle is the same size in every picture and no picture is mostly empty.
 */
const HEIGHT = 180;
const TOP_WITHOUT_BALLOON = 64;

export interface BottleViewProps {
  /** Whether the edik has been poured. */
  vinegar: boolean;
  balloon: BalloonStage;
  /**
   * How much wider a balloon holding all the gas the matarsódi can give would
   * be, as a share of the drawn balloon's radius. Drawn as a broken line.
   */
  predicted?: number;
  /** The measuring tape, round the balloon where it is widest. */
  tape?: boolean;
  /** What the drawing shows, read out in its place. */
  label: string;
}

/**
 * The 500 mL bottle with the edik in it and the balloon on its mouth. A still
 * picture: the bench says in words what happens between two of them.
 */
export function BottleView({ vinegar, balloon, predicted, tape = false, label }: BottleViewProps) {
  const cy = BALLOON_FOOT - BALLOON_R;
  const wide = predicted === undefined ? null : BALLOON_R * predicted;
  const top = balloon === 'full' ? 0 : TOP_WITHOUT_BALLOON;
  return (
    <figure
      className="mx-auto w-28 phone:w-24"
      data-bottle
      data-vinegar={vinegar}
      data-balloon={balloon}
      data-tape={tape}
    >
      <svg
        viewBox={`0 ${top} 120 ${HEIGHT - top}`}
        className="h-auto w-full"
        role="img"
        aria-label={label}
      >
        <Shadow x={61} y={176.5} width={42} />
        <Vessel
          outline={BOTTLE}
          body={{ x: 44, width: 32 }}
          level={vinegar ? { x: 60, y: SURFACE_Y, rx: 15, ry: 2 } : null}
          bottom={176}
          color={VINEGAR}
          glareAt={{ x: 47.5, y: 114, height: 50, width: 2.4 }}
          line={2}
        >
          {vinegar &&
            balloon === 'full' &&
            [
              [50, 170, 1.6],
              [57, 165, 1.2],
              [63, 171, 1.8],
              [69, 166, 1.3],
            ].map(([x, y, r]) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={r}
                fill="white"
                stroke={GLASS_LINE}
                strokeWidth={0.7}
              />
            ))}
        </Vessel>
        {wide !== null && (
          <circle
            cx={60}
            cy={BALLOON_FOOT - wide}
            r={wide}
            fill="none"
            stroke={INK}
            strokeWidth={1.2}
            strokeDasharray="4 3"
            data-predicted
          />
        )}
        {balloon === 'limp' && (
          <g>
            <path
              d="M54 84 C54 74 66 69 75 74 C88 81 93 97 89 109 C86 117 76 115 76 105 C76 93 71 87 66 84 Z"
              fill={ball(RUBBER)}
              stroke={RUBBER_EDGE}
              strokeWidth={1}
            />
            {/* The matarsódi, still in the balloon. */}
            <ellipse
              cx={83}
              cy={105}
              rx={4}
              ry={5}
              fill={matte('#fbfbf9')}
              stroke={RUBBER_EDGE}
              strokeWidth={0.8}
            />
          </g>
        )}
        {balloon === 'full' && (
          <Balloon
            x={60}
            y={MOUTH_Y}
            r={BALLOON_R}
            color={RUBBER}
            neck={{ half: 6, height: MOUTH_Y - BALLOON_FOOT }}
          />
        )}
        {tape && balloon === 'full' && (
          <g data-tape-drawn>
            <path
              d={`M${60 - BALLOON_R} ${cy} Q60 ${cy + 9} ${60 + BALLOON_R} ${cy}`}
              fill="none"
              stroke={TAPE}
              strokeWidth={4}
            />
            {[-20, -10, 0, 10, 20].map((dx) => {
              const y = cy + 4.5 * (1 - (dx / BALLOON_R) ** 2);
              return (
                <line
                  key={dx}
                  x1={60 + dx}
                  y1={y - 2}
                  x2={60 + dx}
                  y2={y + 2}
                  stroke={INK}
                  strokeWidth={0.8}
                />
              );
            })}
          </g>
        )}
        <path
          d={`M51 ${MOUTH_Y} H57 M63 ${MOUTH_Y} H69`}
          stroke={GLASS_LINE}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </svg>
    </figure>
  );
}
