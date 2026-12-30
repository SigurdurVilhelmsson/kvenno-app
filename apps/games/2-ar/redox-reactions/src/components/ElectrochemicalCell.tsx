/**
 * A galvanic cell to look at: two half-cells, the wire with its voltmeter, and the salt bridge.
 * The student changes the metals and sees the voltage change, and plays the reaction through
 * once: the metal at the anóða gives an ion and leaves its electrons, they cross by the wire,
 * and at the katóða the ion takes them up. The same three steps stand in words beside it, at
 * rest too, so nothing has to be read off the movement.
 *
 * Everything written is worked out from the book's table (`engine/kerspenna.ts`). Until
 * 2026-12-26 this was a panel under part 2's questions, with a run button that sent electrons
 * round without an end, a checkbox that hid the labels, and E°cell's formula unexplained.
 */

import { useEffect, useState } from 'react';

import { Ball, GalvanicCell, InfoBox, Segments, ballCss } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { useKept } from '@shared/hooks';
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
} as const satisfies Partial<Record<Metal, HalfCell>>;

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

interface PictureProps {
  anode: HalfCell;
  cathode: HalfCell;
  cell: Cell;
  /** Ms into the run, or null before the first. */
  elapsed: number | null;
}

function CellPicture({ anode, cathode, cell, elapsed }: PictureProps) {
  const now = elapsed === null ? null : stepAt(elapsed);
  // How far each step has come: 0 before it, 1 once it is over.
  const progress = (step: number) =>
    now === null || now.step < step ? 0 : now.step > step ? 1 : now.share;
  const arriving = ARRIVING.slice(0, electronsTransferred(cell) / electronsOf(cell.cathode));
  const electrons = Array.from({ length: electronsTransferred(cell) }, (_, i) => i);

  return (
    <GalvanicCell
      left={{
        symbol: anode.symbol,
        metal: METAL_COLOR[anode.symbol],
        solution: anode.solution,
        caption: 'Anóða (−)',
        captionColor: HALF_STYLE.oxun.line,
      }}
      right={{
        symbol: cathode.symbol,
        metal: METAL_COLOR[cathode.symbol],
        solution: cathode.solution,
        caption: 'Katóða (+)',
        captionColor: HALF_STYLE.afoxun.line,
      }}
      reading={`${formatDecimal(ecell(cell), 2)} V`}
      live
      label={`Galvaníker: ${anode.name} er anóða og ${cathode.name} er katóða. Vír með spennumæli tengir raftroðin og saltbrú tengir lausnirnar.`}
    >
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
            progress(1) * (ELECTRON_WAY + (electrons.length - 1) * ELECTRON_GAP) - i * ELECTRON_GAP
          );
          const { x, y } = electronAt(Math.min(ELECTRON_WAY, along));
          // At rest in a metal they stand one above the other.
          const apart = along === 0 || along >= ELECTRON_WAY ? i * 13 : 0;
          return (
            <g key={i} data-electron opacity={Math.min(1, progress(0) * 3, (1 - progress(2)) * 3)}>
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
    </GalvanicCell>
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
  const [pairId, setPairId] = useKept<PairId>('ElectrochemicalCell.pairId', 'zn-cu');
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
        label="Málmarnir í raftroðunum"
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
              Þær fara frá anóðunni til katóðunnar. Spennan á milli raftroðanna er{' '}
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
              {cathode.symbol} sest á raftroðið.
            </HalfBox>
          </li>
        </ol>
      </div>
    </div>
  );
}
