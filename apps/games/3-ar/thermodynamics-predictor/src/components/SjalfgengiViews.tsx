import { Unbroken } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { BOX_WORDS, CROWD_SIZE, CROWD_WORDS, ENERGY_WORDS } from '../data/sjalfgengi';
import {
  balance,
  freeEnergy,
  surroundings,
  together,
  type Process,
} from '../utils/entropy-account';
import { PARTICLES, withLeft, type Arrangement, type Particle } from '../utils/two-boxes';

/** What "Gerist það af sjálfu sér?" draws: the two boxes, their arrangements and the accounts. */

/** `+22,0`, `−22,8`, `0,0`: a change, with its sign and a true minus. */
export function signed(value: number, decimals: number): string {
  const text = formatDecimal(value, decimals);
  if (/^0(,0+)?$/.test(text)) return text;
  return value > 0 ? `+${text}` : text.replace('-', '−');
}

/** The colours the game gives to what favours a process and what opposes it. */
const TONE = {
  happens: 'bg-teal-100 text-teal-900',
  even: 'bg-warm-100 text-warm-800',
  not: 'bg-amber-100 text-amber-900',
};

// --- two boxes ----------------------------------------------------------------------------------

/** Where a particle's own place is in either box, in hundredths of the box. */
const PLACE: Record<Particle, { left: number; top: string }> = {
  A: { left: 25, top: '30%' },
  B: { left: 75, top: '30%' },
  C: { left: 25, top: '74%' },
  D: { left: 75, top: '74%' },
};

/**
 * Four particles in two joined boxes. Each is a button that takes it to the other box, and keeps
 * its place in the page as it moves, so focus stays on the particle that was pressed.
 */
