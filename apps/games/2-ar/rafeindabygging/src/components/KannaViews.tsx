import { firstEnergy, jumpAfter, kJ } from '../data/jonunarorka';

const TEAL = '#0f766e';
const TEAL_LIGHT = '#5eead4';
const INK = '#44403c';
const MUTED = '#78716c';

/**
 * The ionisation energies of one atom, electron by electron, as bars. With `jump`, the bars
 * after the large step are drawn dark and a line marks where the step is: the electrons before
 * the line are the valence electrons.
 */
export function SuccessiveBars({
  name,
  energies,
  jump = false,
}: {
  /** Who the bars belong to, for the caption and the description: „Kalíum (K)“. */
  name: string;
  energies: readonly number[];
  jump?: boolean;
}) {
  const max = Math.max(...energies);
  const left = 8;
  const width = 304;
  const slot = width / energies.length;
  const bar = Math.min(34, slot - 8);
  const base = 138;
  const tallest = 104;
  const after = jumpAfter(energies);
  const said =
    `${name}: jónunarorka fyrir ${energies.map((_, i) => `${i + 1}.`).join(', ')} rafeindina: ` +
    `${energies.map(kJ).join(', ')} kJ/mól.` +
    (jump ? ` Stóra stökkið kemur á eftir ${after}. rafeindinni.` : '');
  return (
    <figure className="mx-auto w-full max-w-xs" data-successive-bars data-jump={jump || undefined}>
      <p aria-hidden="true" className="mb-1 text-center text-xs text-warm-600">
        {name}: {energies.length} fyrstu jónunarorkurnar (kJ/mól)
      </p>
      <svg viewBox="0 0 320 160" className="h-auto w-full" role="img" aria-label={said}>
        <line x1={left} y1={base} x2={left + width} y2={base} stroke="#d6d3d1" strokeWidth="1.5" />
        {energies.map((value, i) => {
          const height = (value / max) * tallest;
          const x = left + i * slot + (slot - bar) / 2;
          const core = jump && i >= after;
          return (
            <g key={i}>
              <rect
                x={x}
                y={base - height}
                width={bar}
                height={height}
                rx="3"
                fill={core ? TEAL : TEAL_LIGHT}
              />
              <text
                x={x + bar / 2}
                y={base - height - 4}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill={INK}
              >
                {kJ(value)}
              </text>
              <text x={x + bar / 2} y={base + 13} textAnchor="middle" fontSize="11" fill={MUTED}>
                {i + 1}.
              </text>
            </g>
          );
        })}
        {jump && (
          <line
            x1={left + after * slot}
            y1={14}
            x2={left + after * slot}
            y2={base + 16}
            stroke="#f36b22"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        )}
      </svg>
      {jump && (
        <figcaption className="mt-1 text-center text-xs text-warm-600">
          Stökkið kemur við brotnu línuna.
        </figcaption>
      )}
    </figure>
  );
}

/**
 * First ionisation energies as dots, one group of neighbouring elements after another. A group
 * is joined by a line; the marked elements are drawn dark with their value beside them.
 */
export function EnergyDots({
  groups,
  mark,
  values = 'all',
}: {
  /** Element symbols, each group a run of neighbours: `[['He', 'Li'], ['Ne', 'Na']]`. */
  groups: readonly (readonly string[])[];
  mark: readonly string[];
  /** Print every dot's value, or only the marked ones where the dots stand close. */
  values?: 'all' | 'marked';
}) {
  const points = groups.flatMap((group, g) =>
    group.map((symbol) => ({ g, ...firstEnergy(symbol) }))
  );
  const max = Math.max(...points.map((p) => p.kJ));
  const left = 14;
  const width = 272;
  // A gap of half a step between groups.
  const steps = points.length - 1 + (groups.length - 1) * 0.5;
  const step = steps > 0 ? width / steps : 0;
  const base = 112;
  const tallest = 88;
  const placed = points.map((p, i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    return {
      ...p,
      x: left + (i + p.g * 0.5) * step,
      y: base - (p.kJ / max) * tallest,
      // A dot lower than both its neighbours has the line rising on either side of it, so
      // its value is printed under it and not across the line.
      dip: before?.g === p.g && after?.g === p.g && before.kJ > p.kJ && after.kJ > p.kJ,
      // Where the line falls steeply to the last dot, its value stands beside it.
      fall: before?.g === p.g && after?.g !== p.g && p.kJ < before.kJ * 0.6,
    };
  });
  const said =
    'Fyrsta jónunarorka: ' +
    groups.map((group) => group.map((s) => `${s} ${kJ(firstEnergy(s).kJ)}`).join(', ')).join('; ') +
    ' kJ/mól.';
  return (
    <figure className="mx-auto w-full max-w-sm lg:max-w-xs" data-energy-dots>
      <figcaption className="mb-1 text-center text-xs text-warm-600">
        Fyrsta jónunarorka (kJ/mól)
      </figcaption>
      <svg viewBox="0 0 320 130" className="h-auto w-full" role="img" aria-label={said}>
        <line x1="6" y1={base} x2="314" y2={base} stroke="#d6d3d1" strokeWidth="1.5" />
        {groups.map((_, g) => (
          <polyline
            key={g}
            points={placed
              .filter((p) => p.g === g)
              .map((p) => `${p.x},${p.y}`)
              .join(' ')}
            fill="none"
            stroke={TEAL_LIGHT}
            strokeWidth="2"
          />
        ))}
        {placed.map((p) => {
          const marked = mark.includes(p.symbol);
          return (
            <g key={p.symbol} data-marked={marked || undefined}>
              <circle cx={p.x} cy={p.y} r={marked ? 5.5 : 4} fill={marked ? TEAL : TEAL_LIGHT} />
              {(values === 'all' || marked) && (
                <text
                  x={p.fall ? p.x + 9 : p.x}
                  y={p.fall ? p.y + 2 : p.dip ? p.y + 17 : p.y - 9}
                  textAnchor={p.fall ? 'start' : 'middle'}
                  fontSize="10"
                  fontWeight="600"
                  fill={INK}
                >
                  {kJ(p.kJ)}
                </text>
              )}
              <text
                x={p.x}
                y={base + 14}
                textAnchor="middle"
                fontSize={placed.length > 12 ? 9 : 11}
                fontWeight={marked ? 700 : 400}
                fill={marked ? INK : MUTED}
              >
                {p.symbol}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
