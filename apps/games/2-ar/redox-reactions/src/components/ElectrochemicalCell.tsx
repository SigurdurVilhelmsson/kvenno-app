import { useState, useEffect, useRef } from 'react';

import { Ball, Beaker, GLASS_LINE, matte, metal as metalPaint } from '@shared/components';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { standardPotential, type Couple } from '@shared/data/electrode-potentials';
import { printDecimal } from '@shared/utils';

import { CLEAR, COPPER_BLUE, ION_COLOR, METAL_COLOR } from '../data/colors';

/**
 * ElectrochemicalCell
 *
 * Interactive visualization of a galvanic (voltaic) cell showing:
 * - Two half-cells with electrodes
 * - Electron flow from anode to cathode
 * - Ion migration in solution
 * - Salt bridge
 * - Cell potential (E°cell)
 */

interface HalfCell {
  metal: string;
  metalSymbol: string;
  ion: string;
  ionCharge: string;
  standardPotential: number; // E° in volts
  solutionColor: string;
}

interface CellPair {
  id: string;
  name: string;
  anode: HalfCell;
  cathode: HalfCell;
  description: string;
}

/**
 * E° from the book's table (`@shared/data/electrode-potentials`, appendix m68870), to the two
 * decimals the cell shows, so the printed values add up to the printed E°cell. Iron was a typed
 * −0,44 until 2026-11-15; the book's −0,447 is −0,45, and the Fe–Cu cell 0,79 V.
 */
const bookE = (couple: Couple) => Math.round(standardPotential(couple) * 100) / 100;

/** Fe²⁺ colours its solution a pale green. */
const FE_SOLUTION = '#cfe0c0';

// Standard electrode potentials (E° vs SHE)
const CELL_PAIRS: CellPair[] = [
  {
    id: 'zn-cu',
    name: 'Daniell-hlað (Zn–Cu)',
    anode: {
      metal: 'Sink',
      metalSymbol: 'Zn',
      ion: 'Zn²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Zn2+/Zn'),
      solutionColor: CLEAR,
    },
    cathode: {
      metal: 'Kopar',
      metalSymbol: 'Cu',
      ion: 'Cu²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Cu2+/Cu'),
      solutionColor: COPPER_BLUE,
    },
    description: 'Klassískt dæmi um galvaníker. Zn oxast (tapar e⁻), Cu²⁺ afoxast (öðlast e⁻).',
  },
  {
    id: 'mg-cu',
    name: 'Mg–Cu galvaníker',
    anode: {
      metal: 'Magnesíum',
      metalSymbol: 'Mg',
      ion: 'Mg²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Mg2+/Mg'),
      solutionColor: CLEAR,
    },
    cathode: {
      metal: 'Kopar',
      metalSymbol: 'Cu',
      ion: 'Cu²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Cu2+/Cu'),
      solutionColor: COPPER_BLUE,
    },
    description: 'Mg er mjög hvarfgjarnt og gefur háa spennu. Notað í rafhlöður.',
  },
  {
    id: 'fe-cu',
    name: 'Fe–Cu galvaníker',
    anode: {
      metal: 'Járn',
      metalSymbol: 'Fe',
      ion: 'Fe²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Fe2+/Fe'),
      solutionColor: FE_SOLUTION,
    },
    cathode: {
      metal: 'Kopar',
      metalSymbol: 'Cu',
      ion: 'Cu²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Cu2+/Cu'),
      solutionColor: COPPER_BLUE,
    },
    description: 'Járn oxast frekar en kopar. Þetta útskýrir af hverju járn ryðgar.',
  },
  {
    id: 'zn-ag',
    name: 'Zn–Ag galvaníker',
    anode: {
      metal: 'Sink',
      metalSymbol: 'Zn',
      ion: 'Zn²⁺',
      ionCharge: '2+',
      standardPotential: bookE('Zn2+/Zn'),
      solutionColor: CLEAR,
    },
    cathode: {
      metal: 'Silfur',
      metalSymbol: 'Ag',
      ion: 'Ag⁺',
      ionCharge: '+',
      standardPotential: bookE('Ag+/Ag'),
      solutionColor: CLEAR,
    },
    description: 'Silfur hefur háa afoxunargetu. Notað í klukkurafhlöður.',
  },
];

