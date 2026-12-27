/**
 * The pictures of Kanna's three predictions (docs/drawing-style.md): atoms as balls and shared
 * pairs as sticks, since the questions are about measured bonds and not about formulas. Each
 * shows what is asked with a question mark and opens on the measurement.
 */

import type { ReactNode } from 'react';

import { Ball, CardPicture, ELEMENT_VISUALS, Stick, Unknown } from '@shared/components';

import {
  CARBONATE,
  CARBONATE_EXPECTED,
  CC_BONDS,
  TWICE_SINGLE,
  angstrom,
  type Bond,
} from '../data/tengin';
import { LewisStructure } from './LewisStructure';

const CARBON = ELEMENT_VISUALS.C.color;
const OXYGEN = ELEMENT_VISUALS.O.color;
const BOND = '#94a3b8';

/** An answer still open, in the words beside a drawing. */
const Asked = ({ children }: { children: ReactNode }) => (
  <span className="font-bold text-kvenno-orange-700">{children}</span>
);

const Carbon = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <Ball x={x} y={y} r={r} color={CARBON} text="C" textColor="#ffffff" textSize={r * 1.05} />
);

/** One stick for each pair the two atoms share. */
function PairSticks({
  pairs,
  x1,
  x2,
  y,
  width = 7,
}: {
  pairs: number;
  x1: number;
  x2: number;
  y: number;
  width?: number;
}) {
  const gap = width * 1.55;
  return (
    <>
      {Array.from({ length: pairs }, (_, i) => {
        const at = y + (i - (pairs - 1) / 2) * gap;
        return (
          <Stick key={i} x1={x1} y1={at} x2={x2} y2={at} color={BOND} width={width} cap="butt" />
        );
      })}
    </>
  );
}

/** Drawing units to one ångström: C–C at 1,54 Å spans 208 of them, nucleus to nucleus. */
const SCALE = 135;
const FIRST = 112;
const ROW = 46;
const TOP = 26;
/** Where a bond nobody has measured yet ends: at no measured length. */
const OPEN_END = FIRST + 168;

/**
 * The three bonds between two carbon atoms under each other, from one line. The second atom is a
 * question mark until the student has said; then each stands at its measured distance, to scale,
 * and a broken line marks where the longest bond ends.
 */
export function BondLengths({ revealed }: { revealed: boolean }) {
  const longest = Math.max(...CC_BONDS.map((b) => b.length));
  const height = TOP + CC_BONDS.length * ROW;
  const middle = (i: number) => TOP + i * ROW + ROW / 2;
  const end = FIRST + longest * SCALE;
  return (
    <CardPicture
      width={480}
      height={height}
      label={
        revealed
          ? `Tengilengdir: ${CC_BONDS.map((b) => `${b.sign} ${angstrom(b.length)}`).join(', ')}`
          : 'Eintengi, tvítengi og þrítengi milli tveggja kolefnisatóma. Fjarlægðin milli kjarnanna er það sem spurt er um.'
      }
      notes={[
        { x: (FIRST + (revealed ? end : OPEN_END)) / 2, y: 10, text: 'Tengilengd' },
        ...CC_BONDS.flatMap((bond, i) => [
          { x: 42, y: middle(i), text: bond.sign },
          {
            x: 416,
            y: middle(i),
            text: revealed ? angstrom(bond.length) : <Asked>? Å</Asked>,
          },
        ]),
      ]}
    >
      <g stroke="#a8a29e" strokeWidth={1.5} strokeDasharray="4 4">
        <line x1={FIRST} y1={20} x2={FIRST} y2={height - 2} />
        {revealed && <line x1={end} y1={20} x2={end} y2={height - 2} data-longest-bond />}
      </g>
      {CC_BONDS.map((bond, i) => {
        const y = middle(i);
        const x2 = revealed ? FIRST + bond.length * SCALE : OPEN_END;
        return (
          <g key={bond.sign} data-bond={bond.sign}>
            <PairSticks
              pairs={bond.pairs}
              x1={FIRST + 14}
              x2={revealed ? x2 - 14 : x2 - 22}
              y={y}
            />
            <Carbon x={FIRST} y={y} r={18} />
            {revealed ? <Carbon x={x2} y={y} r={18} /> : <Unknown x={x2} y={y} size={34} />}
          </g>
        );
      })}
    </CardPicture>
  );
}

const BAR_LEFT = 178;
const BAR_ROW = 40;
const BAR_TOP = 24;
/** kJ/mól to drawing units: the triple bond's bar fills what is left of the width. */
const BAR = 290 / Math.max(...CC_BONDS.map((b) => b.energy));
const barEnd = (energy: number) => BAR_LEFT + energy * BAR;

