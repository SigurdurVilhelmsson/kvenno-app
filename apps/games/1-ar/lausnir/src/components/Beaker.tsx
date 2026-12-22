import { formatDecimal, useIsPhone } from '@shared/utils';

interface BeakerProps {
  volume: number;
  maxVolume?: number;
  concentration?: number;
  color?: string;
  label?: string;
  animate?: boolean;
  animationType?: 'fill' | 'pour' | 'mix' | 'dissolve';
  /**
   * Drawn 160 px tall instead of 200, with its text set larger in the drawing's
   * own units so it reads the same size. For a laptop, where the beaker shares
   * a column with the task above it and the verdict below.
   */
  compact?: boolean;
  /** The label under the drawing; false where the caller prints it beside. */
  caption?: boolean;
}

export function Beaker({
  volume,
  maxVolume = 500,
  concentration,
  color = '#3b82f6',
  label,
  animate = false,
  animationType = 'fill',
  compact = false,
  caption = true,
}: BeakerProps) {
  const phone = useIsPhone();
  const height = 200;
  const width = 120;
  const fillHeight = (volume / maxVolume) * 150;

  // Calculate color intensity based on concentration
  const getColorIntensity = (conc?: number) => {
    if (!conc) return color;
    const intensity = Math.min(Math.max(conc / 5, 0.2), 1);
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    const lightness = 1 - intensity * 0.7;
    return `rgb(${Math.round(r * lightness)}, ${Math.round(g * lightness)}, ${Math.round(b * lightness)})`;
  };

  return (
    <div className="beaker" style={{ textAlign: 'center' }}>
      {/* Overflow is visible so the graduation labels, which are anchored at
          x = 10 and run left past the edge, show as "100" and not "00". Marks
          above maxVolume would then draw above the beaker, so they are left
          out; they were clipped away before. */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        overflow="visible"
        className={`mx-auto phone:h-32 phone:w-auto ${compact ? 'h-40 w-auto' : ''}`}
        role="img"
        aria-label={`Bikarglas: ${volume} mL${concentration ? `, ${formatDecimal(concentration, 2)} M` : ''}${label ? `, ${label}` : ''}`}
      >
        <title>{`Bikarglas með ${volume} mL lausn${concentration ? ` af styrk ${formatDecimal(concentration, 2)} M` : ''}`}</title>
        {/* Beaker outline */}
        <path
          d={`M 20 20 L 20 170 L 30 180 L 90 180 L 100 170 L 100 20`}
          fill="none"
          stroke="#4b5563"
          strokeWidth="2"
        />

        {/* Graduation marks */}
        {[100, 200, 300, 400, 500]
          .filter((vol) => vol <= maxVolume)
          .map((vol) => {
            const y = 180 - (vol / maxVolume) * 150;
            return (
              <g key={vol}>
                <line x1="20" y1={y} x2="15" y2={y} stroke="#6b7280" strokeWidth="1" />
                <text
                  x="10"
                  y={y + 3}
                  fontSize="8"
                  fill="#6b7280"
                  textAnchor="end"
                  className={`max-sm:text-[13px] pointer-coarse:text-[13px] phone:text-[18px] ${compact ? 'text-[10px]' : 'text-[8px]'}`}
                >
                  {vol}
                </text>
              </g>
            );
          })}

        {/* Solution fill */}
        <path
          className={animate ? `${animationType}-animation` : ''}
          d={`M 21 ${180 - fillHeight} L 21 169 L 30 179 L 90 179 L 99 169 L 99 ${180 - fillHeight} Z`}
          fill={getColorIntensity(concentration)}
          opacity="0.8"
        />

        {/* Meniscus (wavy line) */}
        {fillHeight > 0 && (
          <path
            d={`M 21 ${180 - fillHeight} Q 35 ${180 - fillHeight - 2} 60 ${180 - fillHeight} T 99 ${180 - fillHeight}`}
            fill="none"
            stroke={getColorIntensity(concentration)}
            strokeWidth="1.5"
            opacity="0.6"
          />
        )}

        {/* Numeric concentration overlay (accessible to color-blind users) */}
        {concentration !== undefined && fillHeight > 10 && (
          <text
            x={width / 2}
            y={180 - fillHeight / 2}
            fontSize="11"
            fontWeight="700"
            className={`max-sm:text-[13px] pointer-coarse:text-[13px] phone:text-[18px] ${compact ? 'text-[14px]' : 'text-[11px]'}`}
            fill="#1f2937"
            textAnchor="middle"
            style={{ paintOrder: 'stroke', stroke: 'white', strokeWidth: 3 }}
          >
            {formatDecimal(concentration, 2)} M
          </text>
        )}
      </svg>
      {/* On a phone the label's lines run on one line, separated by dots,
          and the beaker is drawn 128 px tall instead of 200 (its text is set
          larger in the drawing's own units, so it still reads at 11-12 px).
          Beaker, readout and slider then fit on one screen together. */}
      {label && caption && (
        <div className="text-sm mt-2 font-semibold text-warm-700 whitespace-pre-line phone:mt-1">
          {phone ? label.split('\n').join(' · ') : label}
        </div>
      )}
    </div>
  );
}
