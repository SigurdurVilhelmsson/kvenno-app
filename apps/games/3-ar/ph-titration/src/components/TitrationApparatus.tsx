import React from 'react';

import {
  GLASS_LINE,
  Shadow,
  Vessel,
  WATER,
  ball,
  glass,
  liquid,
  matte,
  metal,
} from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { getIndicatorColor } from '../data/indicators';
import { getPHColor } from '../utils/ph-calculations';

interface TitrationApparatusProps {
  /** Titrant delivered so far, mL: the burette reading. */
  volumeAdded: number;
  /** The burette's scale, mL. */
  maxVolume?: number;
  /** The sample's volume in the flask before any titrant, mL. */
  volumeAnalyte: number;
  pH: number;
  selectedIndicator: string | null;
  /** True while titrant is running: a drop falls from the tip. */
  isPouring?: boolean;
  /** True before an indicator is in: the solution shows no colour at all. */
  colourless?: boolean;
}

// Geometry, in viewBox units (160 × 430). The burette stands on the stand's
// rod and its tip sits in the flask's neck, as on a bench.
const BURETTE_X = 100; // centre line of burette, tip and flask
const TUBE_W = 18;
const TUBE_TOP = 12;
const SCALE_TOP = 28; // the 0 mL mark
const SCALE_BOTTOM = 252; // the maxVolume mark
const TUBE_BOTTOM = 266;
const STOPCOCK_Y = 276;
const TIP_END = 318;
const NECK_TOP = 306;
const NECK_W = 24;
const SHOULDER_Y = 336;
const FLASK_BOTTOM = 404;
const FLASK_HALF = 52;
const FLASK_CAPACITY = 110; // mL that would fill the body to the shoulder

const flaskOutline = (() => {
  const nl = BURETTE_X - NECK_W / 2;
  const nr = BURETTE_X + NECK_W / 2;
  const bl = BURETTE_X - FLASK_HALF;
  const br = BURETTE_X + FLASK_HALF;
  return [
    `M ${nl} ${NECK_TOP}`,
    `L ${nl} ${SHOULDER_Y}`,
    `L ${bl + 4} ${FLASK_BOTTOM - 8}`,
    `Q ${bl} ${FLASK_BOTTOM} ${bl + 9} ${FLASK_BOTTOM}`,
    `L ${br - 9} ${FLASK_BOTTOM}`,
    `Q ${br} ${FLASK_BOTTOM} ${br - 4} ${FLASK_BOTTOM - 8}`,
    `L ${nr} ${SHOULDER_Y}`,
    `L ${nr} ${NECK_TOP}`,
  ].join(' ');
})();

/** Half the flask's inside at a height, for the width of the liquid's surface. */
const halfAt = (y: number) =>
  y <= SHOULDER_Y
    ? NECK_W / 2
    : NECK_W / 2 +
      (FLASK_HALF - 2 - NECK_W / 2) * ((y - SHOULDER_Y) / (FLASK_BOTTOM - 8 - SHOULDER_Y));

/**
 * The bench: a stand, a burette clamped to it and a conical flask under its
 * tip on a white tile. The burette reads 0 mL at the top and drains as
 * titrant runs into the flask, as a real one does; the flask takes the
 * indicator's colour, or a universal-indicator colour before one is chosen.
 *
 * One SVG, so the parts keep their places at every width. It replaced a
 * burette and a flask drawn side by side, the burette's scale upside down and
 * filling as it delivered, the flask with no outline (2026-11-14).
 */
