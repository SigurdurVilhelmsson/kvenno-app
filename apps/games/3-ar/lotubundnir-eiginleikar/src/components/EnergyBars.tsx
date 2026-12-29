/**
 * Energies side by side as bars, each with its number on top and its name under it. A chart, so
 * it keeps to plain fills on the card's own ground (docs/drawing-style.md).
 */
export interface EnergyBar {
  name: string;
  value: number;
  /** What stands over the bar where it is not the plain number: `−348`. */
  text?: string;
  tone: keyof typeof TONE;
}

const TONE = { needed: '#7c3aed', core: '#c2410c', released: '#0f766e' } as const;

const W = 400;
const TOP = 20;
const FOOT = 88;

export function EnergyBars({ bars, label }: { bars: readonly EnergyBar[]; label: string }) {
  const largest = Math.max(...bars.map((bar) => bar.value));
  const slot = W / bars.length;
  const width = Math.min(56, slot * 0.62);
  return (
    <svg viewBox={`0 0 ${W} 112`} className="block h-auto w-full" role="img" aria-label={label}>
      <line x1={8} x2={W - 8} y1={FOOT} y2={FOOT} stroke="#78716c" strokeWidth="1.2" />
      {bars.map((bar, i) => {
        const height = (bar.value / largest) * (FOOT - TOP);
        const x = slot * (i + 0.5);
        return (
          <g key={bar.name} textAnchor="middle" fontWeight={700} data-bar={bar.name}>
            <rect
              x={x - width / 2}
              y={FOOT - height}
              width={width}
              height={height}
              fill={TONE[bar.tone]}
            />
            <text x={x} y={FOOT - height - 5} fontSize={14} fill="#1c1917">
              {bar.text ?? bar.value}
            </text>
            <text x={x} y={FOOT + 18} fontSize={15} fill="#44403c">
              {bar.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
