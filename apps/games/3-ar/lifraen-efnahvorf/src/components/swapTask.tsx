import { Segments } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import type { Task } from '@shared/components/Sections';

import {
  bondRight,
  productOf,
  rightSwap,
  SWAP_HINT,
  swapRight,
  swapSlip,
  whyOf,
  type SwapItem,
} from '../data/skipti';
import type { Product, Swap } from '../engine/substitute';
import { ReactionView, type MarkMode } from './ReactionView';

interface Marked {
  mode: MarkMode;
  marks: Partial<Swap>;
}
const NOTHING: Marked = { mode: 'bond', marks: {} };

/** A substitution: the bond that breaks and the atom that comes instead, marked on the drawings. */
export function swapTask(item: SwapItem): Task<Marked> {
  return {
    id: item.id,
    question: 'Hvaða tengi rofnar og hvaða atóm kemur í staðinn?',
    given: (
      <p className="mt-1 text-sm text-warm-700">
        Merktu eitt tengi og eitt atóm. Myndefnið er {item.makes}.
      </p>
    ),
    hint: SWAP_HINT,
    empty: NOTHING,
    control: ({ entry: { mode, marks }, change, answered, out }) => (
      <div>
        {!answered && (
          <Segments
            label="Merktu"
            stacked
            columns={2}
            options={[
              { value: 'bond', text: `Tengi${marks.breaks ? ' ✓' : ''}` },
              { value: 'atom', text: `Atóm${marks.attacks ? ' ✓' : ''}` },
            ]}
            value={mode}
            onChoose={(next) => change({ mode: next })}
          />
        )}
        <div className="mt-2 flex min-h-32 items-center justify-center">
          <ReactionView
            reactants={item.reactants}
            marks={out ? rightSwap(item) : marks}
            mode={answered ? undefined : mode}
            onBond={(side, bond) =>
              change({
                marks: { ...marks, breaks: { side, bond } },
                mode: marks.attacks ? mode : 'atom',
              })
            }
            onAtom={(side, atom) => change({ marks: { ...marks, attacks: { side, atom } } })}
          />
        </div>
        {out && (
          <div className="mt-2 border-t border-warm-200 pt-2">
            <ProductView product={productOf(item)} />
          </div>
        )}
      </div>
    ),
    ready: ({ marks }) => marks.breaks !== undefined && marks.attacks !== undefined,
    right: ({ marks }) => swapRight(item, marks as Swap),
    slip: ({ marks }) => swapSlip(item, marks as Swap),
    answer: 'merkt á myndinni.',
    why: whyOf(item),
    // Back to the mark that has to change.
    onRetry: ({ marks }) => ({ mode: bondRight(item, marks as Swap) ? 'atom' : 'bond' }),
  };
}

/** What a reaction makes: the drawing with its name, and what is left over. */
export function ProductView({ product, compact }: { product: Product; compact?: boolean }) {
  return (
    <div data-product>
      <p className="text-center text-xs font-semibold text-warm-600">Myndefnin</p>
      <div className="flex flex-wrap items-center justify-center gap-x-2">
        <figure>
          <LineView mol={product.mol} label={product.name} dots={false} compact={compact} />
          <figcaption className="text-center text-sm font-semibold text-warm-800">
            {product.name}
          </figcaption>
        </figure>
        <span className="text-lg font-bold text-warm-700">
          + <span className="ml-1">{product.rest}</span>
        </span>
      </div>
    </div>
  );
}
