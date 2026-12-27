import { type ReactNode, type RefObject } from 'react';

import { PhoneDisclosure, ball, token } from '@shared/components';

import {
  KEY_LABELS,
  PARTICLE_WORDS,
  READOUT_LABELS,
  TABLE_HEADING,
  drawingLabel,
  readoutsOf,
  type Readout,
} from '../data/atomsmidja';
import { FIRST_TWENTY, LIMITS, PARTICLES, shellsOf, type Atom, type Particle } from '../utils/atom';

/**
 * The drawings and controls that Atómsmiðjan and Smíðað eftir pöntun share: the atom, the four
 * readouts, the plus and minus rows and the first twenty elements.
 */

// --- the atom -------------------------------------------------------------------------------------

const SIZE = 200;
const CENTRE = SIZE / 2;
/** The outermost shell stays clear of the edge; the innermost clears the largest nucleus. */
const SHELL_RADII = [48, 63, 78, 93];
const NUCLEON = 5.4;

const COLOURS: Record<Particle, { color: string; stroke: string }> = {
  protons: { color: '#dc2626', stroke: '#991b1b' },
  neutrons: { color: '#b9c6d2', stroke: '#5b6b7b' },
  electrons: { color: '#2563eb', stroke: '#1e3a8a' },
};

/** Where the nucleons lie: a sunflower spiral, so any number of them makes a round cluster. */
function nucleonPlaces(count: number): { x: number; y: number }[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const step = NUCLEON * 0.93;
  return Array.from({ length: count }, (_, i) => {
    const radius = step * Math.sqrt(i + (count > 3 ? 0.4 : count > 1 ? 0.75 : 0));
    return {
      x: CENTRE + radius * Math.cos(i * golden),
      y: CENTRE + radius * Math.sin(i * golden),
    };
  });
}

/** Protons spread evenly among the neutrons: which of the places in the spiral hold one. */
function isProton(place: number, protons: number, total: number): boolean {
  return Math.floor(((place + 1) * protons) / total) > Math.floor((place * protons) / total);
}

/** A proton is red with a plus, a neutron grey and plain, an electron small and blue with a minus. */
function ParticleMark({ kind, x, y, r }: { kind: Particle; x: number; y: number; r: number }) {
  const { color, stroke } = COLOURS[kind];
  const arm = r * 0.55;
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={kind === 'neutrons' ? ball(color) : token(color)}
        stroke={stroke}
        strokeWidth={r * 0.08}
      />
      {kind !== 'neutrons' && (
        <path
          d={`M${x - arm} ${y}h${2 * arm}${kind === 'protons' ? `M${x} ${y - arm}v${2 * arm}` : ''}`}
          stroke="#fff"
          strokeWidth={r * 0.28}
        />
      )}
    </g>
  );
}

export function AtomDrawing({ atom, className = '' }: { atom: Atom; className?: string }) {
  const shells = shellsOf(atom.electrons);
  const total = atom.protons + atom.neutrons;
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={drawingLabel(atom, shells)}
      className={className}
      data-atom
    >
      {shells.map((_, shell) => (
        <circle
          key={shell}
          cx={CENTRE}
          cy={CENTRE}
          r={SHELL_RADII[shell]}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1"
        />
      ))}
      {nucleonPlaces(total).map(({ x, y }, place) => (
        <ParticleMark
          key={place}
          kind={isProton(place, atom.protons, total) ? 'protons' : 'neutrons'}
          x={x}
          y={y}
          r={NUCLEON}
        />
      ))}
      {shells.flatMap((count, shell) =>
        Array.from({ length: count }, (_, i) => {
          // Each shell starts a little further round, so electrons do not line up in a spoke.
          const angle = (2 * Math.PI * i) / count - Math.PI / 2 + shell * 0.4;
          return (
            <ParticleMark
              key={`${shell}-${i}`}
              kind="electrons"
              x={CENTRE + SHELL_RADII[shell] * Math.cos(angle)}
              y={CENTRE + SHELL_RADII[shell] * Math.sin(angle)}
              r={4.6}
            />
          );
        })
      )}
    </svg>
  );
}

// --- the readouts ---------------------------------------------------------------------------------

const READOUTS = Object.keys(READOUT_LABELS) as Readout[];

