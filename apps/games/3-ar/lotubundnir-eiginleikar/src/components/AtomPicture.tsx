import { Ball, ball, haze } from '@shared/components';

import { protons, shells, speciesText, type Species } from '../engine/kjarnhledsla';

const NUCLEUS = '#dc2626';
const ELECTRON = '#2563eb';
const RING = '#94a3b8';

/**
 * An atom cut into what matters for the outer electrons: the nucleus with its charge, the core
 * electrons as a haze around it, and the outermost shell.
 */
export function AtomPicture({ species }: { species: Species }) {
  const { inOuter, inNext, deeper } = shells(species);
  const core = inNext + deeper;
  const cx = 130;
  const cy = 92;
  const outer = 78;
  const coreShells = deeper > 0 ? [deeper, inNext] : [inNext];
  const name = speciesText(species);
  return (
    <svg
      viewBox="0 0 400 184"
      className="block h-auto w-full"
      role="img"
      aria-label={`${name}: kjarni með ${protons(species)} róteindum, ${core} kjarnarafeindir næst honum og ${inOuter} rafeindir á ysta hvolfinu`}
    >
      <circle cx={cx} cy={cy} r={58} fill={haze(ELECTRON)} />
      {coreShells.map((count, s) => {
        const r = coreShells.length === 1 ? 40 : 30 + s * 17;
        return (
          <g key={r}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={RING} strokeWidth="1.2" />
            {dots(count, cx, cy, r, 4)}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={outer} fill="none" stroke={RING} strokeWidth="1.2" />
      {dots(inOuter, cx, cy, outer, 5.5)}
      <Ball
        x={cx}
        y={cy}
        r={17}
        color={NUCLEUS}
        text={`${protons(species)}+`}
        textColor="#fff"
        textSize={14}
      />
      <g fontSize={14} fill="#44403c" aria-hidden="true">
        <g stroke="#78716c" strokeWidth="1.2">
          <line x1={cx + 14} y1={cy - 11} x2={246} y2={34} />
          <line x1={cx + 48} y1={cy} x2={246} y2={cy} />
          <line x1={cx + 58} y1={cy + 53} x2={246} y2={150} />
        </g>
        <text x={251} y={38}>
          {protons(species)} róteindir
        </text>
        <text x={251} y={cy + 5}>
          {core} kjarnarafeindir
        </text>
        <text x={251} y={155}>
          {inOuter} gildisrafeindir
        </text>
      </g>
    </svg>
  );
}

function dots(count: number, cx: number, cy: number, r: number, size: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.5) / count) * 2 * Math.PI - Math.PI / 2;
    return (
      <circle
        key={i}
        cx={cx + r * Math.cos(angle)}
        cy={cy + r * Math.sin(angle)}
        r={size}
        fill={ball(ELECTRON)}
      />
    );
  });
}
