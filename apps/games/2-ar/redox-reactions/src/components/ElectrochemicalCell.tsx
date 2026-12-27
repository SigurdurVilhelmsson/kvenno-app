/**
 * A galvanic cell to look at: two half-cells, the wire with its voltmeter, and the salt bridge.
 * The student changes the metals and sees the voltage change, and plays the reaction through
 * once: the metal at the anóða gives an ion and leaves its electrons, they cross by the wire,
 * and at the katóða the ion takes them up. The same three steps stand in words beside it, at
 * rest too, so nothing has to be read off the movement.
 *
 * Everything written is worked out from the book's table (`engine/kerspenna.ts`). Until
 * 2026-12-26 this was a panel under Stig 2's questions, with a run button that sent electrons
 * round without an end, a checkbox that hid the labels, and E°ker's formula unexplained.
 */

import { useEffect, useRef, useState } from 'react';

import {
  Ball,
  Beaker,
  GLASS_LINE,
  InfoBox,
  Segments,
  ballCss,
  matte,
  metal as metalPaint,
} from '@shared/components';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import type { Couple } from '@shared/data/electrode-potentials';
import { formatDecimal } from '@shared/utils';

import {
  CLEAR,
  COPPER_BLUE,
  ELECTRON_COLOR,
  HALF_STYLE,
  ION_COLOR,
  METAL_COLOR,
} from '../data/colors';
import {
  cellHalves,
  ecell,
  electronsOf,
  electronsTransferred,
  type Cell,
} from '../engine/kerspenna';
import { HalfBox } from './HalfBox';

type Metal = keyof typeof METAL_COLOR;
type MetalIon = Exclude<keyof typeof ION_COLOR, 'SO₄²⁻'>;

interface HalfCell {
  couple: Couple;
  symbol: Metal;
  ion: MetalIon;
  /** The metal's name, as it stands in the picture's description. */
  name: string;
  solution: string;
}

const HALF_CELLS = {
  Zn: { couple: 'Zn2+/Zn', symbol: 'Zn', ion: 'Zn²⁺', name: 'sink', solution: CLEAR },
  Mg: { couple: 'Mg2+/Mg', symbol: 'Mg', ion: 'Mg²⁺', name: 'magnesíum', solution: CLEAR },
  // Fe²⁺ colours its solution a pale green.
  Fe: { couple: 'Fe2+/Fe', symbol: 'Fe', ion: 'Fe²⁺', name: 'járn', solution: '#cfe0c0' },
  Cu: { couple: 'Cu2+/Cu', symbol: 'Cu', ion: 'Cu²⁺', name: 'kopar', solution: COPPER_BLUE },
  Ag: { couple: 'Ag+/Ag', symbol: 'Ag', ion: 'Ag⁺', name: 'silfur', solution: CLEAR },
} as const satisfies Record<Metal, HalfCell>;

/** The metals to choose between, the anóða first. */
export const CELL_PAIRS = [
  { id: 'zn-cu', anode: HALF_CELLS.Zn, cathode: HALF_CELLS.Cu },
  { id: 'mg-cu', anode: HALF_CELLS.Mg, cathode: HALF_CELLS.Cu },
  { id: 'fe-cu', anode: HALF_CELLS.Fe, cathode: HALF_CELLS.Cu },
  { id: 'zn-ag', anode: HALF_CELLS.Zn, cathode: HALF_CELLS.Ag },
] as const;
type PairId = (typeof CELL_PAIRS)[number]['id'];

/** How long each of the three steps takes, in ms. */
const STEP_MS = [1600, 2600, 1600];
const TOTAL_MS = STEP_MS.reduce((sum, ms) => sum + ms, 0);

/** The electrons' way: up the anode, along the wire and down into the cathode, never the bridge. */
const ELECTRON_PATH = { left: 90, right: 310, wire: 40, foot: 160 };
const RISE = ELECTRON_PATH.foot - ELECTRON_PATH.wire;
const SPAN = ELECTRON_PATH.right - ELECTRON_PATH.left;
export const ELECTRON_WAY = 2 * RISE + SPAN;
/** One electron follows the other at this distance. */
const ELECTRON_GAP = 22;

