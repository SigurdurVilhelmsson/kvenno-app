import { useId, type ReactNode } from 'react';

/**
 * Drawings of tools that more than one virtual experiment puts on its bench
 * (`docs/game-ux-standard.md`, lab bench). A tool moves here when a second lab
 * needs it, so the balance a student met in the density lab is the same balance
 * in every lab after it.
 */

/**
 * What stands on the balance's pan: nothing, a glass (empty or with water), a
 * piece of metal in a glass, or a powder in a weighing boat.
 */
export type OnPan = 'none' | 'empty' | 'water' | 'metal' | 'powder';

export interface BalanceViewProps {
  /** The text on the display, without its unit, or `null` before anything is weighed. */
  shown: string | null;
  caption?: string;
  onPan?: OnPan;
  /** Width classes, for where several tools stand side by side. */
  size?: string;
  /** An earlier weighing, kept under the one shown now: "Tómt: 112,45 g". */
  earlier?: string;
  /**
   * A drawing of the game's own on the pan, in place of `onPan`: SVG in the
   * balance's coordinates, where the pan's top is y = 44 and it runs from
   * x = 18 to x = 122. For what only one game weighs (a heap of screws, a pile
   * of carbon); something a second game weighs becomes an `OnPan` value.
   */
  load?: ReactNode;
}

/** The balance: a pan and its display, reading in grams. */
export function BalanceView({
  shown,
  caption,
  onPan = 'none',
  size = 'w-36 phone:w-28',
  earlier,
  load,
}: BalanceViewProps) {
  const drawn = load ? 'none' : onPan;
  return (
    <figure className={`mx-auto ${size}`} data-balance data-on-pan={load ? 'custom' : onPan}>
      {caption && (
        <figcaption className="text-center text-xs font-semibold text-warm-600">
          {caption}
        </figcaption>
      )}
      <svg
        viewBox="0 0 140 96"
        className="w-full h-auto"
        role="img"
        aria-label={shown ? `Vog. Skjárinn sýnir ${shown} g.` : 'Vog. Ekkert er á henni enn.'}
      >
        {load}
        {drawn === 'powder' && (
          <>
            <path d="M56 40 q14 -16 28 0 z" fill="#f5f5f4" stroke="#a8a29e" strokeWidth="1" />
            <path
              d="M46 36 l6 8 h36 l6 -8"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </>
        )}
        {drawn !== 'none' && drawn !== 'powder' && (
          <>
            {drawn === 'water' && <rect x="50" y="20" width="40" height="23" fill="#bae6fd" />}
            {drawn === 'metal' && (
              <rect x="58" y="29" width="24" height="14" rx="2" fill="#78716c" />
            )}
            <path
              d="M48 8 v30 q0 6 6 6 h32 q6 0 6 -6 v-30"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
            />
          </>
        )}
        <rect x="18" y="44" width="104" height="7" rx="3" fill="#a8a29e" />
        <rect x="8" y="51" width="124" height="40" rx="6" fill="#44403c" />
        <rect x="30" y="59" width="80" height="24" rx="3" fill="#ecfccb" />
        <text
          x="70"
          y="77"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
          fill="#1c1917"
        >
          {shown ? `${shown} g` : '—'}
        </text>
      </svg>
      {earlier && (
        <p className="text-center text-xs text-warm-600 whitespace-nowrap" data-earlier>
          {earlier}
        </p>
      )}
    </figure>
  );
}

/**
 * How far the making-up of a solution has come in a volumetric flask: empty, a
 * little in the bottom (a measure of stock solution run in), dissolved in part
 * of the water, filled into the neck short of the mark, or at the mark with the
 * stopper in.
 */
export type FlaskStage = 'tom' | 'botn' | 'half' | 'hals' | 'full';

export interface FlaskViewProps {
  stage: FlaskStage;
  /** The colour of the liquid. Nothing is drawn while the flask is empty. */
  liquid: string;
  /** What is printed beside the mark on the neck: "100 mL". */
  capacity: string;
  /** What a screen reader hears in place of the drawing. */
  label: string;
  /** Width classes, for where several tools stand side by side. */
  size?: string;
}

const FLASK_OUTLINE =
  'M33 8 v44 C33 62 12 72 12 92 C12 104 20 110 30 110 h20 C60 110 68 104 68 92 C68 72 47 62 47 52 v-44';
const FLASK_LEVEL: Record<Exclude<FlaskStage, 'tom'>, number> = {
  botn: 100,
  half: 84,
  hals: 42,
  full: 30,
};

/**
 * The volumetric flask, with its mark on the neck. First drawn for
 * Málmabekkurinn in `2-ar/redox-reactions`; here since Lausnabekkurinn in
 * `1-ar/lausnir` makes up its solutions in the same flask.
 */
export function FlaskView({
  stage,
  liquid,
  capacity,
  label,
  size = 'w-25 phone:w-20',
}: FlaskViewProps) {
  const clip = useId();
  return (
    <figure className="flex flex-col items-center" data-flask data-stage={stage}>
      <svg viewBox="0 0 100 116" className={`h-auto ${size}`} role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <path d={`${FLASK_OUTLINE} z`} />
          </clipPath>
        </defs>
        {stage !== 'tom' && (
          <rect
            x={0}
            y={FLASK_LEVEL[stage]}
            width={100}
            height={116}
            fill={liquid}
            clipPath={`url(#${clip})`}
          />
        )}
        <path
          d={FLASK_OUTLINE}
          fill="none"
          stroke="#64748b"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1={29} y1={30} x2={51} y2={30} stroke="#1c1917" strokeWidth={1.5} />
        <text x={54} y={33} fontSize={8} fontWeight={700} fill="#44403c">
          {capacity}
        </text>
        {stage === 'full' && <rect x={30} y={1} width={20} height={9} rx={2} fill="#a8a29e" />}
      </svg>
    </figure>
  );
}
