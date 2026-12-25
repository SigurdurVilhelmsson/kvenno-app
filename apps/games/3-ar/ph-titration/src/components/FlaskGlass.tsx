import { EMPTY_GLASS, particleLines } from '../data/ferill';
import type { Particles } from '../utils/ferill';

/**
 * What a flask holds, drawn as particles: the picture an option of Teiknaðu ferilinn shows.
 * The colours are Nærmynd's. The species differ in shape as well, and each line of words
 * carries its particle, so nothing is told by colour alone.
 */

type Kind = keyof Particles;

const KINDS: readonly Kind[] = ['HA', 'A', 'H', 'OH'];
const COLUMNS = 12;
const ROWS = 4;
const W = 132;
const H = 58;
const LEFT = 7;
const TOP = 9;
const CELL_X = (W - 2 * LEFT) / COLUMNS;
const CELL_Y = (H - TOP - 4) / ROWS;

/** Every cell once, shuffled so that the species mix, and the same on every page. */
const CELLS: { x: number; y: number }[] = (() => {
  const cells = Array.from({ length: COLUMNS * ROWS }, (_, i) => i);
  let seed = 7;
  for (let i = cells.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = Math.floor((seed / 2147483647) * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map((cell) => {
    const row = Math.floor(cell / COLUMNS);
    return {
      x: LEFT + (cell % COLUMNS) * CELL_X + CELL_X / 2 + (row % 2 === 0 ? -1.5 : 1.5),
      y: TOP + row * CELL_Y + CELL_Y / 2,
    };
  });
})();

function Particle({ kind }: { kind: Kind }) {
  if (kind === 'HA') return <circle r={4.2} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.2} />;
  if (kind === 'A') return <circle r={3.4} fill="#fff" stroke="#15803d" strokeWidth={2.4} />;
  if (kind === 'H') return <circle r={2.4} fill="#b91c1c" />;
  return <rect x={-3.3} y={-3.3} width={6.6} height={6.6} fill="#6d28d9" transform="rotate(45)" />;
}

export function FlaskGlass({ particles }: { particles: Particles }) {
  const drawn = KINDS.flatMap((kind) => Array.from({ length: particles[kind] ?? 0 }, () => kind));
  const lines = particleLines(particles);
  const kinds = KINDS.filter((kind) => (particles[kind] ?? 0) > 0);
  return (
    <span className="flex items-center gap-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-28 shrink-0"
        aria-hidden="true"
        data-glass={drawn.length}
      >
        <path
          d={`M 2 1 V ${H - 8} Q 2 ${H - 2} 8 ${H - 2} H ${W - 8} Q ${W - 2} ${H - 2} ${W - 2} ${H - 8} V 1`}
          fill="#f0f9ff"
          stroke="#78716c"
          strokeWidth={1.5}
        />
        {drawn.map((kind, i) => (
          <g key={i} transform={`translate(${CELLS[i].x} ${CELLS[i].y})`}>
            <Particle kind={kind} />
          </g>
        ))}
      </svg>
      <span className="min-w-0 text-sm leading-tight">
        {lines.length === 0
          ? EMPTY_GLASS
          : lines.map((line, i) => (
              <span key={line} className="flex items-center gap-1.5 whitespace-nowrap">
                <svg viewBox="-6 -6 12 12" className="size-3 shrink-0" aria-hidden="true">
                  <Particle kind={kinds[i]} />
                </svg>
                {line}{' '}
              </span>
            ))}
      </span>
    </span>
  );
}