/** The four numbers of an atom. Those that differ from `from` are marked. */
export function Readouts({ atom, from }: { atom: Atom; from?: Atom }) {
  const values = readoutsOf(atom);
  const before = from && readoutsOf(from);
  return (
    <dl className="grid grid-cols-2 gap-1.5" data-readouts>
      {READOUTS.map((name) => {
        const moved = before !== undefined && before[name] !== values[name];
        return (
          <div
            key={`${name}-${moved}`}
            className={`rounded-lg border-2 px-2 py-1 phone:px-1.5 phone-land:py-0 ${
              moved ? 'border-kvenno-orange bg-orange-50' : 'border-warm-200 bg-warm-50'
            }`}
            data-readout={name}
            data-moved={moved || undefined}
          >
            <dt className="text-xs text-warm-600">{READOUT_LABELS[name]}</dt>
            <dd className="text-sm font-bold text-warm-900">{values[name]}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** What each mark in the drawing is. The workshop's rows carry the marks and need no key. */
export function ParticleKey() {
  return (
    <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-warm-700" data-key>
      {PARTICLES.map((particle) => (
        <li key={particle} className="flex items-center gap-1">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
            <ParticleMark kind={particle} x={10} y={10} r={particle === 'electrons' ? 7 : 8.5} />
          </svg>
          {KEY_LABELS[particle]}
        </li>
      ))}
    </ul>
  );
}

// --- plus and minus -------------------------------------------------------------------------------

/** One row per particle: what it is, how many there are, one fewer and one more. */
export function ParticleRows({
  atom,
  onChange,
  disabled = false,
  firstRef,
}: {
  atom: Atom;
  onChange: (particle: Particle, by: 1 | -1) => void;
  disabled?: boolean;
  firstRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="grid gap-1.5" ref={firstRef} data-particle-rows>
      {PARTICLES.map((particle) => {
        const { label, add, remove } = PARTICLE_WORDS[particle];
        const count = atom[particle];
        const { min, max } = LIMITS[particle];
        // At a limit the button stays a button and does nothing, so it keeps the focus it has.
        const step = (by: 1 | -1, name: string, sign: string, atLimit: boolean) => (
          <button
            type="button"
            aria-label={name}
            aria-disabled={atLimit || undefined}
            disabled={disabled}
            onClick={() => {
              if (!atLimit) onChange(particle, by);
            }}
            className="h-11 w-12 shrink-0 rounded-lg phone-land:w-11 border-2 border-warm-300 bg-white text-xl font-bold leading-none text-warm-800 transition-colors hover:border-kvenno-orange disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            <span aria-hidden="true">{sign}</span>
          </button>
        );
        return (
          <div
            key={particle}
            role="group"
            aria-label={label}
            className="flex items-center gap-2 phone-land:gap-1.5"
            data-particle={particle}
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" aria-hidden="true">
              <ParticleMark kind={particle} x={10} y={10} r={particle === 'electrons' ? 7 : 8.5} />
            </svg>
            <span className="min-w-0 flex-1 text-sm font-semibold text-warm-800">{label}</span>
            {step(-1, remove, '−', count <= min)}
            <span
              className="w-8 shrink-0 whitespace-nowrap text-center text-lg font-bold tabular-nums text-warm-900 phone-land:w-6 phone-land:text-base"
              aria-live="polite"
              data-count
            >
              {count}
            </span>
            {step(1, add, '+', count >= max)}
          </div>
        );
      })}
    </div>
  );
}

// --- the first twenty elements --------------------------------------------------------------------

/** Groups 1 and 2 and 13 to 18: the columns the first twenty elements stand in. */
const columnOf = (group: number): number => (group > 2 ? group - 10 : group);

/** The small table beside the drawing: the cell of the atom's element is lit. */
export function LitTable({ atomicNumber }: { atomicNumber: number }) {
  return (
    <div className="grid grid-cols-8 gap-px" aria-hidden="true" data-lit-table>
      {FIRST_TWENTY.map((element) => {
        const lit = element.atomicNumber === atomicNumber;
        return (
          <span
            key={`${element.symbol}-${lit}`}
            style={{ gridColumn: columnOf(element.group), gridRow: element.period }}
            className={`rounded-sm py-0.5 text-center text-[11px] leading-tight sm:text-xs ${
              lit ? 'bg-kvenno-orange-700 font-bold text-white' : 'bg-warm-100 text-warm-700'
            }`}
            data-lit={lit || undefined}
          >
            {element.symbol}
          </span>
        );
      })}
    </div>
  );
}

/** The same twenty with their atomic numbers, to look up in. Closed on a phone until opened. */
export function NumberedTable() {
  return (
    <PhoneDisclosure
      summary={TABLE_HEADING}
      className="rounded-xl border-2 border-warm-200 bg-white p-3 phone:border-0 phone:p-0"
      buttonClassName="bg-white text-sm text-warm-800"
    >
      <h3 className="mb-2 text-sm font-semibold text-warm-800 phone:sr-only">{TABLE_HEADING}</h3>
      <ul className="grid grid-cols-8 gap-1" data-numbered-table>
        {FIRST_TWENTY.map((element) => (
          <li
            key={element.symbol}
            style={{ gridColumn: columnOf(element.group), gridRow: element.period }}
            className="rounded border border-warm-200 bg-warm-50 px-0.5 py-0.5 text-center leading-tight"
          >
            <span className="block text-xs text-warm-600">{element.atomicNumber}</span>
            <span className="block text-sm font-bold text-warm-900">{element.symbol}</span>
          </li>
        ))}
      </ul>
    </PhoneDisclosure>
  );
}

/** The drawing with the lit table and the readouts beside it. */
export function AtomPanel({ atom, from, note }: { atom: Atom; from?: Atom; note?: ReactNode }) {
  return (
    <div>
      <div className="grid grid-cols-[9fr_10fr] items-center gap-3 phone:grid-cols-[4fr_5fr] phone:gap-2">
        <AtomDrawing atom={atom} className="mx-auto w-full max-w-60" />
        <div className="grid gap-2">
          <LitTable atomicNumber={atom.protons} />
          <Readouts atom={atom} from={from} />
        </div>
      </div>
      {note}
    </div>
  );
}