/** Where an electron is once it has come this far. */
export function electronAt(along: number): { x: number; y: number } {
  const { left, right, wire, foot } = ELECTRON_PATH;
  if (along < RISE) return { x: left, y: foot - along };
  if (along < RISE + SPAN) return { x: left + along - RISE, y: wire };
  return { x: right, y: wire + along - RISE - SPAN };
}

/** Which step a moment of the run is in, and how far it has come in it, 0 to 1. */
export function stepAt(elapsed: number): { step: 0 | 1 | 2; share: number } {
  let left = Math.min(Math.max(elapsed, 0), TOTAL_MS);
  for (const step of [0, 1] as const) {
    if (left < STEP_MS[step]) return { step, share: left / STEP_MS[step] };
    left -= STEP_MS[step];
  }
  return { step: 2, share: left / STEP_MS[2] };
}

/** The middle of the step a moment is in: the one still of it a student without motion sees. */
export function stillOf(elapsed: number): number {
  const { step } = stepAt(elapsed);
  const before = STEP_MS.slice(0, step).reduce((sum, ms) => sum + ms, 0);
  return before + STEP_MS[step] / 2;
}

type Point = { x: number; y: number };
const between = (a: Point, b: Point, share: number): Point => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});

/** The ions that stay where they are, and the ways of those that do not. */
const ANODE_IONS: Point[] = [
  { x: 47, y: 146 },
  { x: 62, y: 176 },
  { x: 128, y: 204 },
];
const LEAVING = { from: { x: 84, y: 186 }, to: { x: 54, y: 208 } };
const CATHODE_IONS: Point[] = [
  { x: 354, y: 146 },
  { x: 356, y: 206 },
];
/** Taken up at the katóða: the first by every cell, the second by silver, one electron each. */
const ARRIVING = [
  { from: { x: 342, y: 176 }, to: { x: 317, y: 176 } },
  { from: { x: 274, y: 204 }, to: { x: 303, y: 194 } },
];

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

const WIDTH = 400;
const HEIGHT = 270;
/** Room above the wire for the voltmeter's name. */
const TOP = -20;

interface PictureProps {
  anode: HalfCell;
  cathode: HalfCell;
  cell: Cell;
  /** Ms into the run, or null before the first. */
  elapsed: number | null;
}