/** A metal ion drifting in its own solution. */
interface Ion {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  side: 'anode' | 'cathode';
}

/** An electron, by how far it has come along the wire. */
interface Electron {
  id: number;
  along: number;
}

/** The electrons' way: up the anode, along the wire and down into the cathode, never the bridge. */
const ELECTRON_PATH = { left: 90, right: 310, wire: 40, foot: 128 };
const RISE = ELECTRON_PATH.foot - ELECTRON_PATH.wire;
const SPAN = ELECTRON_PATH.right - ELECTRON_PATH.left;
export const ELECTRON_WAY = 2 * RISE + SPAN;
const ELECTRON_SPEED = 1.2;
const MOST_ELECTRONS = 8;

/** Where an electron is once it has come this far. */
export function electronAt(along: number): { x: number; y: number } {
  const { left, right, wire, foot } = ELECTRON_PATH;
  if (along < RISE) return { x: left, y: foot - along };
  if (along < RISE + SPAN) return { x: left + along - RISE, y: wire };
  return { x: right, y: wire + along - RISE - SPAN };
}

/** Where the ions of each half-cell may drift: inside the glass and under the surface. */
const DRIFT = {
  anode: { left: 40, right: 140 },
  cathode: { left: 260, right: 360 },
  top: 132,
  bottom: 212,
};

const ionColor = (half: HalfCell) => ION_COLOR[half.ion as keyof typeof ION_COLOR];

/** Electrons one ion of this half-cell gains or loses: '2+' → 2, '+' → 1. */
export function electronsPerIon(half: Pick<HalfCell, 'ionCharge'>): number {
  const digits = half.ionCharge.replace(/[+-]/g, '');
  return digits === '' ? 1 : Number(digits);
}

/** "2e⁻", or "e⁻" for one electron — the way the game writes a half-equation elsewhere. */
function electronTerm(half: Pick<HalfCell, 'ionCharge'>): string {
  const n = electronsPerIon(half);
  return n === 1 ? 'e⁻' : `${n}e⁻`;
}

/** An electrode potential in volts, to two decimals with the Icelandic decimal comma. */
export function formatVolts(value: number): string {
  return printDecimal(value, 2);
}

/** Smallest on-screen size, in CSS px, a diagram label may shrink to on a narrow screen. */
const MIN_LABEL_PX = 12;

/**
 * Font size, in viewBox units, for a label whose desktop size is `base` when the diagram is
 * drawn at `scale` (rendered width / viewBox width). At full size with a mouse nothing
 * changes; once the SVG shrinks to fit a phone, or on any touch screen, labels grow in
 * viewBox units so they still render at MIN_LABEL_PX instead of shrinking with the drawing.
 */
export function cellLabelSize(base: number, scale: number, touch = false): number {
  if (!(scale > 0)) return base;
  if (scale >= 1 && !touch) return base;
  return Math.max(base, MIN_LABEL_PX / Math.min(scale, 1));
}

/** The bridge's middle line, and the light along its upper side. */
const BRIDGE = 'M126 160 V88 Q126 74 140 74 H260 Q274 74 274 88 V160';
const BRIDGE_LIGHT = 'M123.5 156 V88 Q123.5 71.5 140 71.5 H258';

interface ElectrochemicalCellProps {
  compact?: boolean;
  interactive?: boolean;
  initialPair?: string;
}