export const TitrationApparatus: React.FC<TitrationApparatusProps> = ({
  volumeAdded,
  maxVolume = 60,
  volumeAnalyte,
  pH,
  selectedIndicator,
  isPouring = false,
  colourless: noIndicator = false,
}) => {
  const delivered = Math.min(Math.max(volumeAdded, 0), maxVolume);
  const mlToY = (ml: number) => SCALE_TOP + (ml / maxVolume) * (SCALE_BOTTOM - SCALE_TOP);
  const meniscusY = mlToY(delivered);

  const totalVolume = volumeAnalyte + delivered;
  const level = Math.min(totalVolume / FLASK_CAPACITY, 0.92);
  const liquidTop = FLASK_BOTTOM - level * (FLASK_BOTTOM - SHOULDER_Y);

  const solutionColor = noIndicator
    ? 'transparent'
    : selectedIndicator
      ? getIndicatorColor(selectedIndicator, pH)
      : getPHColor(pH);
  const colourless = solutionColor === 'transparent';

  const tubeL = BURETTE_X - TUBE_W / 2;
  const tubeR = BURETTE_X + TUBE_W / 2;

  // Graduations: a short mark every mL, a longer one every 5, a number every 10.
  const marks: React.ReactElement[] = [];
  for (let ml = 0; ml <= maxVolume; ml++) {
    const y = mlToY(ml);
    const len = ml % 10 === 0 ? 9 : ml % 5 === 0 ? 6 : 3.5;
    marks.push(
      <line
        key={`m${ml}`}
        x1={tubeL}
        x2={tubeL + len}
        y1={y}
        y2={y}
        stroke="#334155"
        strokeWidth={ml % 5 === 0 ? 0.9 : 0.6}
      />
    );
    if (ml % 10 === 0) {
      marks.push(
        <text
          key={`t${ml}`}
          x={tubeL - 4}
          y={y + 5}
          textAnchor="end"
          fontSize={14}
          fontWeight={600}
          fill="#334155"
        >
          {ml}
        </text>
      );
    }
  }

  const label = `Títrunarbúnaður. Búrettan sýnir ${formatDecimal(delivered, 2)} mL. Í keiluflöskunni eru ${formatDecimal(totalVolume, 1)} mL lausnar með pH ${formatDecimal(pH, 2)}.`;

  return (
    <svg
      viewBox="0 0 160 430"
      role="img"
      aria-label={label}
      data-burette-ml={delivered}
      className="h-[260px] w-auto md:h-[440px] lg:h-[480px] phone:h-[250px]"
    >
      {/* Stand: base plate and rod */}
      <rect x={6} y={414} width={148} height={10} rx={3} fill={metal('#5b6872', 'across')} />
      <rect x={20} y={6} width={6} height={410} rx={2} fill={metal('#a3afb8')} />

      {/* Clamp holding the burette */}
      <rect x={26} y={87.5} width={tubeL - 24} height={5} fill={metal('#5b6872', 'across')} />
      <rect x={17} y={83} width={12} height={14} rx={2.5} fill={matte('#39454e')} />

      {/* White tile under the flask, so a colour change shows */}
      <rect
        x={BURETTE_X - 58}
        y={FLASK_BOTTOM}
        width={116}
        height={8}
        rx={1.5}
        fill="#ffffff"
        stroke="#cbd5e1"
      />
      <Shadow x={BURETTE_X + 2} y={FLASK_BOTTOM + 1.5} width={112} />

      {/* Burette: the glass, and titrant from the meniscus down to the stopcock */}
      <rect
        x={tubeL}
        y={TUBE_TOP}
        width={TUBE_W}
        height={TUBE_BOTTOM - TUBE_TOP}
        rx={2}
        fill={glass()}
      />
      <rect
        x={tubeL + 1.2}
        y={meniscusY}
        width={TUBE_W - 2.4}
        height={TUBE_BOTTOM - meniscusY}
        fill={liquid(WATER)}
        opacity={0.9}
        data-titrant
      />
      <path
        d={`M ${tubeL + 1.5} ${meniscusY - 2} Q ${BURETTE_X} ${meniscusY + 4} ${tubeR - 1.5} ${meniscusY - 2}`}
        fill="none"
        stroke="#3f7f96"
        strokeWidth={1.4}
      />
      {/* Stem, stopcock and tip, full of titrant below the tap */}
      <path
        d={`M ${tubeL} ${TUBE_BOTTOM} L ${BURETTE_X - 3} ${TUBE_BOTTOM + 8} L ${BURETTE_X - 3} ${STOPCOCK_Y + 12} L ${BURETTE_X - 1} ${TIP_END} L ${BURETTE_X + 1} ${TIP_END} L ${BURETTE_X + 3} ${STOPCOCK_Y + 12} L ${BURETTE_X + 3} ${TUBE_BOTTOM + 8} L ${tubeR} ${TUBE_BOTTOM} Z`}
        fill={liquid(WATER)}
        stroke={GLASS_LINE}
        strokeWidth={1.2}
        strokeLinejoin="round"
        data-tip
      />
      <rect
        x={tubeL}
        y={TUBE_TOP}
        width={TUBE_W}
        height={TUBE_BOTTOM - TUBE_TOP}
        rx={2}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={1.4}
      />
      <rect
        x={tubeR - 5}
        y={TUBE_TOP + 6}
        width={1.8}
        height={TUBE_BOTTOM - TUBE_TOP - 12}
        rx={0.9}
        fill="#ffffff"
        opacity={0.8}
      />
      {marks}
      <text x={tubeR + 4} y={SCALE_TOP + 5} fontSize={11} fill="#64748b">
        mL
      </text>
      {/* The clamp's jaws close round the tube, over the glass and clear of its numbers */}
      <path
        d={`M${tubeL - 1} 82 H${tubeR + 2} M${tubeL - 1} 98 H${tubeR + 2} M${tubeR + 2} 82 V98`}
        fill="none"
        stroke="#5b6872"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Stopcock: the key turns across the stem when it runs */}
      <circle
        cx={BURETTE_X}
        cy={STOPCOCK_Y}
        r={6}
        fill={ball('#dfe7ec')}
        stroke={GLASS_LINE}
        strokeWidth={1.2}
      />
      <rect
        x={BURETTE_X - (isPouring ? 3 : 15)}
        y={STOPCOCK_Y - (isPouring ? 15 : 3)}
        width={isPouring ? 6 : 30}
        height={isPouring ? 30 : 6}
        rx={3}
        fill={isPouring ? metal('#4b86a8') : metal('#4b86a8', 'across')}
      />

      {/* A drop falling while titrant runs */}
      {isPouring && (
        <g data-live="">
          <circle
            cx={BURETTE_X}
            cy={TIP_END + 4}
            r={2.4}
            fill={ball('#6fb7d0')}
            className="animate-drip"
          />
        </g>
      )}

      {/* Conical flask */}
      <Vessel
        outline={flaskOutline}
        body={{ x: BURETTE_X - FLASK_HALF, width: FLASK_HALF * 2 }}
        mouth={{ x: BURETTE_X, y: NECK_TOP, rx: NECK_W / 2 + 2.5, ry: 2.6 }}
        level={{ y: liquidTop, x: BURETTE_X, rx: halfAt(liquidTop) - 1, ry: 3.6 }}
        bottom={FLASK_BOTTOM}
        color={colourless ? WATER : solutionColor}
        line={1.8}
      >
        <path
          d={`M ${BURETTE_X - NECK_W / 2 + 4} ${SHOULDER_Y + 4} L ${BURETTE_X - FLASK_HALF + 14} ${FLASK_BOTTOM - 14}`}
          stroke="#ffffff"
          strokeWidth={3}
          opacity={0.6}
          strokeLinecap="round"
        />
      </Vessel>
    </svg>
  );
};
