import {
  SmallMolecule,
  ball,
  isMoleculeName,
  moleculeAtoms,
  moleculeBox,
} from '@shared/components';

import type { Molecule } from '../types';

/**
 * The substances of an equilibrium as the molecules and ions they are, one drawing for each unit
 * the equation counts, so the atoms on the left can be counted against those on the right. Every
 * drawing in a system is on one scale. The atoms have the colours all the games give them.
 */

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const CHARGE = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+$/;

/** `Cu(NH₃)₄²⁺` is the shape `Cu(NH3)4` with the charge `²⁺`. */
export function readFormula(formula: string): { name: string; charge: string } {
  const charge = CHARGE.exec(formula)?.[0] ?? '';
  const name = formula
    .slice(0, formula.length - charge.length)
    .replace(/[₀-₉]/g, (digit) => String(SUBSCRIPTS.indexOf(digit)));
  return { name, charge };
}

/** Hemoglobin's four parts, which are no atoms, and the oxygen each of them can hold. */
const GLOBIN = '#9f1239';
const LOBES = [
  { x: -7, y: -7, turn: 45 },
  { x: 7, y: -7, turn: -45 },
  { x: -7, y: 7, turn: -45 },
  { x: 7, y: 7, turn: 45 },
];
const PROTEINS: Record<string, { oxygen: boolean }> = {
  Hb: { oxygen: false },
  'Hb(O2)4': { oxygen: true },
};

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const boxOf = (name: string): Box => {
  if (isMoleculeName(name)) return moleculeBox(name);
  const reach = PROTEINS[name]?.oxygen ? 24 : 16;
  return { left: -reach, top: -reach, width: 2 * reach, height: 2 * reach };
};

/** Whether the formula has a drawing. Every one in the bank does (`species.test.tsx`). */
export const isDrawn = (formula: string): boolean => {
  const { name } = readFormula(formula);
  return isMoleculeName(name) || name in PROTEINS;
};

/** The atoms of one unit as it is drawn; hemoglobin itself counts as one. */
export function drawnAtoms(formula: string): string[] {
  const { name } = readFormula(formula);
  if (isMoleculeName(name)) return moleculeAtoms(name);
  return ['Hb', ...(PROTEINS[name].oxygen ? LOBES.flatMap(() => ['O', 'O']) : [])];
}

/** How far the drawing reaches from its centre, in its own units. */
export const reachOf = (formula: string): number => {
  const box = boxOf(readFormula(formula).name);
  return Math.max(-box.left, -box.top, box.left + box.width, box.top + box.height);
};

/** One molecule or ion inside an svg, centred on 0, 0. */
export function SpeciesShape({
  formula,
  scale = 1,
  turn = 0,
}: {
  formula: string;
  scale?: number;
  /** Degrees. Hemoglobin stands still. */
  turn?: number;
}) {
  const { name } = readFormula(formula);
  if (isMoleculeName(name)) return <SmallMolecule name={name} scale={scale} turn={turn} />;
  return (
    <g transform={scale === 1 ? undefined : `scale(${scale})`}>
      {PROTEINS[name].oxygen &&
        LOBES.map((lobe) => (
          <SmallMolecule
            key={`${lobe.x}${lobe.y}`}
            name="O2"
            x={lobe.x * 2.3}
            y={lobe.y * 2.3}
            turn={-lobe.turn}
          />
        ))}
      <circle r={5} fill={GLOBIN} />
      {LOBES.map((lobe) => (
        <circle key={`${lobe.x}${lobe.y}`} cx={lobe.x} cy={lobe.y} r={8.6} fill={ball(GLOBIN)} />
      ))}
    </g>
  );
}

/**
 * Ems for each of the drawing's units, where an oxygen atom is 10 across. The side sets the size
 * of its text, so a laptop draws the molecules larger than a phone.
 */
const SIZE = 0.11;
/** The same for an equation of many molecules, whose sides must still fit beside each other. */
const CROWDED = 0.08;
const CROWD = 7;

function Unit({ formula, size }: { formula: string; size: number }) {
  const box = boxOf(readFormula(formula).name);
  const width = box.width + 1;
  const height = box.height + 1;
  return (
    <svg
      viewBox={`${box.left - 0.5} ${box.top - 0.5} ${width} ${height}`}
      style={{ width: `${width * size}em` }}
      className="block h-auto max-w-full"
      aria-hidden="true"
    >
      <SpeciesShape formula={formula} />
    </svg>
  );
}

/** One side of the equation: each substance's units, with its formula, charge and all, under them. */
export function SpeciesSide({ molecules }: { molecules: Molecule[] }) {
  const count = molecules.reduce((sum, { coefficient }) => sum + coefficient, 0);
  const size = count > CROWD ? CROWDED : SIZE;
  return (
    <div
      className="flex flex-wrap items-end justify-center gap-x-3 gap-y-2 text-[20px] phone:gap-x-2 phone:gap-y-1 phone:text-[16px]"
      role="img"
      aria-label={molecules
        .map(({ coefficient, formula }) =>
          coefficient === 1 ? formula : `${coefficient} ${formula}`
        )
        .join(' og ')}
    >
      {molecules.map(({ formula, coefficient }) => (
        <div key={formula} className="min-w-0" data-species={formula}>
          <div className="flex flex-wrap items-center justify-center gap-1">
            {Array.from({ length: coefficient }, (_, i) => (
              <Unit key={i} formula={formula} size={size} />
            ))}
          </div>
          <div className="mt-0.5 text-center text-xs font-semibold text-warm-700">{formula}</div>
        </div>
      ))}
    </div>
  );
}
