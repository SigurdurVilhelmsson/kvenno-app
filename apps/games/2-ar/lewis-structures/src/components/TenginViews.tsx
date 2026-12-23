import { AtomSymbol, BondLines, LewisStructure } from './LewisStructure';
import { CARBONATE, CARBONATE_EXPECTED, TWICE_SINGLE, angstrom, type Bond } from '../data/tengin';
import { LEWIS_COLORS, LEWIS_SIZES } from '../utils/lewisLayout';

/** Drawing units to one ångström: C–C at 1,54 Å spans 154 of them, centre to centre. */
const SCALE = 100;
const ROW = 44;
const LEFT = 22;

/**
 * Bonds between two carbon atoms, drawn to scale one under the other with the game's own pen:
 * the atoms of a shorter bond stand closer. A faint line marks where the longest bond ends.
 */
export function BondLengths({ bonds }: { bonds: Bond[] }) {
  const longest = Math.max(...bonds.map((b) => b.length));
  const width = LEFT + longest * SCALE + 96;
  const height = bonds.length * ROW;
  const { trim } = LEWIS_SIZES;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Tengilengdir: ${bonds.map((b) => `${b.sign} ${angstrom(b.length)}`).join(', ')}`}
      className="mx-auto block w-full max-w-[300px]"
    >
      <line
        x1={LEFT + longest * SCALE}
        y1={4}
        x2={LEFT + longest * SCALE}
        y2={height - 4}
        stroke={LEWIS_COLORS.placeholder}
        strokeWidth={1.5}
        strokeDasharray="4,4"
      />
      {bonds.map((bond, i) => {
        const y = i * ROW + ROW / 2;
        const from = { x: LEFT, y };
        const to = { x: LEFT + bond.length * SCALE, y };
        return (
          <g key={bond.sign}>
            <BondLines
              from={{ x: from.x + trim, y }}
              to={{ x: to.x - trim, y }}
              type={bond.pairs === 1 ? 'single' : bond.pairs === 2 ? 'double' : 'triple'}
            />
            <AtomSymbol at={from} symbol="C" />
            <AtomSymbol at={to} symbol="C" />
            <text
              x={width - 2}
              y={y}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={15}
              fontWeight={600}
              fill={LEWIS_COLORS.ink}
            >
              {angstrom(bond.length)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Bond energies as bars on one scale, with a mark at twice the single bond's energy: the double
 * bond's bar stops short of it.
 */
export function BondEnergies({ bonds }: { bonds: Bond[] }) {
  const full = Math.max(TWICE_SINGLE, ...bonds.map((b) => b.energy)) * 1.05;
  const share = (energy: number) => `${(energy / full) * 100}%`;
  return (
    <figure
      className="mx-auto w-full max-w-sm"
      aria-label={`Tengjaorka: ${bonds.map((b) => `${b.sign} ${b.energy} kJ/mól`).join(', ')}. Tvöföld tengjaorka eintengisins er ${TWICE_SINGLE} kJ/mól.`}
    >
      <div className="grid grid-cols-[2.75rem_1fr] items-center gap-x-2 gap-y-1.5">
        {bonds.map((bond) => (
          <div key={bond.sign} className="contents">
            <span className="font-mono text-sm font-semibold text-warm-800">{bond.sign}</span>
            <div className="relative h-6 rounded bg-warm-100">
              <div className="h-full rounded bg-teal-600" style={{ width: share(bond.energy) }} />
              <div
                className="absolute inset-y-0 border-l-2 border-dashed border-warm-700"
                style={{ left: share(TWICE_SINGLE) }}
                aria-hidden="true"
              />
              <span className="absolute inset-y-0 left-2 flex items-center text-xs font-semibold text-white">
                {bond.energy} kJ/mól
              </span>
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-1.5 text-xs text-warm-600">
        Brotna línan er við 2 · {bonds[0].energy} = {TWICE_SINGLE} kJ/mól.
      </figcaption>
    </figure>
  );
}

/** One Lewis formula of the carbonate ion, as the set-up of the third prediction. */
export function CarbonateFormula() {
  return (
    <LewisStructure
      drawing={CARBONATE}
      label="Lewis-formúla karbónatjónarinnar: kolefni tvítengt einu súrefnisatómi og eintengt tveimur"
      showFormalCharges={false}
      maxWidth={170}
      className="mx-auto"
    />
  );
}

/** What that formula says of the three bonds, beside what is measured. */
export function CarbonateBonds() {
  return (
    <dl className="mx-auto grid max-w-sm grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm text-warm-800">
      <dt className="font-semibold">Lewis-formúlan segir</dt>
      <dd className="font-mono">{CARBONATE_EXPECTED.map((b) => angstrom(b.length)).join(' · ')}</dd>
      <dt className="font-semibold">Mælingar sýna</dt>
      <dd>öll þrjú tengin eins</dd>
    </dl>
  );
}
