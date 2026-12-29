import { LineView } from '@shared/components/LineDrawing';
import { neighbours, type Molecule } from '@shared/engine/molecule';
import {
  BOND,
  layoutMolecule,
  MARGIN,
  SMALL_BOND,
  SMALL_MARGIN,
} from '@shared/engine/moleculeLayout';

/** A cation as a line drawing: the plus stands beside its carbon, on the side the bonds leave free. */
export function Cation({
  mol,
  plus,
  label,
  compact = false,
}: {
  mol: Molecule;
  plus: number;
  label: string;
  compact?: boolean;
}) {
  const layout = compact
    ? layoutMolecule(mol, SMALL_BOND, SMALL_MARGIN)
    : layoutMolecule(mol, BOND, MARGIN);
  const at = layout.points[plus];
  const directions = neighbours(mol, plus).map(({ atom }) =>
    Math.atan2(layout.points[atom].y - at.y, layout.points[atom].x - at.x)
  );
  // The middle of the widest gap between the carbon's bonds.
  const sorted = [...directions].sort((x, y) => x - y);
  const gaps = sorted.map((angle, index) => {
    const next = index + 1 < sorted.length ? sorted[index + 1] : sorted[0] + 2 * Math.PI;
    return { middle: (angle + next) / 2, width: next - angle };
  });
  const { middle } = gaps.reduce((best, gap) => (gap.width > best.width + 1e-6 ? gap : best));
  const reach = 14;
  return (
    <div className="relative mx-auto" style={{ width: layout.width, height: layout.height }}>
      <LineView mol={mol} label={label} dots={false} compact={compact} />
      <span
        aria-hidden="true"
        data-plus={plus}
        className="absolute flex h-5 w-5 items-center justify-center rounded-full border-2 border-warm-700 bg-white text-sm font-bold leading-none text-warm-900"
        style={{
          left: at.x + Math.cos(middle) * reach - 10,
          top: at.y + Math.sin(middle) * reach - 10,
        }}
      >
        +
      </span>
    </div>
  );
}