/** Two atoms pulled apart: what the bond's energy pays for. */
function PulledBond({ bond, y }: { bond: Bond; y: number }) {
  const arrow = (from: number, to: number) => {
    const back = from < to ? -6 : 6;
    return `M${from} ${y} H${to} M${to + back} ${y - 5} L${to} ${y} L${to + back} ${y + 5}`;
  };
  return (
    <>
      <PairSticks pairs={bond.pairs} x1={60} x2={106} y={y} width={5.5} />
      <Carbon x={50} y={y} r={14} />
      <Carbon x={116} y={y} r={14} />
      <path
        d={`${arrow(30, 12)} ${arrow(136, 154)}`}
        fill="none"
        stroke="#7a7168"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

/**
 * Bond energies as bars on one scale, with a line at the single bond's energy and one at twice
 * that. The double bond's bar is a question mark until the student has said; it then stops short
 * of the second line, and the triple bond's stands under it.
 */
export function BondEnergies({ revealed }: { revealed: boolean }) {
  const bonds = revealed ? CC_BONDS : CC_BONDS.slice(0, 2);
  const [single, double] = CC_BONDS;
  const height = BAR_TOP + bonds.length * BAR_ROW;
  const middle = (i: number) => BAR_TOP + i * BAR_ROW + BAR_ROW / 2;
  const known = (bond: Bond) => revealed || bond === single;
  return (
    <CardPicture
      width={480}
      height={height}
      label={
        revealed
          ? `Tengjaorka: ${bonds.map((b) => `${b.sign} ${b.energy} kJ/mól`).join(', ')}. Tvöföld tengjaorka eintengisins er ${TWICE_SINGLE} kJ/mól.`
          : `Tvö kolefnisatóm togað hvort frá öðru. Tengjaorka ${single.sign} er ${single.energy} kJ/mól. Tengjaorka ${double.sign} er það sem spurt er um.`
      }
      notes={[
        { x: 83, y: 10, text: 'Tengið rofið' },
        { x: barEnd(single.energy), y: 10, text: single.energy },
        { x: barEnd(TWICE_SINGLE), y: 10, text: `2 × ${single.energy} = ${TWICE_SINGLE}` },
      ]}
    >
      {bonds.map((bond, i) => {
        const y = middle(i);
        return (
          <g key={bond.sign} data-bond={bond.sign}>
            <PulledBond bond={bond} y={y} />
            {known(bond) ? (
              <>
                <rect
                  x={BAR_LEFT}
                  y={y - 12}
                  width={bond.energy * BAR}
                  height={24}
                  rx={4}
                  fill="#0f766e"
                  data-energy={bond.energy}
                />
                <text
                  x={BAR_LEFT + 8}
                  y={y}
                  dominantBaseline="central"
                  fontSize={17}
                  fontWeight={600}
                  fill="#ffffff"
                >
                  {bond.energy} kJ/mól
                </text>
              </>
            ) : (
              <Unknown x={BAR_LEFT + 14} y={y} size={32} />
            )}
          </g>
        );
      })}
      <g stroke="#57534e" strokeWidth={1.5} strokeDasharray="4 4">
        {[single.energy, TWICE_SINGLE].map((energy) => (
          <line key={energy} x1={barEnd(energy)} y1={20} x2={barEnd(energy)} y2={height - 2} />
        ))}
      </g>
    </CardPicture>
  );
}

const ION = { x: 120, y: 62, reach: 47 };
/** The three oxygens, the first straight up. */
const DIRECTIONS = [-90, 30, 150].map((degrees) => (degrees * Math.PI) / 180);

/**
 * One Lewis formula of the carbonate ion with the lengths it gives, beside the ion as it is
 * measured: three question marks, then three oxygens at one distance.
 */
export function CarbonatePicture({ revealed }: { revealed: boolean }) {
  return (
    <div className="grid grid-cols-2 items-end gap-3">
      <figure>
        <LewisStructure
          drawing={CARBONATE}
          label="Lewis-formúla karbónatjónarinnar: kolefni tvítengt einu súrefnisatómi og eintengt tveimur"
          showFormalCharges={false}
          maxWidth={190}
          className="mx-auto"
        />
        <figcaption className="mt-1 text-center text-sm leading-tight text-warm-700 phone:text-xs">
          Lewis-formúlan segir
          <span className="block font-bold text-warm-900">
            {CARBONATE_EXPECTED.slice(0, -1)
              .map((b) => angstrom(b.length))
              .join(', ')}{' '}
            og {angstrom(CARBONATE_EXPECTED[CARBONATE_EXPECTED.length - 1].length)}
          </span>
        </figcaption>
      </figure>
      <figure>
        <svg
          viewBox="0 0 240 118"
          className="mx-auto block h-auto w-full max-w-[15rem]"
          role="img"
          aria-label={
            revealed
              ? 'Karbónatjónin eins og hún mælist: þrjú súrefnisatóm í sömu fjarlægð frá kolefninu.'
              : 'Karbónatjónin: kolefni og þrjú tengi. Lengd þeirra er það sem spurt er um.'
          }
          data-measured-ion={revealed ? 'shown' : 'asked'}
        >
          {DIRECTIONS.map((angle) => {
            const at = (reach: number) => ({
              x: ION.x + reach * Math.cos(angle),
              y: ION.y + 8 + reach * Math.sin(angle),
            });
            const from = at(10);
            const to = at(revealed ? ION.reach - 8 : ION.reach - 16);
            const end = at(ION.reach);
            return (
              <g key={angle}>
                <Stick x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={BOND} width={9} />
                {revealed ? (
                  <Ball {...end} r={18} color={OXYGEN} text="O" textColor="#ffffff" textSize={18} />
                ) : (
                  <Unknown {...end} size={30} />
                )}
              </g>
            );
          })}
          <Carbon x={ION.x} y={ION.y + 8} r={19} />
        </svg>
        <figcaption className="mt-1 text-center text-sm leading-tight text-warm-700 phone:text-xs">
          Mælingar sýna
          <span
            className={`block font-bold ${revealed ? 'text-warm-900' : 'text-kvenno-orange-700'}`}
          >
            {revealed ? 'öll þrjú tengin eins' : '?'}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