function CellPicture({ anode, cathode, cell, elapsed }: PictureProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const drawnWidth = useContainerWidth(frameRef);
  // The SVG shrinks to its container on a phone; its labels must not shrink with it.
  const scale = drawnWidth !== null && drawnWidth < WIDTH ? drawnWidth / WIDTH : 1;
  const touch =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
  const fs = (base: number) => cellLabelSize(base, scale, touch);
  const voltSize = fs(12);
  const meter = voltSize > 12 ? voltSize * 1.75 : 21;
  // The symbol stands on shaded metal and may be wider than it, so it carries an edge of its own.
  const halo = { stroke: '#3f3a36', strokeWidth: 3, paintOrder: 'stroke' as const };

  const now = elapsed === null ? null : stepAt(elapsed);
  // How far each step has come: 0 before it, 1 once it is over.
  const progress = (step: number) =>
    now === null || now.step < step ? 0 : now.step > step ? 1 : now.share;
  const arriving = ARRIVING.slice(0, electronsTransferred(cell) / electronsOf(cell.cathode));
  const electrons = Array.from({ length: electronsTransferred(cell) }, (_, i) => i);

  return (
    <div ref={frameRef} className="flex justify-center">
      <svg
        viewBox={`0 ${TOP} ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full rounded-xl border border-warm-200 bg-warm-50"
        style={{ maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${HEIGHT}` }}
        // Moves on every frame while it plays, so scripts/desktop-compare.mjs masks it.
        data-live
        role="img"
        aria-label={`Galvaníker: ${anode.name} er anóða og ${cathode.name} er katóða. Vír með spennumæli tengir rafskautin og saltbrú tengir lausnirnar.`}
      >
        {/* The wire between the electrodes */}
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
            { half: anode, x: 30, strip: 80, plug: 126 },
            { half: cathode, x: 250, strip: 300, plug: 274 },
          ] as const
        ).map(({ half, x, strip, plug }) => (
          <Beaker
            key={x}
            x={x}
            y={86}
            width={120}
            height={144}
            level={118}
            color={half.solution}
            line={2}
          >
            <rect
              x={strip}
              y={62}
              width={20}
              height={140}
              rx={2}
              fill={metalPaint(METAL_COLOR[half.symbol])}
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

        {/* The ions, and the one that leaves the anóða */}
        {ANODE_IONS.map((at) => (
          <Ion key={at.x} at={at} color={ION_COLOR[anode.ion]} />
        ))}
        {progress(0) > 0 && (
          <g data-ion="leaving" opacity={Math.min(1, progress(0) * 3)}>
            <Ion at={between(LEAVING.from, LEAVING.to, progress(0))} color={ION_COLOR[anode.ion]} />
          </g>
        )}
        {CATHODE_IONS.map((at) => (
          <Ion key={at.y} at={at} color={ION_COLOR[cathode.ion]} />
        ))}
        {progress(2) < 1 &&
          arriving.map(({ from, to }) => (
            <g key={from.x} data-ion="arriving" opacity={Math.min(1, (1 - progress(2)) * 3)}>
              <Ion at={between(from, to, progress(2))} color={ION_COLOR[cathode.ion]} />
            </g>
          ))}

        {/* The electrons it leaves in the metal, on their way to the katóða */}
        {progress(0) > 0 &&
          progress(2) < 1 &&
          electrons.map((i) => {
            const along = Math.max(
              0,
              progress(1) * (ELECTRON_WAY + (electrons.length - 1) * ELECTRON_GAP) -
                i * ELECTRON_GAP
            );
            const { x, y } = electronAt(Math.min(ELECTRON_WAY, along));
            // At rest in a metal they stand one above the other.
            const apart = along === 0 || along >= ELECTRON_WAY ? i * 13 : 0;
            return (
              <g
                key={i}
                data-electron
                opacity={Math.min(1, progress(0) * 3, (1 - progress(2)) * 3)}
              >
                <Ball x={x} y={y + apart} r={5.5} color={ELECTRON_COLOR} />
                {/* The sign tells it from a Cu²⁺, which is blue too. */}
                <path
                  d={`M ${x - 2.8} ${y + apart} h 5.6`}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

        {/* The voltmeter, on the wire */}
        <circle
          cx="200"
          cy="40"
          r={meter}
          fill={matte('#fafaf9')}
          stroke="#78716c"
          strokeWidth="2.5"
        />
        <text
          x="200"
          y={40 + voltSize * 0.35}
          textAnchor="middle"
          fontSize={voltSize}
          fontWeight="bold"
          fill="#424242"
        >
          {formatDecimal(ecell(cell), 2)} V
        </text>
        <text x="200" y={40 - meter - 6} textAnchor="middle" fontSize={fs(11)} fill="#44403c">
          Spennumælir
        </text>
        <text x="200" y={86 + fs(11)} textAnchor="middle" fontSize={fs(11)} fill="#44403c">
          Saltbrú
        </text>

        {(
          [
            { half: anode, x: 90, label: 'Anóða (−)', color: HALF_STYLE.oxun.line },
            { half: cathode, x: 310, label: 'Katóða (+)', color: HALF_STYLE.afoxun.line },
          ] as const
        ).map(({ half, x, label, color }) => (
          <g key={x} textAnchor="middle" fontWeight="bold">
            <text x={x} y={106} fontSize={fs(14)} fill="white" {...halo}>
              {half.symbol}
            </text>
            <text x={x} y={245} fontSize={fs(12)} fill={color}>
              {label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function Ion({ at, color }: { at: Point; color: string }) {
  return <Ball x={at.x} y={at.y} r={7} color={color} stroke="#64748b" strokeWidth={0.7} />;
}

function KeyEntry({
  color,
  edge,
  sign,
  name,
}: {
  color: string;
  edge?: string;
  /** Drawn on the ball, as in the picture. */
  sign?: string;
  name: string;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-xs font-bold leading-none text-white"
        style={{ background: ballCss(color), border: edge && `1px solid ${edge}` }}
      >
        {sign}
      </span>
      {name}
    </li>
  );
}

const CURRENT = 'ring-2 ring-kvenno-orange';

export function ElectrochemicalCell() {
  const [pairId, setPairId] = useState<PairId>('zn-cu');
  const { anode, cathode } = CELL_PAIRS.find((pair) => pair.id === pairId)!;
  const cell: Cell = { anode: anode.couple, cathode: cathode.couple };
  const halves = cellHalves(cell);
  // Null until the first run, then ms into it: a run that is over stays at its last picture.
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    // Without motion the run is three stills, one for each step in words beside the picture.
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = requestAnimationFrame(function draw(time) {
      const ms = Math.max(0, time - start);
      setElapsed(ms >= TOTAL_MS ? TOTAL_MS : still ? stillOf(ms) : ms);
      if (ms >= TOTAL_MS) setPlaying(false);
      else frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const play = () => {
    setElapsed(0);
    setPlaying(true);
  };
  const choose = (id: PairId) => {
    setPairId(id);
    setPlaying(false);
    setElapsed(null);
  };
  const current = playing && elapsed !== null ? stepAt(elapsed).step : null;
  const mark = (step: number) => (current === step ? CURRENT : '');

  return (
    <div className="space-y-3">
      <Segments
        label="Málmarnir í rafskautunum"
        options={CELL_PAIRS.map((pair) => ({
          value: pair.id,
          text: `${pair.anode.symbol} og ${pair.cathode.symbol}`,
        }))}
        value={pairId}
        onChoose={choose}
        stacked
        columns={4}
      />
      <div className="gap-4 space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:space-y-0">
        <div className="space-y-2">
          <CellPicture anode={anode} cathode={cathode} cell={cell} elapsed={elapsed} />
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-warm-700">
            <KeyEntry color={ION_COLOR[anode.ion]} edge="#64748b" name={anode.ion} />
            <KeyEntry color={ION_COLOR[cathode.ion]} edge="#64748b" name={cathode.ion} />
            <KeyEntry color={ELECTRON_COLOR} sign="−" name="Rafeind, e⁻" />
          </ul>
          <p className="text-center text-xs text-warm-600">
            Neikvæðu jónirnar í lausnunum eru ekki teiknaðar.
          </p>
          <button
            type="button"
            onClick={playing ? () => setPlaying(false) : play}
            className="min-h-11 w-full rounded-xl border-2 border-warm-300 bg-white px-4 py-2 font-semibold text-warm-700 transition-colors hover:bg-warm-50"
          >
            {playing ? 'Stöðva' : 'Spila'}
          </button>
        </div>
        <ol className="space-y-2">
          <li aria-current={current === 0 ? 'step' : undefined}>
            <HalfBox
              half="oxun"
              heading={`1. Við anóðuna oxast ${anode.symbol}`}
              equation={halves.anode}
              className={mark(0)}
            >
              {anode.ion} fer út í lausnina en rafeindirnar verða eftir í málminum. Þess vegna er
              anóðan merkt (−).
            </HalfBox>
          </li>
          <li aria-current={current === 1 ? 'step' : undefined}>
            <InfoBox heading="2. Rafeindirnar fara eftir vírnum" className={`phone:p-2 ${mark(1)}`}>
              Þær fara frá anóðunni til katóðunnar. Spennan á milli rafskautanna er{' '}
              {formatDecimal(ecell(cell), 2)}&nbsp;V.
            </InfoBox>
          </li>
          <li aria-current={current === 2 ? 'step' : undefined}>
            <HalfBox
              half="afoxun"
              heading={`3. Við katóðuna afoxast ${cathode.ion}`}
              equation={halves.cathode}
              className={mark(2)}
            >
              {cathode.symbol} sest á rafskautið.
            </HalfBox>
          </li>
        </ol>
      </div>
    </div>
  );
}
