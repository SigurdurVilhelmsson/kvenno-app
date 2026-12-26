import { type ReactNode } from 'react';

import { Vessel, glare, matte, metal, shadow } from '../Shaded';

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
  /** The colour of a powder on the pan, for a salt that is not white. */
  powder?: string;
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
  powder = '#eceae7',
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
        <ellipse cx="72" cy="91.5" rx="66" ry="4" fill={shadow()} />
        {load}
        {drawn === 'powder' && (
          <>
            <path d="M54 41 q6 -4 9 -12 q7 -7 14 0 q3 8 9 12 z" fill={matte(powder)} />
            <path
              d="M46 36 l6 8 h36 l6 -8 q-24 6 -48 0 z"
              fill={metal('#cfd8dd', 'across')}
              stroke="#7d95a3"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </>
        )}
        {drawn !== 'none' && drawn !== 'powder' && (
          <Vessel
            outline="M48 8 v30 q0 6 6 6 h32 q6 0 6 -6 v-30"
            body={{ x: 48, width: 44 }}
            mouth={{ x: 70, y: 8, rx: 22, ry: 2.6 }}
            level={drawn === 'water' ? { y: 20, x: 70, rx: 21, ry: 2.4 } : null}
            bottom={44}
            glareAt={{ x: 51.5, y: 13, height: 25, width: 2.6 }}
          >
            {drawn === 'metal' && (
              <rect x="58" y="29" width="24" height="14" rx="2" fill={metal('#8d949a')} />
            )}
          </Vessel>
        )}
        <rect x="18" y="44" width="104" height="7" rx="3" fill={metal('#b4bcc2', 'across')} />
        <rect x="8" y="51" width="124" height="40" rx="6" fill={matte('#4b5156')} />
        <rect x="30" y="59" width="80" height="24" rx="3" fill="#e4f3c6" stroke="#2b3033" />
        <rect x="32" y="60.5" width="76" height="6" rx="2" fill={glare()} opacity="0.5" />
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
export type FlaskStage = 'tom' | 'botn' | 'half' | 'tekid' | 'hals' | 'full';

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
  /** What lies in the liquid, in the drawing's own units (100 by 116): particles, a question mark. */
  children?: ReactNode;
}

const FLASK_OUTLINE =
  'M33 8 v44 C33 62 12 72 12 92 C12 104 20 110 30 110 h20 C60 110 68 104 68 92 C68 72 47 62 47 52 v-44';
/** Where the surface stands at each stage, and half the flask's width there. */
const FLASK_LEVEL: Record<Exclude<FlaskStage, 'tom'>, { y: number; rx: number; ry: number }> = {
  botn: { y: 100, rx: 26, ry: 2.6 },
  half: { y: 84, rx: 26.6, ry: 3 },
  tekid: { y: 77, rx: 23, ry: 2.8 },
  hals: { y: 42, rx: 6.4, ry: 1.2 },
  full: { y: 30, rx: 6.4, ry: 1.2 },
};

/**
 * The volumetric flask, with its mark on the neck. First drawn for
 * Málmatilraunin in `2-ar/redox-reactions`; here since Lausnatilraunin in
 * `1-ar/lausnir` makes up its solutions in the same flask.
 */
export function FlaskView({
  stage,
  liquid,
  capacity,
  label,
  size = 'w-25 phone:w-20',
  children,
}: FlaskViewProps) {
  return (
    <figure className="flex flex-col items-center" data-flask data-stage={stage}>
      <svg viewBox="0 0 100 116" className={`h-auto ${size}`} role="img" aria-label={label}>
        <ellipse cx={42} cy={110.5} rx={32} ry={3.4} fill={shadow()} />
        <Vessel
          outline={FLASK_OUTLINE}
          body={{ x: 12, width: 56 }}
          mouth={{ x: 40, y: 8, rx: 8, ry: 1.6 }}
          level={stage === 'tom' ? null : { ...FLASK_LEVEL[stage], x: 40 }}
          bottom={110}
          color={liquid}
          glareAt={{ x: 18.5, y: 80, height: 18, width: 3.4 }}
          line={1.8}
        >
          {children}
        </Vessel>
        <line x1={29} y1={30} x2={51} y2={30} stroke="#1c1917" strokeWidth={1.5} />
        <text x={54} y={33} fontSize={8} fontWeight={700} fill="#44403c">
          {capacity}
        </text>
        {stage === 'full' && (
          <rect x={30} y={1} width={20} height={9} rx={2} fill={matte('#8f7a66')} />
        )}
      </svg>
    </figure>
  );
}
