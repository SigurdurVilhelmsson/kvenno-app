import type { ItemControlProps } from '@shared/components';
import { elementAt } from '@shared/data/periodic-table';
import { formatDecimal } from '@shared/utils';

import { listed, PLOT_TOLERANCE } from '../data/linurit';
import type { PlotItem, Points } from '../items';
import { ZeffGraph, type DrawnLine } from './ZeffGraph';

/** Points the student sets on the graph, beside the lines already drawn. */
export function Plot({
  item,
  entry: points,
  onChange,
  answered,
  out,
}: ItemControlProps<Points> & { item: PlotItem }) {
  const upTo = Math.max(...item.open);
  const over = Array.from({ length: upTo - 2 }, (_, i) => i + 3);
  // Slater's line is drawn beside the simple one, which the student has already placed.
  const beside: DrawnLine[] = item.line === 'slater' ? [{ id: 'simple', over }] : [];
  const shown: DrawnLine[] = [...beside, { id: item.line, over: out ? over : item.drawn }];
  const names = item.open.map((z) => elementAt(z).symbol);
  return (
    <div className="space-y-1">
      <ZeffGraph
        lines={shown}
        names={item.line === 'slater' ? 'key' : undefined}
        points={points}
        open={item.open}
        onPlace={answered ? undefined : (z, value) => onChange({ ...points, [z]: value })}
        label={
          answered
            ? `Línurit yfir virka kjarnhleðslu. Punktarnir þínir: ${listed(
                item.open.map(
                  (z) => `${elementAt(z).symbol} við ${formatDecimal(points[z] ?? 0, 1)}`
                )
              )}.`
            : `Línurit: merktu ${listed(names)}`
        }
      />
      {!answered && (
        <p className="text-xs text-warm-600">
          Ýttu á brotalínurnar þrjár eða dragðu punktana. Vikmörk: ±{formatDecimal(PLOT_TOLERANCE)}
        </p>
      )}
    </div>
  );
}