export function TwoBoxes({
  arrangement,
  onMove,
}: {
  arrangement: Arrangement;
  onMove: (particle: Particle) => void;
}) {
  return (
    <div>
      <div
        className="grid grid-cols-2 text-center text-xs font-semibold text-warm-600"
        aria-hidden="true"
      >
        {BOX_WORDS.boxes.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="relative mt-1 h-28 rounded-xl border-2 border-warm-400 bg-sky-50" data-boxes>
        <span
          className="absolute inset-y-0 left-1/2 -ml-px border-l-2 border-dashed border-warm-400"
          aria-hidden="true"
        />
        {PARTICLES.map((particle) => {
          const onLeft = arrangement.includes(particle);
          const { left, top } = PLACE[particle];
          return (
            <button
              key={particle}
              type="button"
              aria-label={BOX_WORDS.particle(particle, onLeft)}
              data-particle={particle}
              onClick={() => onMove(particle)}
              style={{ left: `${left / 2 + (onLeft ? 0 : 50)}%`, top }}
              className="absolute -ml-[22px] -mt-[22px] h-11 w-11 rounded-full bg-sky-600 text-base font-bold text-white shadow transition-[left] duration-300 ease-out hover:bg-sky-700 motion-reduce:transition-none"
            >
              {particle}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The arrangements in five columns by how many particles are on the left, so what has been found
 * piles up into the shape of the count: 1, 4, 6, 4, 1. `all` shows the ones not found too.
 */
export function ArrangementTable({ found, all }: { found: Arrangement[]; all: boolean }) {
  return (
    <div role="group" aria-label={BOX_WORDS.table} className="relative mt-2" data-arrangements>
      <p
        className="absolute left-0 top-0 w-[38%] text-xs leading-tight text-warm-600"
        aria-hidden="true"
      >
        {BOX_WORDS.letters}
      </p>
      <div className="grid grid-cols-5 gap-1">
        {[4, 3, 2, 1, 0].map((left) => {
          const shown = withLeft(left).filter((a) => all || found.includes(a));
          const name = BOX_WORDS.column(left, PARTICLES.length - left);
          return (
            <div key={left} className="flex flex-col justify-end" data-column={left}>
              <ul
                aria-label={name}
                className="flex h-[8.25rem] flex-col justify-end gap-0.5 phone-land:h-[7.5rem]"
              >
                {shown.map((a) => (
                  <li
                    key={a}
                    data-arrangement={a}
                    className={`rounded text-center text-xs font-semibold leading-5 phone-land:leading-[1.1rem] ${
                      found.includes(a)
                        ? left === 2
                          ? 'bg-kvenno-orange-100 text-kvenno-orange-800'
                          : 'bg-sky-100 text-sky-900'
                        : 'bg-warm-100 text-warm-600'
                    }`}
                  >
                    {a || BOX_WORDS.nobody}
                  </li>
                ))}
              </ul>
              <span
                className="mt-1 border-t-2 border-warm-300 pt-0.5 text-center text-xs font-semibold text-warm-700"
                aria-hidden="true"
              >
                {name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- a hundred particles ------------------------------------------------------------------------

/** One hundred dots over both boxes. Their places come from a fixed rule, so they never jump. */
const DOTS = Array.from({ length: CROWD_SIZE }, (_, i) => ({
  x: 6 + ((i * 61.8034) % 100) * 2.88,
  y: 6 + ((i * 38.1966 + i * i * 0.7) % 100) * 0.58,
}));

export function Crowd() {
  return (
    <>
      <svg
        viewBox="0 0 300 70"
        role="img"
        aria-label={CROWD_WORDS.picture}
        className="mx-auto w-full max-w-sm"
      >
        <rect
          x="1"
          y="1"
          width="298"
          height="68"
          rx="6"
          className="fill-sky-50 stroke-warm-400"
          strokeWidth="2"
        />
        <line
          x1="150"
          y1="1"
          x2="150"
          y2="69"
          className="stroke-warm-400"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        {DOTS.map(({ x, y }, place) => (
          <circle key={place} cx={x} cy={y} r="2.6" className="fill-sky-600" />
        ))}
      </svg>
      <table className="mx-auto mt-2 w-full max-w-sm text-center text-sm text-warm-800" data-odds>
        <thead className="text-xs text-warm-600">
          <tr>
            <th scope="col" className="px-1 py-1 font-semibold">
              {CROWD_WORDS.head.particles}
            </th>
            <th scope="col" className="px-1 py-1 font-semibold">
              {CROWD_WORDS.head.odds}
            </th>
          </tr>
        </thead>
        <tbody>
          {CROWD_WORDS.rows.map(({ particles, odds }) => (
            <tr key={particles} className="border-t border-warm-200">
              <th scope="row" className="px-1 py-1 font-semibold">
                {particles}
              </th>
              <td className="px-1 py-1">
                <Unbroken text={odds} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// --- the accounts -------------------------------------------------------------------------------

interface AccountNames {
  system: string;
  surroundings: string;
  total: string;
}

const CELL = 'px-1.5 py-1.5 phone-land:py-1';

/** The entropy account of one process: the system, the surroundings and the two together. */
export function Account({ process, names }: { process: Process; names: AccountNames }) {
  return (
    <table className="w-full text-sm text-warm-800" data-account={process.id}>
      <thead className="text-xs text-warm-600">
        <tr>
          <td />
          <th scope="col" className={`${CELL} text-right font-semibold`}>
            {ENERGY_WORDS.head.entropy} <span className="whitespace-nowrap">(J/K)</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-t border-warm-200">
          <th scope="row" className={`${CELL} text-left font-semibold`}>
            {names.system}
          </th>
          <td className={`${CELL} text-right`} data-part="system">
            {signed(process.system, 1)}
          </td>
        </tr>
        <tr className="border-t border-warm-200">
          <th scope="row" className={`${CELL} text-left font-semibold`}>
            {names.surroundings}
          </th>
          <td className={`${CELL} text-right`} data-part="surroundings">
            {signed(surroundings(process), 1)}
          </td>
        </tr>
        <tr className={`border-t-2 border-warm-400 font-bold ${TONE[balance(process)]}`}>
          <th scope="row" className={`${CELL} text-left`}>
            {names.total}
          </th>
          <td className={`${CELL} text-right`} data-part="total">
            {signed(together(process), 1)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** The same account twice: in J/K, and times −T in kJ, where its three lines have their names. */
export function EnergyAccount({ process }: { process: Process }) {
  const { rows, head, symbols } = ENERGY_WORDS;
  const { temperature, system, heat } = process;
  const lines = [
    {
      part: 'system',
      name: rows.system,
      entropy: system,
      energy: (-temperature * system) / 1000,
      symbol: symbols.system,
    },
    {
      part: 'surroundings',
      name: rows.surroundings,
      entropy: surroundings(process),
      energy: heat,
      symbol: symbols.surroundings,
    },
    {
      part: 'total',
      name: rows.total,
      entropy: together(process),
      energy: freeEnergy(process),
      symbol: symbols.total,
    },
  ];
  return (
    <table className="w-full text-sm text-warm-800 phone:text-xs" data-account={process.id}>
      <thead className="text-xs text-warm-600">
        <tr>
          <td />
          <th scope="col" className={`${CELL} text-right font-semibold`}>
            {head.entropy} <span className="whitespace-nowrap">(J/K)</span>
          </th>
          <th scope="col" className={`${CELL} text-right font-semibold`}>
            {head.energy} <span className="whitespace-nowrap">(kJ)</span>
          </th>
          <th scope="col" className={`${CELL} text-left font-semibold`}>
            {head.symbol}
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map(({ part, name, entropy, energy, symbol }) => (
          <tr
            key={part}
            className={
              part === 'total'
                ? `border-t-2 border-warm-400 font-bold ${TONE[balance(process)]}`
                : 'border-t border-warm-200'
            }
          >
            <th scope="row" className={`${CELL} text-left font-semibold`}>
              {name}
            </th>
            <td className={`${CELL} text-right`} data-part={part}>
              {signed(entropy, 1)}
            </td>
            <td className={`${CELL} text-right`} data-energy={part}>
              {signed(energy, 2)}
            </td>
            <td className={`${CELL} whitespace-nowrap text-left`}>{symbol}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The room the ice stands in: its temperature, and whether there is a puddle under it. */
export function IceRoom({
  process,
  temperature,
  state,
}: {
  process: Process;
  temperature: string;
  state: string;
}) {
  const outcome = balance(process);
  return (
    <div className="flex items-center gap-3 rounded-xl border-2 border-warm-200 bg-sky-50 px-3 py-2">
      <svg
        viewBox="0 0 64 44"
        className="h-12 w-[4.4rem] shrink-0 phone-land:h-9 phone-land:w-[3.3rem]"
        aria-hidden="true"
      >
        {outcome !== 'not' && (
          <ellipse
            cx="32"
            cy="38"
            rx={outcome === 'even' ? 20 : 30}
            ry="5"
            className="fill-sky-300"
          />
        )}
        <rect
          x={outcome === 'happens' ? 20 : 15}
          y={outcome === 'happens' ? 17 : 7}
          width={outcome === 'happens' ? 24 : 34}
          height={outcome === 'happens' ? 21 : 31}
          rx="5"
          className="fill-sky-100 stroke-sky-500"
          strokeWidth="2"
        />
      </svg>
      <p role="status" className="text-sm text-warm-800" data-ice-state>
        <span className="block font-bold">{temperature}</span>
        {state}
      </p>
    </div>
  );
}