export function ElectrochemicalCell({
  compact = false,
  interactive = true,
  initialPair = 'zn-cu',
}: ElectrochemicalCellProps) {
  const [selectedPair, setSelectedPair] = useState(initialPair);
  const [isRunning, setIsRunning] = useState(false);
  const [ions, setIons] = useState<Ion[]>([]);
  const [electrons, setElectrons] = useState<Electron[]>([]);
  const [showLabels, setShowLabels] = useState(true);
  const animationRef = useRef<number | null>(null);
  const particleIdRef = useRef(0);
  const diagramRef = useRef<HTMLDivElement>(null);
  const diagramWidth = useContainerWidth(diagramRef);

  const pair = CELL_PAIRS.find((p) => p.id === selectedPair) || CELL_PAIRS[0];
  const cellPotential = pair.cathode.standardPotential - pair.anode.standardPotential;

  // Start with ions in both solutions and a few electrons on their way
  useEffect(() => {
    if (!isRunning) {
      setIons([]);
      setElectrons([]);
      return;
    }
    setElectrons([0, 1, 2].map((i) => ({ id: particleIdRef.current++, along: i * 50 })));
    setIons(
      (['anode', 'cathode'] as const).flatMap((side) =>
        Array.from({ length: 4 }, () => ({
          id: particleIdRef.current++,
          x: DRIFT[side].left + Math.random() * (DRIFT[side].right - DRIFT[side].left),
          y: DRIFT.top + Math.random() * (DRIFT.bottom - DRIFT.top),
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          side,
        }))
      )
    );
  }, [isRunning, selectedPair]);

  // Animation loop
  useEffect(() => {
    if (!isRunning) return;

    const animate = () => {
      setIons((prev) =>
        prev.map((ion) => {
          const { left, right } = DRIFT[ion.side];
          let vx = (ion.vx + (Math.random() - 0.5) * 0.1) * 0.98;
          let vy = (ion.vy + (Math.random() - 0.5) * 0.1) * 0.98;
          const x = ion.x + ion.vx;
          const y = ion.y + ion.vy;
          if (x < left || x > right) vx = -vx;
          if (y < DRIFT.top || y > DRIFT.bottom) vy = -vy;
          return {
            ...ion,
            x: Math.min(right, Math.max(left, x)),
            y: Math.min(DRIFT.bottom, Math.max(DRIFT.top, y)),
            vx,
            vy,
          };
        })
      );
      setElectrons((prev) => {
        const next = prev
          .map((e) => ({ ...e, along: e.along + ELECTRON_SPEED }))
          .filter((e) => e.along < ELECTRON_WAY);
        // The next one leaves the anode once the last has some way on it.
        const last = Math.min(ELECTRON_WAY, ...next.map((e) => e.along));
        if (last > ELECTRON_WAY / MOST_ELECTRONS) {
          next.push({ id: particleIdRef.current++, along: 0 });
        }
        return next;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRunning]);

  const width = compact ? 320 : 400;
  const height = compact ? 200 : 250;
  // The SVG shrinks to its container on a phone; its labels must not shrink with it.
  const scale = diagramWidth !== null && diagramWidth < width ? diagramWidth / width : 1;
  const touch =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
  const fs = (base: number) => cellLabelSize(base, scale, touch);
  const voltSize = fs(12);
  const electrodeSize = fs(14);
  // The symbol stands on shaded metal and may be wider than it, so it carries an edge of its own.
  const electrodeHalo = { stroke: '#3f3a36', strokeWidth: 3, paintOrder: 'stroke' as const };

  return (
    <div
      className={`${compact ? 'p-3' : 'p-3 sm:p-4'} bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200`}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className={`font-bold text-amber-800 ${compact ? 'text-sm' : 'text-base'}`}>
          Galvaníker
        </h3>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-warm-600 cursor-pointer pointer-coarse:min-h-11 pointer-coarse:text-sm">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="rounded border-warm-300 shrink-0 pointer-coarse:size-6"
            />
            Merki
          </label>
        </div>
      </div>

      {/* Cell selector */}
      {interactive && (
        <div className="flex gap-2 mb-4 flex-wrap">
          {CELL_PAIRS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setSelectedPair(p.id);
                setIsRunning(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all pointer-coarse:min-h-11 ${
                selectedPair === p.id
                  ? 'bg-amber-500 text-white'
                  : 'bg-white text-warm-600 hover:bg-amber-100'
              }`}
            >
              {p.anode.metalSymbol}-{p.cathode.metalSymbol}
            </button>
          ))}
        </div>
      )}

      {/* SVG Cell Diagram */}
      <div ref={diagramRef} className="flex justify-center mb-4">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto bg-warm-50 rounded-xl border border-warm-200"
          // aspect-ratio sizes the border box, as the width/height attributes did: height
          // 'auto' alone would size the content box and grow the desktop diagram by a pixel.
          style={{ maxWidth: width, aspectRatio: `${width} / ${height}` }}
          // Moves on every frame while running, so scripts/desktop-compare.mjs masks it.
          data-live
          role="img"
          aria-label={`Galvaníker: ${pair.anode.metal} anóða og ${pair.cathode.metal} katóða með rafeinda- og jónaflæði`}
        >
          <title>
            Rafefnahlað með {pair.anode.metal}/{pair.cathode.metal}
          </title>
          {/* Wire connecting electrodes */}
          <path
            d="M 90 70 L 90 40 L 310 40 L 310 70"
            fill="none"
            stroke="#44403c"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* The two half-cells: each metal in a solution of its own ion */}
          {(
            [
              { half: pair.anode, x: 30, strip: 80, plug: 126 },
              { half: pair.cathode, x: 250, strip: 300, plug: 274 },
            ] as const
          ).map(({ half, x, strip, plug }) => (
            <Beaker
              key={x}
              x={x}
              y={86}
              width={120}
              height={144}
              level={118}
              color={half.solutionColor}
              line={2}
            >
              <rect
                x={strip}
                y={62}
                width={20}
                height={140}
                rx={2}
                fill={metalPaint(METAL_COLOR[half.metalSymbol as keyof typeof METAL_COLOR])}
              />
              <rect x={plug - 6} y={158} width={12} height={9} rx={2.5} fill={matte('#f5f1ea')} />
            </Beaker>
          ))}

          {/* Salt bridge: one bent tube of salt solution, over both rims and into both solutions */}
          <path d={BRIDGE} fill="none" stroke={GLASS_LINE} strokeWidth="13" />
          <path d={BRIDGE} fill="none" stroke="#dfe9ee" strokeWidth="10" />
          <path
            d={BRIDGE_LIGHT}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* What moves while the cell runs */}
          {ions.map((ion) => (
            <Ball
              key={ion.id}
              x={ion.x}
              y={ion.y}
              r={6}
              color={ionColor(ion.side === 'anode' ? pair.anode : pair.cathode)}
              stroke="#64748b"
              strokeWidth={0.7}
            />
          ))}
          {electrons.map((e) => (
            <g key={e.id} data-electron>
              <Ball {...electronAt(e.along)} r={4} color="#fbbf24" />
            </g>
          ))}

          {/* Voltmeter */}
          <circle
            cx="200"
            cy="40"
            r={voltSize > 12 ? voltSize * 1.75 : 20}
            fill={matte('#fafaf9')}
            stroke="#78716c"
            strokeWidth="2.5"
          />
          <text
            x="200"
            y={45 + (voltSize - 12) * 0.375}
            textAnchor="middle"
            fontSize={voltSize}
            fontWeight="bold"
            fill="#424242"
          >
            {formatVolts(cellPotential)}V
          </text>

          {/* Labels */}
          {showLabels && (
            <>
              {/* Anode label */}
              <text
                x="90"
                y="245"
                textAnchor="middle"
                fontSize={fs(12)}
                fontWeight="bold"
                fill="#d32f2f"
              >
                Anóða (-)
              </text>
              {/* This line and its cathode twin sit below the viewBox and have never shown.
                  They keep their desktop size: enlarged, their tops would peek in, clipped. */}
              <text x="90" y={compact ? 258 : 260} textAnchor="middle" fontSize="10" fill="#616161">
                {pair.anode.metalSymbol} → {pair.anode.ion} + {electronTerm(pair.anode)}
              </text>

              {/* Cathode label */}
              <text
                x="310"
                y="245"
                textAnchor="middle"
                fontSize={fs(12)}
                fontWeight="bold"
                fill="#1976d2"
              >
                Katóða (+)
              </text>
              <text
                x="310"
                y={compact ? 258 : 260}
                textAnchor="middle"
                fontSize="10"
                fill="#616161"
              >
                {pair.cathode.ion} + {electronTerm(pair.cathode)} → {pair.cathode.metalSymbol}
              </text>

              {/* Salt bridge label */}
              <text x="200" y="98" textAnchor="middle" fontSize={fs(10)} fill="#44403c">
                Saltbrú
              </text>

              {/* Electrode symbols */}
              <text
                x="90"
                y="135"
                textAnchor="middle"
                fontSize={electrodeSize}
                fontWeight="bold"
                fill="white"
                {...electrodeHalo}
              >
                {pair.anode.metalSymbol}
              </text>
              <text
                x="310"
                y="135"
                textAnchor="middle"
                fontSize={electrodeSize}
                fontWeight="bold"
                fill="white"
                {...electrodeHalo}
              >
                {pair.cathode.metalSymbol}
              </text>

              {/* Electron flow arrow */}
              <path
                d="M 130 40 L 170 40"
                fill="none"
                stroke="#b45309"
                strokeWidth="2"
                markerEnd="url(#arrowhead)"
              />
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="7"
                  refX="9"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon points="0 0, 10 3.5, 0 7" fill="#b45309" />
                </marker>
              </defs>
              <text
                x="150"
                y="32"
                textAnchor="middle"
                fontSize={fs(9)}
                fontWeight="bold"
                fill="#92400e"
              >
                e⁻
              </text>
            </>
          )}
        </svg>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-4 mb-4">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`px-6 py-2 rounded-lg font-medium transition-all pointer-coarse:min-h-11 ${
            isRunning
              ? 'bg-red-500 hover:bg-red-600 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {isRunning ? '⏹ Stöðva' : '▶ Keyra'}
        </button>
      </div>

      {/* Cell info */}
      <div className="bg-white rounded-lg p-3 border border-amber-200">
        <div className="text-center mb-2">
          <span className="font-bold text-amber-700">{pair.name}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3 text-sm mb-3">
          <div className="bg-red-50 p-2 rounded border border-red-200">
            <div className="font-medium text-red-700">Anóða (oxun)</div>
            <div className="text-xs text-red-600">
              {pair.anode.metalSymbol} → {pair.anode.ion} + {electronTerm(pair.anode)}
            </div>
            <div className="text-xs text-warm-500">
              E° = {formatVolts(pair.anode.standardPotential)} V
            </div>
          </div>
          <div className="bg-blue-50 p-2 rounded border border-blue-200">
            <div className="font-medium text-blue-700">Katóða (afoxun)</div>
            <div className="text-xs text-blue-600">
              {pair.cathode.ion} + {electronTerm(pair.cathode)} → {pair.cathode.metalSymbol}
            </div>
            <div className="text-xs text-warm-500">
              E° = {formatVolts(pair.cathode.standardPotential)} V
            </div>
          </div>
        </div>

        <div className="text-center p-2 bg-amber-100 rounded-lg">
          <div className="text-sm text-amber-700">
            <strong>
              E°<sub className="max-sm:text-[12px] pointer-coarse:text-[12px]">ker</sub>
            </strong>{' '}
            = E°<sub className="max-sm:text-[12px] pointer-coarse:text-[12px]">katóða</sub> - E°
            <sub className="max-sm:text-[12px] pointer-coarse:text-[12px]">anóða</sub> ={' '}
            {formatVolts(pair.cathode.standardPotential)} - (
            {formatVolts(pair.anode.standardPotential)}) ={' '}
            <strong>{formatVolts(cellPotential)} V</strong>
          </div>
        </div>

        <p className={`mt-2 text-center ${compact ? 'text-xs' : 'text-sm'} text-warm-600`}>
          {pair.description}
        </p>
      </div>

      {/* Educational note */}
      <div className={`mt-3 text-center ${compact ? 'text-xs' : 'text-sm'} text-warm-600`}>
        <p>
          <strong>Galvaníker</strong> breytir efnaorku í raforku. Rafeindir flæða frá anóðu til
          katóðu.
        </p>
      </div>
    </div>
  );
}

export default ElectrochemicalCell;
