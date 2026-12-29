import type { ItemControlProps } from '@shared/components';

import type { Line, LineItem } from '../data/kerritun';
import { SAME, SIGNS, writeOut } from '../engine/ker';

const spoken = (piece: string) => SIGNS.find(({ sign }) => sign === piece)?.name ?? piece;

const PIECE =
  'min-h-11 rounded-lg border-2 px-1 text-base font-bold transition-colors border-warm-200 bg-white text-warm-800 hover:border-warm-400 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:border-warm-200';

interface LineBuilderProps extends Omit<ItemControlProps<Line>, 'out'> {
  item: LineItem;
}

/**
 * Kerritun set down piece by piece. Each substance is used once and a sign as often as it is
 * needed. A piece that is used up keeps its place and its focus, so the tray never moves.
 */
export function LineBuilder({ item, entry, onChange, answered }: LineBuilderProps) {
  const add = (piece: string) => {
    if (!answered) onChange([...entry, piece]);
  };
  const empty = entry.length === 0;
  return (
    <div className="space-y-2">
      <p
        aria-live="polite"
        aria-label={empty ? 'Línan er auð' : entry.map(spoken).join(' ')}
        role="status"
        className={`flex min-h-12 items-center justify-center rounded-lg border-2 border-dashed px-2 text-center text-lg font-bold phone:text-base ${
          empty
            ? 'border-warm-300 text-warm-500'
            : 'border-kvenno-orange bg-orange-50 text-warm-900'
        }`}
        data-line
      >
        {empty ? 'Ýttu á efni og tákn' : writeOut(entry)}
      </p>
      <div role="group" aria-label="Efni" className="grid grid-cols-5 gap-1.5">
        {item.tray.map((piece) => {
          const used = answered || entry.includes(piece);
          return (
            <button
              key={piece}
              type="button"
              aria-disabled={used}
              onClick={() => !used && add(piece)}
              className={PIECE}
            >
              {piece}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {SIGNS.map(({ sign, name }) => (
          <button
            key={sign}
            type="button"
            aria-label={name}
            aria-disabled={answered}
            onClick={() => add(sign)}
            className={`${PIECE} text-lg`}
          >
            {sign === SAME ? <span className="text-2xl leading-none">,</span> : sign}
          </button>
        ))}
        <button
          type="button"
          data-retry-focus
          aria-disabled={answered || empty}
          onClick={() => !answered && !empty && onChange(entry.slice(0, -1))}
          className={`${PIECE} col-span-2 text-sm`}
        >
          Taka síðasta
        </button>
      </div>
      <p className="text-xs text-warm-600">Táknum fyrir ástand, svo sem (s) og (aq), er sleppt.</p>
    </div>
  );
}
