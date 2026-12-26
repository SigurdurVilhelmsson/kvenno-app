import React from 'react';

import { ballCss, darker, lighter } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { getPHColor } from '../utils/ph-calculations';

interface PHMeterProps {
  pH: number;
  isActive?: boolean;
}

/** The meter's casing. */
const CASE = '#5b6872';

/** A digital pH meter: a casing with a pale display, and the pH scale under the reading. */
export const PHMeter: React.FC<PHMeterProps> = ({ pH, isActive = true }) => {
  const pHColor = getPHColor(pH);

  return (
    <div className="flex flex-col items-center">
      <div
        className="rounded-xl border p-4"
        style={{
          background: `linear-gradient(${lighter(CASE, 0.22)}, ${CASE} 30%, ${darker(CASE, 0.3)})`,
          borderColor: darker(CASE, 0.5),
        }}
        role="meter"
        aria-label={isActive ? `pH-mælir: ${formatDecimal(pH, 2)}` : 'pH-mælir: í biðstöðu'}
        aria-valuenow={isActive ? pH : undefined}
        aria-valuemin={0}
        aria-valuemax={14}
      >
        {/* Brand label */}
        <div className="text-center mb-2">
          <p className="text-xs text-white font-bold">pH-MÆLIR</p>
        </div>

        {/* Display screen */}
        <div
          className="rounded px-6 py-4 mb-3 border-2"
          style={{
            background: 'linear-gradient(#d3e2ab, #e6f1c8 35%, #dcebb6)',
            borderColor: darker(CASE, 0.55),
          }}
        >
          {isActive ? (
            <div className="text-center">
              <div className="text-4xl font-bold tabular-nums text-warm-900">
                {formatDecimal(pH, 2)}
              </div>
              <div className="text-xs text-warm-700 mt-1">pH</div>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-4xl font-bold text-warm-700">---</div>
              <div className="text-xs text-warm-700 mt-1">BIÐSTAÐA</div>
            </div>
          )}
        </div>

        {/* pH scale indicator */}
        <div className="relative h-6 rounded overflow-hidden">
          {/* pH gradient bar */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to right, #8B0000 0%, #DC143C 7%, #FF0000 14%, #FF4500 21%, #FF6347 28%, #FFA500 35%, #FFD700 42%, #00FF00 50%, #00CED1 57%, #1E90FF 64%, #0000FF 71%, #4B0082 78%, #8B00FF 85%, #9400D3 92%, #800080 100%)',
            }}
          />

          {/* Current pH marker */}
          {isActive && (
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
              style={{
                left: `${(pH / 14) * 100}%`,
                transform: 'translateX(-50%)',
                boxShadow: '0 0 4px rgba(255, 255, 255, 0.8)',
              }}
            >
              <div className="absolute -top-1 left-1/2 transform -translate-x-1/2">
                <div className="w-0 h-0 border-l-2 border-r-2 border-t-3 border-transparent border-t-white" />
              </div>
            </div>
          )}
        </div>

        {/* Scale numbers */}
        <div className="flex justify-between mt-1 text-xs text-white">
          <span>0</span>
          <span>7</span>
          <span>14</span>
        </div>
      </div>

      {/* Labels */}
      <div className="mt-2 text-center">
        <p className="inline-flex items-center gap-1.5 text-xs text-warm-600 font-semibold">
          <span
            aria-hidden="true"
            className="h-3 w-3 rounded-full"
            style={{ background: ballCss(pHColor) }}
          />
          {pH < 7 ? 'Súr lausn' : pH > 7 ? 'Basísk lausn' : 'Hlutlaus'}
        </p>
      </div>
    </div>
  );
};
